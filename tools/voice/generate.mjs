/*
 * Səsləndirmə faylları yaradır (ElevenLabs). Oyun API-yə müraciət etmir: fayllar bir dəfə yaradılıb
 * public/audio/voice/<dil>/<id>.mp3 kimi saxlanılır.
 *
 *   node --env-file=.env.local tools/voice/generate.mjs [--lang=en] [--only=id1,id2] [--force]
 *        [--voice=role:voiceId] [--model=eleven_v3] [--out=qovluq] [--dry]
 *
 * Mövcud faylları ötürür (simvol qənaəti); --force yenidən yaradır. --voice və --out sınaq üçündür.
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
const lang = args.lang || 'en';
const { voices, lines } = JSON.parse(fs.readFileSync(path.join(here, 'lines.json'), 'utf8'));
const only = args.only ? new Set(String(args.only).split(',')) : null;
const overrides = {};
for (const o of [].concat(args.voice || [])) {
  const [role, id] = String(o).split(':');
  overrides[role] = id;
}
const out = path.resolve(root, args.out || `public/audio/voice/${lang}`);
const key = process.env.ELEVENLABS_API_KEY;
if (!key && !args.dry) {
  console.error('ELEVENLABS_API_KEY yoxdur: node --env-file=.env.local ... ilə işə sal.');
  process.exit(1);
}
if (!args.dry) fs.mkdirSync(out, { recursive: true });

let chars = 0,
  made = 0,
  skipped = 0;
for (const line of lines) {
  if (only && !only.has(line.id)) continue;
  const text = line[lang];
  const cfg = voices[line.role]?.[lang];
  if (!text || !cfg) continue;
  const file = path.join(out, `${line.id}.mp3`);
  if (fs.existsSync(file) && !args.force) {
    skipped++;
    continue;
  }
  const voice = overrides[line.role] || cfg.voice,
    model = args.model || cfg.model;
  if (args.dry) {
    console.log(`${line.id} [${line.role} → ${voice}, ${model}]: ${text}`);
    chars += text.length;
    continue;
  }
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_128`, {
    method: 'POST',
    headers: { 'xi-api-key': key, 'content-type': 'application/json' },
    body: JSON.stringify({ text, model_id: model, language_code: lang })
  });
  if (!r.ok) {
    console.error(`XƏTA ${line.id}: ${r.status} ${(await r.text()).slice(0, 200)}`);
    process.exitCode = 1;
    break;
  }
  fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
  chars += text.length;
  made++;
  console.log('✓', line.id);
}
// Oyun hansı dildə hansı faylın olduğunu buradan bilir (olmayan fayl üçün sorğu göndərmir, ingiliscəyə keçir).
if (!args.dry && !args.out) {
  const base = path.resolve(root, 'public/audio/voice'),
    man = {};
  for (const l of fs.readdirSync(base, { withFileTypes: true }))
    if (l.isDirectory())
      man[l.name] = fs
        .readdirSync(path.join(base, l.name))
        .filter(f => f.endsWith('.mp3'))
        .map(f => f.slice(0, -4))
        .sort();
  fs.writeFileSync(path.join(base, 'voice.json'), JSON.stringify(man) + String.fromCharCode(10));
}
console.log(`Hazır: ${made} yeni, ${skipped} mövcud ötürüldü, ${chars} simvol → ${path.relative(root, out)}`);
