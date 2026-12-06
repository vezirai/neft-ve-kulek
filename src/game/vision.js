/* Görmə və duman (fog of war). */

import { B, U } from './data/rules.js';
import { S } from './state.js';
import { I, MH, MW, N, T, expl, fctx, fimg, vis } from './core.js';

S.REVEAL = false;
export function computeVis() {
  vis.fill(S.REVEAL ? 1 : 0);
  if (S.REVEAL) expl.fill(1);
  for (const e of S.ents) {
    if (e.dead || e.team !== 0) continue;
    const s = Math.max(
        2,
        (e.cat === 'u' ? U[e.type].sight : B[e.type].sight + Math.max(e.w, e.h) / 2) - (S.WX.sight || 0)
      ),
      cx = e.x / T,
      cy = e.y / T,
      r2 = s * s;
    for (let y = Math.max(0, Math.floor(cy - s)); y <= Math.min(MH - 1, Math.ceil(cy + s)); y++)
      for (let x = Math.max(0, Math.floor(cx - s)); x <= Math.min(MW - 1, Math.ceil(cx + s)); x++)
        if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r2) {
          vis[I(x, y)] = 1;
          expl[I(x, y)] = 1;
        }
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
  e.team === 0 ||
  (e.type !== 'mine' &&
    (e.cat === 'u'
      ? vis[I(Math.min(MW - 1, (e.x / T) | 0), Math.min(MH - 1, (e.y / T) | 0))]
      : expl[I(e.tx, e.ty)] || expl[I(e.tx + e.w - 1, e.ty + e.h - 1)]));
