/* Görmə və duman (fog of war). */

import { B, U } from './data/rules.js';
import { S } from './state.js';
import { I, MH, MW, N, T, expl, fctx, fimg, vis } from './core.js';

S.REVEAL = false;
const PT_SIGHT = 3; // tutulan nöqtə öz dairəsindən əlavə bu qədər xana görür
export function computeVis() {
  vis.fill(S.REVEAL ? 1 : 0);
  if (S.REVEAL) expl.fill(1);
  const light = (cx, cy, s) => {
    const r2 = s * s;
    for (let y = Math.max(0, Math.floor(cy - s)); y <= Math.min(MH - 1, Math.ceil(cy + s)); y++)
      for (let x = Math.max(0, Math.floor(cx - s)); x <= Math.min(MW - 1, Math.ceil(cx + s)); x++)
        if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r2) {
          vis[I(x, y)] = 1;
          expl[I(x, y)] = 1;
        }
  };
  // Ələ keçirilmiş nöqtə, orada bölmə qalmasa da, ətrafını işıqlandırır.
  for (const p of S.PTS) if (p.own === S.me) light(p.x / T, p.y / T, p.r / T + PT_SIGHT);
  for (const e of S.ents) {
    if (e.dead || e.team !== S.me) continue;
    light(
      e.x / T,
      e.y / T,
      Math.max(
        2,
        (e.cat === 'u' ? U[e.type].sight : B[e.type].sight + Math.max(e.w, e.h) / 2) - (S.WX.sight || 0)
      )
    );
  }
  const d = fimg.data;
  for (let i = 0; i < N; i++) {
    d[i * 4] = 4;
    d[i * 4 + 1] = 6;
    d[i * 4 + 2] = 9;
    d[i * 4 + 3] = vis[i] ? 0 : expl[i] ? 150 : 255;
  }
  fctx.putImageData(fimg, 0, 0);
}
export const seen = e =>
  e.team === S.me ||
  (e.type !== 'mine' &&
    (e.cat === 'u'
      ? vis[I(Math.min(MW - 1, (e.x / T) | 0), Math.min(MH - 1, (e.y / T) | 0))]
      : expl[I(e.tx, e.ty)] || expl[I(e.tx + e.w - 1, e.ty + e.h - 1)]));
