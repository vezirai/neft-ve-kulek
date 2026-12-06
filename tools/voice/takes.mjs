/*
 * Səsləndirmə variantları: TTS hər dəfə fərqli ifa verir (xüsusən Azərbaycan dilində), ona görə hər sətirdən bir
 * neçə variant yaradılır, istifadəçi dinləyib seçir, seçilən fayl public/audio/voice/<dil>/<id>.mp3 olur.
 *
 *   node --env-file=.env.local tools/voice/takes.mjs --lang=az --role=announcer [--n=3] [--only=id1,id2] [--missing]
 *   node tools/voice/takes.mjs --pick=low_power:2,unit_ready:1 --lang=az     (seçilənləri oyuna köçürür)
 *
 * Variantlar tools/voice/.cache/takes/<dil>/<id>_<n>.mp3, dinləmə səhifəsi .../dinle.html (repoya düşmür).
 * --missing: yalnız seçilmiş dildə hələ faylı olmayan sətirlər.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const args = Object.fromEntries(
  process.argv.slice(2).map(a => {
    const [k, ...v] = a.replace(/^--/, '').split('=');
    return [k, v.length ? v.join('=') : true];
  })
);
const lang = args.lang || 'az';
const { voices, lines } = JSON.parse(fs.readFileSync(path.join(here, 'lines.json'), 'utf8'));
const dir = path.join(here, '.cache', 'takes', lang);
const game = path.join(root, 'public', 'audio', 'voice', lang);

if (args.pick) {
  // Seçilmiş variantları oyuna köçür, voice.json-u yenilə.
  fs.mkdirSync(game, { recursive: true });
  for (const p of String(args.pick).split(',')) {
    const [id, n] = p.split(':');
    fs.copyFileSync(path.join(dir, `${id}_${n}.mp3`), path.join(game, `${id}.mp3`));
    console.log('✓', id, '←', n);
  }
  const base = path.join(root, 'public', 'audio', 'voice'),
    man = {};
  for (const l of fs.readdirSync(base, { withFileTypes: true }))
    if (l.isDirectory())
      man[l.name] = fs
        .readdirSync(path.join(base, l.name))
        .filter(f => f.endsWith('.mp3'))
        .map(f => f.slice(0, -4))
        .sort();
  fs.writeFileSync(path.join(base, 'voice.json'), JSON.stringify(man) + String.fromCharCode(10));
  process.exit(0);
}

const key = process.env.ELEVENLABS_API_KEY;
if (!key) {
  console.error('ELEVENLABS_API_KEY yoxdur: node --env-file=.env.local ... ilə işə sal.');
  process.exit(1);
}
const n = +(args.n || 3);
const only = args.only ? new Set(String(args.only).split(',')) : null;
const todo = lines.filter(
  l =>
    l[lang] &&
    (!args.role || l.role === args.role) &&
    (!only || only.has(l.id)) &&
    !(args.missing && fs.existsSync(path.join(game, `${l.id}.mp3`)))
);
fs.mkdirSync(dir, { recursive: true });
let chars = 0;
for (const [li, l] of todo.entries()) {
  const cfg = voices[l.role]?.[lang];
  if (!cfg) continue;
  for (let t = 1; t <= n; t++) {
    const file = path.join(dir, `${l.id}_${t}.mp3`);
    if (fs.existsSync(file)) continue;
    const r = await fetch(
      `https://api.elevenlabs.io/v1/text-to-speech/${cfg.voice}?output_format=mp3_44100_128`,
      {
        method: 'POST',
        headers: { 'xi-api-key': key, 'content-type': 'application/json' },
        body: JSON.stringify({ text: l[lang], model_id: cfg.model, language_code: lang, seed: t * 1000 + li })
      }
    );
    if (!r.ok) {
      console.error(`XƏTA ${l.id}: ${r.status} ${(await r.text()).slice(0, 200)}`);
      process.exit(1);
    }
    fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
    chars += l[lang].length;
  }
  console.log('✓', l.id);
}
// Dinləmə səhifəsi: hər sətir bir cərgə, variantlar yan-yana.
const rows = todo
  .map(
    l =>
      `<tr><td><b>${l.id}</b><br><small>${l.when}</small></td><td>${l[lang]}</td>${Array.from(
        { length: n },
        (_, i) => `<td>${i + 1}<br><audio controls preload="none" src="${l.id}_${i + 1}.mp3"></audio></td>`
      ).join('')}</tr>`
  )
  .join('');
fs.writeFileSync(
  path.join(dir, 'dinle.html'),
  `<!doctype html><meta charset="utf-8"><title>Variantlar (${lang})</title><style>body{font:15px system-ui;background:#111;color:#eee;padding:20px}td{padding:8px;border-bottom:1px solid #333;vertical-align:top}small{color:#999}audio{width:210px}</style><h2>Səs variantları (${lang}): hər sətir üçün ən yaxşı nömrəni seç</h2><table>${rows}</table>`
);
console.log(
  `Hazır: ${todo.length} sətir, ${chars} simvol → ${path.relative(root, path.join(dir, 'dinle.html'))}`
);
