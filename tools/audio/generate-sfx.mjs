/*
 * ElevenLabs ilə səs effekti variantları yaradır (sound-generation API).
 * Nəticə xam fayl kimi tools/audio/.cache/el/<id>.mp3-ə yazılır; oyuna build.py ilə emal edilib düşür.
 *
 *   node --env-file=.env.local tools/audio/generate-sfx.mjs [--only=id1,id2] [--force] [--dry]
 *
 * Mövcud faylları ötürür (kredit qənaəti); --force yenidən yaradır.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const args = Object.fromEntries(
  process.argv.slice(2).map(a => {
    const [k, ...v] = a.replace(/^--/, '').split('=');
    return [k, v.length ? v.join('=') : true];
  })
);
const prompts = JSON.parse(fs.readFileSync(path.join(here, 'sfx-prompts.json'), 'utf8'));
const only = args.only ? new Set(String(args.only).split(',')) : null;
const out = path.join(here, '.cache', 'el');
const key = process.env.ELEVENLABS_API_KEY;
if (!key && !args.dry) {
  console.error('ELEVENLABS_API_KEY yoxdur: node --env-file=.env.local ... ilə işə sal.');
  process.exit(1);
}
fs.mkdirSync(out, { recursive: true });

let made = 0,
  secs = 0;
for (const [id, p] of Object.entries(prompts)) {
  if (only && !only.has(id)) continue;
  const file = path.join(out, `${id}.mp3`);
  if (fs.existsSync(file) && !args.force) continue;
  if (args.dry) {
    console.log(`${id} (${p.dur}s): ${p.text}`);
    continue;
  }
  const r = await fetch('https://api.elevenlabs.io/v1/sound-generation?output_format=mp3_44100_128', {
    method: 'POST',
    headers: { 'xi-api-key': key, 'content-type': 'application/json' },
    body: JSON.stringify({ text: p.text, duration_seconds: p.dur, prompt_influence: p.influence ?? 0.5 })
  });
  if (!r.ok) {
    console.error(`XƏTA ${id}: ${r.status} ${(await r.text()).slice(0, 200)}`);
    process.exitCode = 1;
    break;
  }
  fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
  made++;
  secs += p.dur;
  console.log('✓', id);
}
console.log(`Hazır: ${made} yeni (${secs.toFixed(1)} san) → ${path.relative(process.cwd(), out)}`);
