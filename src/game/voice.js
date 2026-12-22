/*
 * Səsləndirmə: baza kompüterinin elanları (növbə, prioritet, təkrar intervalı) və əsgər cavabları.
 * Fayllar public/audio/voice/<dil>/<id>.mp3-dədir (tools/voice/generate.mjs yaradır).
 * Seçilmiş dildə fayl yoxdursa, ingilis versiyası çalınır (siyahı: voice.json, generate.mjs yazır).
 */

import { S } from './state.js';

const BASE = import.meta.env.BASE_URL + 'audio/voice/';
const FALLBACK = 'en';

// cd: eyni elanın minimum təkrar intervalı (san), pri: prioritet (böyük olan qabağa keçir).
const RULES = {
  construction_complete: { cd: 1, pri: 1 },
  defense_ready: { cd: 1, pri: 1 },
  unit_ready: { cd: 1.5, pri: 0 },
  insufficient_funds: { cd: 4, pri: 0 },
  cannot_deploy: { cd: 2, pri: 0 },
  select_target: { cd: 1, pri: 1 },
  cancelled: { cd: 1, pri: 0 },
  base_under_attack: { cd: 20, pri: 3 },
  harvester_under_attack: { cd: 20, pri: 2 },
  unit_lost: { cd: 12, pri: 0 },
  structure_lost: { cd: 6, pri: 1 },
  low_power: { cd: 30, pri: 1 },
  hq_destroyed: { cd: 5, pri: 4 },
  hq_online: { cd: 5, pri: 2 },
  upgrade_started: { cd: 2, pri: 1 },
  upgrade_complete: { cd: 2, pri: 1 },
  unit_promoted: { cd: 8, pri: 0 },
  reinforcements: { cd: 5, pri: 2 },
  derrick_captured: { cd: 4, pri: 1 },
  derrick_lost: { cd: 8, pri: 2 },
  enemy_approaching: { cd: 20, pri: 2 },
  enemy_fleet: { cd: 30, pri: 2 },
  superweapon_ready: { cd: 10, pri: 3 },
  enemy_superweapon: { cd: 30, pri: 3 },
  enemy_launch_30: { cd: 30, pri: 4 },
  missile_launch: { cd: 5, pri: 4 },
  tornado_detected: { cd: 5, pri: 4 },
  new_objective: { cd: 2, pri: 2 },
  objective_complete: { cd: 2, pri: 2 },
  mission_accomplished: { cd: 5, pri: 5 },
  mission_failed: { cd: 5, pri: 5 }
};
// Əsgər cavablarının variant sayı: <rol>_<növ>_<n>.mp3
const ACK = {
  inf: { select: 3, move: 3, attack: 3 },
  veh: { select: 2, move: 2, attack: 2 }
};
const ALL = [
  ...Object.keys(RULES),
  ...Object.entries(ACK).flatMap(([r, kinds]) =>
    Object.entries(kinds).flatMap(([k, n]) => Array.from({ length: n }, (_, i) => `${r}_${k}_${i + 1}`))
  )
];

let ac = null,
  out = null,
  lang = FALLBACK;
const cache = new Map(), // "dil/id" -> Promise<AudioBuffer|null>
  lastSaid = new Map(),
  queue = [];
/** Son səslənən sətirlər (test və sazlama üçün). */
export const played = [];
function logPlay(id) {
  played.push(id);
  if (played.length > 50) played.shift();
}

let speaking = null, // { id, pri, src }
  ackPlaying = null,
  ackT = -99,
  lastAck = '';

// Hər dildə mövcud sətirlər: olmayan fayl üçün sorğu göndərilmir (404 olmasın).
let have = null;
const manifest = fetch(BASE + 'voice.json')
  .then(r => (r.ok ? r.json() : {}))
  .catch(() => ({}))
  .then(m => (have = Object.fromEntries(Object.entries(m).map(([l, ids]) => [l, new Set(ids)]))));
const pick = (id, l) => (l === FALLBACK || !have || have[l]?.has(id) ? l : FALLBACK);

function load(id, l = lang) {
  if (!have) return manifest.then(() => load(id, l));
  l = pick(id, l);
  const key = l + '/' + id;
  if (!cache.has(key)) {
    cache.set(
      key,
      fetch(BASE + key + '.mp3')
        .then(r => (r.ok ? r.arrayBuffer() : Promise.reject(r.status)))
        .then(b => ac.decodeAudioData(b))
        .catch(() => (l !== FALLBACK ? load(id, FALLBACK) : null))
    );
  }
  return cache.get(key);
}

function play(buf, gain = 1) {
  const s = ac.createBufferSource(),
    g = ac.createGain();
  s.buffer = buf;
  g.gain.value = gain;
  s.connect(g).connect(out);
  s.start();
  return s;
}

/** AudioContext və çıxış (gain) qovşağı ilə başlat; faylları fonda yükləyir. */
export function init(audioCtx, dest) {
  ac = audioCtx;
  out = dest;
  for (const id of ALL) load(id);
}

export function setLang(l) {
  lang = l || FALLBACK;
  if (ac) for (const id of ALL) load(id);
}

/** Yeni oyun başlayanda: növbə və intervallar sıfırlanır. */
export function reset() {
  queue.length = 0;
  lastSaid.clear();
  if (speaking) {
    try {
      speaking.src?.stop();
    } catch (_) {}
    speaking = null;
  }
}

/** Baza kompüterinin elanı. */
export function say(id) {
  if (!ac || !RULES[id] || S.NET?.fast) return;
  const now = ac.currentTime,
    r = RULES[id];
  if (now - (lastSaid.get(id) ?? -99) < r.cd) return;
  if (queue.some(q => q.id === id) || speaking?.id === id) return;
  lastSaid.set(id, now);
  queue.push({ id, pri: r.pri, t: now });
  queue.sort((a, b) => b.pri - a.pri || a.t - b.t);
  if (queue.length > 3) queue.length = 3;
  // Çox vacib elan (super silah, qələbə) adi elanı yarıda kəsir.
  if (speaking && r.pri >= 4 && speaking.pri < r.pri) {
    try {
      speaking.src?.stop();
    } catch (_) {}
  } else pump();
}

function pump() {
  if (speaking || !queue.length) return;
  const now = ac.currentTime;
  let q;
  // Köhnəlmiş adi elanları at (məs. 4 saniyə əvvəlki "Bölmə hazırdır").
  while ((q = queue.shift()) && q.pri < 3 && now - q.t > 4);
  if (!q) return;
  speaking = { id: q.id, pri: q.pri, src: null };
  const me = speaking;
  load(q.id).then(buf => {
    if (speaking !== me) return;
    if (!buf) {
      speaking = null;
      pump();
      return;
    }
    me.src = play(buf);
    logPlay(q.id);
    me.src.onended = () => {
      if (speaking === me) speaking = null;
      pump();
    };
  });
}

/** Əsgər cavabı. kind: 'select' | 'move' | 'attack'; units: seçilmiş bölmələr; arm: id -> zireh növü. */
export function ack(kind, units, armOf) {
  if (!ac || !units?.length) return;
  const now = ac.currentTime;
  if (ackPlaying || now - ackT < 0.6) return;
  const role = units.some(u => armOf(u) === 'inf') ? 'inf' : 'veh',
    n = ACK[role][kind];
  if (!n) return;
  let i = 1 + Math.floor(Math.random() * n);
  if (`${role}_${kind}_${i}` === lastAck && n > 1) i = (i % n) + 1;
  const id = `${role}_${kind}_${i}`;
  lastAck = id;
  ackT = now;
  ackPlaying = id;
  load(id).then(buf => {
    if (!buf) {
      ackPlaying = null;
      return;
    }
    // Elan gedirsə, əsgər bir az səssiz danışır ki, elan eşidilsin.
    const s = play(buf, speaking ? 0.55 : 0.85);
    logPlay(id);
    s.onended = () => (ackPlaying = null);
  });
}
