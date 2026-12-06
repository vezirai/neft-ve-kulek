/*
 * ElevenLabs Music ilə fon musiqisi yaradır. Xam fayl tools/audio/.cache/el/music_<id>.mp3-ə yazılır.
 *
 *   node --env-file=.env.local tools/audio/generate-music.mjs [--only=menu,battle] [--force]
 *
 * Lisenziya: Creator planında "Indie Game" (oyunun ümumi gəliri < $500 000) üçün kommersiya istifadəsi
 * icazəlidir; bu həddi keçəndə 60 gün ərzində Studio Game icazəli plana keçmək lazımdır (CREDITS.md).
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
const prompts = JSON.parse(fs.readFileSync(path.join(here, 'music-prompts.json'), 'utf8'));
const only = args.only ? new Set(String(args.only).split(',')) : null;
const out = path.join(here, '.cache', 'el');
const key = process.env.ELEVENLABS_API_KEY;
if (!key) {
  console.error('ELEVENLABS_API_KEY yoxdur: node --env-file=.env.local ... ilə işə sal.');
  process.exit(1);
}
fs.mkdirSync(out, { recursive: true });

for (const [id, p] of Object.entries(prompts)) {
  if (only && !only.has(id)) continue;
  const file = path.join(out, `music_${id}.mp3`);
  if (fs.existsSync(file) && !args.force) continue;
  const r = await fetch('https://api.elevenlabs.io/v1/music?output_format=mp3_44100_128', {
    method: 'POST',
    headers: { 'xi-api-key': key, 'content-type': 'application/json' },
    body: JSON.stringify({ prompt: p.text, music_length_ms: p.ms, force_instrumental: true })
  });
  if (!r.ok) {
    console.error(`XƏTA ${id}: ${r.status} ${(await r.text()).slice(0, 300)}`);
    process.exitCode = 1;
    break;
  }
  fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
  console.log('✓', id);
}
