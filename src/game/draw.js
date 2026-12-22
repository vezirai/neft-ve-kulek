/* Çəkmə: relyef, binalar, bölmələr, effektlər. */

import { B, SUPT, U } from './data/rules.js';
import { S } from './state.js';
import {
  CAP,
  I,
  MH,
  MW,
  N,
  T,
  WH,
  WW,
  col,
  ctx,
  expl,
  fogC,
  inb,
  mctx,
  mini,
  res,
  res0,
  ter
} from './core.js';
import { drawPts } from './points.js';
import { deploySpot } from './ai.js';
import { BUILD_GAP, canPlaceHere } from './production.js';
import { seen } from './vision.js';
import { drawBuildingSprite, drawFlame, drawProp, drawUnitSprite } from './sprites.js';
import { baked, radial, stamp } from './glow.js';
import { OPT } from './audio.js';
import { skinOf } from './data/skins.js';
import { drawWeather } from './loop.js';
import { inView, miniMatrix, screenMatrix, toMini, viewCorners, viewWorldRect, worldMatrix } from './view.js';

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
}
function slab(c, x, y, w, h, e1, e2) {
  c.fillStyle = e1;
  rr(c, x + 2, y + 2, w - 4, h - 4, 5);
  c.fill();
  c.fillStyle = e2;
  rr(c, x + 4, y + 4, w - 8, h - 8, 4);
  c.fill();
}
function tank3(c, x, y, r, tc) {
  const g = c.createRadialGradient(x - r * 0.35, y - r * 0.35, 1, x, y, r);
  g.addColorStop(0, '#d5dadd');
  g.addColorStop(1, '#737a80');
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, r, 0, 7);
  c.fill();
  c.strokeStyle = tc;
  c.lineWidth = 2;
  c.beginPath();
  c.arc(x, y, r - 2, 0, 7);
  c.stroke();
  c.fillStyle = '#5d646a';
  c.beginPath();
  c.arc(x, y, r * 0.35, 0, 7);
  c.fill();
}
/** '#rrggbb' + şəffaflıq → rgba() (görünüşlərin atəş rəngi üçün, nəticə keşlənir). */
const rgbC = new Map();
function rgba(h, a) {
  let v = rgbC.get(h);
  if (!v) rgbC.set(h, (v = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)).join(',')));
  return `rgba(${v},${a})`;
}
/** Sprite atlası yoxdursa yeni modellər oxşar köhnə prosedur rəsmlə çəkilir. */
const FB = {
  aa: 'tank',
  mlrs: 'arty',
  apc: 'scout',
  repair: 'harv',
  heli: 'drone',
  mboat: 'gunboat',
  hover: 'gunboat',
  radar: 'power',
  sam: 'turret',
  bunker: 'turret',
  helipad: 'factory'
};
export function drawBuilding(c, b, t) {
  const x0 = b.tx * T,
    y0 = b.ty * T,
    w = b.w * T,
    h = b.h * T,
    tc = col(b.team),
    red = S.fac[b.team] === 'iron';
  c.save();
  if (b.bt < 1) {
    c.beginPath();
    c.rect(x0 - 30, y0 + h + 6 - (h + 40) * b.bt, w + 60, h + 60);
    c.clip();
  }
  if (b.type !== 'mine') {
    c.fillStyle = 'rgba(0,0,0,.3)';
    rr(c, x0 + 7, y0 + 8, w - 4, h - 4, 6);
    c.fill();
  }
  switch (FB[b.type] || b.type) {
    case 'hq': {
      slab(c, x0, y0, w, h, red ? '#5c524c' : '#555c63', '#6c737a');
      c.fillStyle = red ? '#8a7c72' : '#848b92';
      rr(c, x0 + 10, y0 + 12, w - 36, h - 26, 4);
      c.fill();
      c.fillStyle = red ? '#9e8f84' : '#9aa1a8';
      c.fillRect(x0 + 10, y0 + 12, w - 36, 6);
      c.fillStyle = 'rgba(170,225,255,.75)';
      for (let i = 0; i < 5; i++) c.fillRect(x0 + 14 + i * 10.5, y0 + h - 22, 6, 4);
      c.fillStyle = tc.m;
      c.fillRect(x0 + 10, y0 + h - 14, w - 36, 4);
      const hx = x0 + w - 19,
        hy = y0 + 21;
      c.fillStyle = '#3d434a';
      c.beginPath();
      c.arc(hx, hy, 13, 0, 7);
      c.fill();
      c.strokeStyle = '#e8e8e8';
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(hx, hy, 10, 0, 7);
      c.stroke();
      c.fillStyle = '#e8e8e8';
      c.font = 'bold 11px sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText('H', hx, hy + 0.5);
      const rx = x0 + w - 19,
        ry = y0 + h - 21,
        ra = t * 1.5;
      c.fillStyle = '#4a5057';
      c.beginPath();
      c.arc(rx, ry, 8, 0, 7);
      c.fill();
      c.strokeStyle = '#cfd6dc';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(rx - Math.cos(ra) * 8, ry - Math.sin(ra) * 8);
      c.lineTo(rx + Math.cos(ra) * 8, ry + Math.sin(ra) * 8);
      c.stroke();
      c.fillStyle = '#ddd';
      c.fillRect(x0 + 14, y0 + 4, 1.5, 16);
      c.fillStyle = tc.m;
      c.beginPath();
      c.moveTo(x0 + 15.5, y0 + 4);
      for (let i = 0; i <= 6; i++) c.lineTo(x0 + 15.5 + i * 2, y0 + 4 + Math.sin(t * 4 - i * 0.8) * 1.2);
      for (let i = 6; i >= 0; i--) c.lineTo(x0 + 15.5 + i * 2, y0 + 11 + Math.sin(t * 4 - i * 0.8) * 1.2);
      c.fill();
      break;
    }
    case 'power': {
      if (!red) {
        slab(c, x0, y0, w, h, '#566067', '#6b737a');
        c.fillStyle = tc.m;
        c.fillRect(x0 + 6, y0 + h - 9, w - 12, 3);
        for (const [hx, hy, ph] of [
          [x0 + 20, y0 + 21, 0],
          [x0 + 44, y0 + 43, 1.3]
        ]) {
          c.fillStyle = '#cfd5d9';
          c.beginPath();
          c.arc(hx, hy, 4.5, 0, 7);
          c.fill();
          c.save();
          c.translate(hx + 5, hy + 7);
          c.rotate(t * 2.4 + ph);
          c.fillStyle = 'rgba(0,0,0,.18)';
          for (let k = 0; k < 3; k++) {
            c.rotate(2.094);
            c.beginPath();
            c.ellipse(13, 0, 13, 2.4, 0, 0, 7);
            c.fill();
          }
          c.restore();
          c.save();
          c.translate(hx, hy);
          c.rotate(t * 2.4 + ph);
          for (let k = 0; k < 3; k++) {
            c.rotate(2.094);
            c.fillStyle = '#f2f4f5';
            c.beginPath();
            c.ellipse(13, 0, 13, 2.4, 0, 0, 7);
            c.fill();
            c.fillStyle = tc.m;
            c.fillRect(22, -1.5, 4, 3);
          }
          c.restore();
          c.fillStyle = '#9aa2a8';
          c.beginPath();
          c.arc(hx, hy, 3, 0, 7);
          c.fill();
        }
      } else {
        slab(c, x0, y0, w, h, '#5a4e48', '#6e625a');
        tank3(c, x0 + 20, y0 + 22, 12, tc.m);
        tank3(c, x0 + 44, y0 + 40, 11, tc.m);
        c.fillStyle = '#3a3330';
        c.beginPath();
        c.arc(x0 + 46, y0 + 16, 7, 0, 7);
        c.fill();
        c.fillStyle = '#1a1514';
        c.beginPath();
        c.arc(x0 + 46, y0 + 16, 4, 0, 7);
        c.fill();
        const fl = 1 + Math.sin(t * 15) * 0.2;
        c.fillStyle = 'rgba(255,170,60,.85)';
        c.beginPath();
        c.ellipse(x0 + 46, y0 + 14, 3 * fl, 5 * fl, 0, 0, 7);
        c.fill();
      }
      break;
    }
    case 'refinery': {
      slab(c, x0, y0, w, h, red ? '#5a4e48' : '#566067', red ? '#6e625a' : '#6b737a');
      tank3(c, x0 + 19, y0 + 21, 13, tc.m);
      tank3(c, x0 + 47, y0 + 21, 13, tc.m);
      c.fillStyle = '#8b9298';
      c.fillRect(x0 + 19, y0 + 38, 58, 5);
      c.fillStyle = '#70777e';
      c.fillRect(x0 + 68, y0 + 8, 18, 28);
      c.fillStyle = tc.m;
      c.fillRect(x0 + 68, y0 + 8, 18, 5);
      c.fillStyle = '#4b5157';
      c.fillRect(x0 + 72, y0 + 17, 10, 3);
      c.fillRect(x0 + 72, y0 + 24, 10, 3);
      for (let i = 0; i < 8; i++) {
        c.fillStyle = i % 2 ? '#1d1d1d' : '#e8b92e';
        c.fillRect(x0 + 28 + i * 5, y0 + h - 10, 5, 6);
      }
      break;
    }
    case 'barracks': {
      slab(c, x0, y0, w, h, '#57594d', '#6a6c5d');
      c.fillStyle = red ? '#7a5a46' : '#6f7a52';
      rr(c, x0 + 8, y0 + 7, w - 16, h - 26, 4);
      c.fill();
      c.fillStyle = red ? '#644636' : '#5a6442';
      c.fillRect(x0 + 8, y0 + 7 + (h - 26) / 2, w - 16, (h - 26) / 2);
      c.fillStyle = 'rgba(255,255,255,.18)';
      c.fillRect(x0 + 8, y0 + 7 + (h - 26) / 2 - 1, w - 16, 2);
      c.fillStyle = tc.m;
      c.fillRect(x0 + 8, y0 + 7, 6, h - 26);
      c.fillStyle = '#2b2d27';
      c.fillRect(x0 + w / 2 - 6, y0 + h - 20, 12, 7);
      c.fillStyle = '#c7b48a';
      for (let i = 0; i < 6; i++) {
        c.beginPath();
        c.ellipse(x0 + 9 + i * 9, y0 + h - 8, 4.5, 3, 0, 0, 7);
        c.fill();
      }
      break;
    }
    case 'factory': {
      slab(c, x0, y0, w, h, red ? '#5a4e48' : '#566067', red ? '#6e625a' : '#6b737a');
      const g = c.createLinearGradient(x0 + 8, 0, x0 + w - 8, 0);
      g.addColorStop(0, '#666d74');
      g.addColorStop(0.5, '#a6adb3');
      g.addColorStop(1, '#666d74');
      c.fillStyle = g;
      rr(c, x0 + 8, y0 + 8, w - 16, h - 32, 5);
      c.fill();
      c.fillStyle = 'rgba(0,0,0,.14)';
      for (let x = x0 + 12; x < x0 + w - 10; x += 6) c.fillRect(x, y0 + 9, 1.5, h - 34);
      c.fillStyle = tc.m;
      c.fillRect(x0 + 8, y0 + 8, w - 16, 5);
      c.fillStyle = '#2f3438';
      c.fillRect(x0 + 22, y0 + h - 26, w - 44, 16);
      for (let i = 0; i < 10; i++) {
        c.fillStyle = i % 2 ? '#1d1d1d' : '#e8b92e';
        c.fillRect(x0 + 22 + (i * (w - 44)) / 10, y0 + h - 27, (w - 44) / 10, 3);
      }
      c.strokeStyle = '#e8b92e';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(x0 + w - 10, y0 + h - 8);
      c.lineTo(x0 + w - 10, y0 + h - 30);
      c.lineTo(x0 + w - 34, y0 + h - 30);
      c.stroke();
      break;
    }
    case 'turret': {
      const cx = x0 + 16,
        cy = y0 + 16;
      c.fillStyle = '#5f666d';
      c.beginPath();
      for (let k = 0; k < 8; k++) {
        const a = (k * Math.PI) / 4 + Math.PI / 8;
        c.lineTo(cx + Math.cos(a) * 15, cy + Math.sin(a) * 15);
      }
      c.fill();
      c.fillStyle = '#7c838a';
      c.beginPath();
      c.arc(cx, cy, 11, 0, 7);
      c.fill();
      c.save();
      c.translate(cx, cy);
      c.rotate(b.ta);
      c.fillStyle = '#363b40';
      c.fillRect(2, -2.4, 18, 4.8);
      c.fillStyle = tc.d;
      c.beginPath();
      c.arc(0, 0, 7.5, 0, 7);
      c.fill();
      c.fillStyle = tc.m;
      c.beginPath();
      c.arc(-1, 0, 5.5, 0, 7);
      c.fill();
      c.restore();
      break;
    }
    case 'laser': {
      const cx = x0 + 16,
        cy = y0 + 16;
      c.fillStyle = '#5f666d';
      c.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3;
        c.lineTo(cx + Math.cos(a) * 15, cy + Math.sin(a) * 15);
      }
      c.fill();
      c.fillStyle = '#dfe6e9';
      c.beginPath();
      c.arc(cx, cy, 10, 0, 7);
      c.fill();
      c.save();
      c.translate(cx, cy);
      c.rotate(b.ta);
      c.fillStyle = '#2f3a40';
      c.fillRect(0, -2.2, 16, 4.4);
      c.fillStyle = tc.l;
      c.fillRect(14, -1.5, 4, 3);
      c.restore();
      const g = c.createRadialGradient(cx, cy, 0, cx, cy, 8);
      g.addColorStop(0, '#fff');
      g.addColorStop(0.5, tc.m);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g;
      c.beginPath();
      c.arc(cx, cy, 6 + Math.sin(t * 4), 0, 7);
      c.fill();
      break;
    }
    case 'shipyard': {
      slab(c, x0, y0, w, h, red ? '#5a4e48' : '#566067', red ? '#6e625a' : '#6b737a');
      c.fillStyle = '#2f7aa3';
      c.fillRect(x0 + w - 30, y0 + 8, 22, h - 16);
      c.fillStyle = 'rgba(255,255,255,.25)';
      for (let i = 0; i < 4; i++) c.fillRect(x0 + w - 28, y0 + 14 + i * 18, 18, 1.5);
      c.fillStyle = '#7d858c';
      c.fillRect(x0 + 10, y0 + 10, w - 46, h - 36);
      c.fillStyle = tc.m;
      c.fillRect(x0 + 10, y0 + 10, w - 46, 5);
      c.fillStyle = '#3a4046';
      for (let i = 0; i < 3; i++) c.fillRect(x0 + 16 + i * 14, y0 + 24, 9, 22);
      c.strokeStyle = '#e8b92e';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(x0 + 16, y0 + h - 12);
      c.lineTo(x0 + 16, y0 + h - 26);
      c.lineTo(x0 + w - 20, y0 + h - 26);
      c.stroke();
      c.fillStyle = '#e8b92e';
      c.fillRect(x0 + w - 22, y0 + h - 26, 3, 8);
      break;
    }
    case 'wturb': {
      const cx = x0 + 16,
        cy = y0 + 16;
      c.fillStyle = '#5f666d';
      c.beginPath();
      c.arc(cx, cy, 9, 0, 7);
      c.fill();
      c.fillStyle = '#d8dde0';
      c.beginPath();
      c.arc(cx, cy, 4, 0, 7);
      c.fill();
      c.save();
      c.translate(cx + 4, cy + 6);
      c.rotate(t * 2 + b.id);
      c.fillStyle = 'rgba(0,0,0,.2)';
      for (let k = 0; k < 3; k++) {
        c.rotate(2.094);
        c.beginPath();
        c.ellipse(15, 0, 15, 2.4, 0, 0, 7);
        c.fill();
      }
      c.restore();
      c.save();
      c.translate(cx, cy);
      c.rotate(t * 2 + b.id);
      for (let k = 0; k < 3; k++) {
        c.rotate(2.094);
        c.fillStyle = '#f4f6f7';
        c.beginPath();
        c.ellipse(15, 0, 15, 2.4, 0, 0, 7);
        c.fill();
        c.fillStyle = tc.m;
        c.fillRect(25, -1.5, 4, 3);
      }
      c.restore();
      if (b.vip) {
        c.strokeStyle = 'rgba(242,184,75,.8)';
        c.setLineDash([3, 3]);
        c.lineWidth = 1.5;
        c.beginPath();
        c.arc(cx, cy, 14, 0, 7);
        c.stroke();
        c.setLineDash([]);
      }
      break;
    }
    case 'mine': {
      const cx = x0 + 16,
        cy = y0 + 16;
      c.fillStyle = '#2a2422';
      c.beginPath();
      c.arc(cx, cy, 6, 0, 7);
      c.fill();
      c.strokeStyle = '#6a5a4c';
      c.lineWidth = 1.5;
      c.stroke();
      if (Math.sin(t * 5) > 0) {
        c.fillStyle = '#ff3b30';
        c.beginPath();
        c.arc(cx, cy, 1.8, 0, 7);
        c.fill();
      }
      break;
    }
    case 'super': {
      slab(c, x0, y0, w, h, red ? '#5a4e48' : '#566067', red ? '#6e625a' : '#6b737a');
      const cx = x0 + 32,
        cy = y0 + 29,
        ch = S.P[b.team] ? Math.min(1, (S.P[b.team].sup || 0) / SUPT) : 0;
      if (!red) {
        c.strokeStyle = tc.m;
        c.lineWidth = 3;
        for (let k = 0; k < 3; k++) {
          const a0 = t * (2 + k) + k;
          c.beginPath();
          c.arc(cx, cy, 8 + k * 6, a0, a0 + 4);
          c.stroke();
        }
        c.fillStyle = `rgba(156,243,210,${0.3 + ch * 0.7})`;
        c.beginPath();
        c.arc(cx, cy, 5, 0, 7);
        c.fill();
      } else {
        const op = ch >= 1 ? 9 : 0;
        c.fillStyle = '#22262a';
        c.fillRect(cx - 16, cy - 14, 32, 28);
        c.fillStyle = '#7a2a1a';
        c.fillRect(cx - 16 - op, cy - 14, 16, 28);
        c.fillRect(cx + op, cy - 14, 16, 28);
        if (ch >= 1) {
          c.fillStyle = '#ddd';
          c.beginPath();
          c.arc(cx, cy, 5, 0, 7);
          c.fill();
          c.fillStyle = '#e4532f';
          c.beginPath();
          c.arc(cx, cy, 2.5, 0, 7);
          c.fill();
        }
      }
      c.fillStyle = '#1d2328';
      c.fillRect(x0 + 8, y0 + h - 10, w - 16, 4);
      c.fillStyle = ch >= 1 ? '#f2b84b' : tc.m;
      c.fillRect(x0 + 8, y0 + h - 10, (w - 16) * ch, 4);
      break;
    }
  }
  if (b.hp < b.maxhp * 0.5) {
    c.fillStyle = 'rgba(25,12,6,.28)';
    rr(c, x0 + 3, y0 + 3, w - 6, h - 6, 5);
    c.fill();
  }
  c.restore();
  if (b.bt < 1) {
    c.strokeStyle = 'rgba(255,210,90,.8)';
    c.setLineDash([4, 4]);
    c.lineWidth = 1.5;
    c.strokeRect(x0 + 2, y0 + 2, w - 4, h - 4);
    c.setLineDash([]);
  }
}
export function drawUnit(c, u, t) {
  const tc = col(u.team);
  c.save();
  c.translate(u.x, u.y);
  switch (FB[u.type] || u.type) {
    case 'rifle':
    case 'rocket': {
      const bob = u.moving ? Math.sin(u.anim * 12) * 1.4 : 0;
      c.fillStyle = 'rgba(0,0,0,.25)';
      c.beginPath();
      c.ellipse(2, 3, 5, 3, 0, 0, 7);
      c.fill();
      c.rotate(u.a);
      if (u.moving) {
        c.fillStyle = '#2b2b26';
        c.fillRect(-1 + bob, -3.6, 3, 2);
        c.fillRect(-1 - bob, 1.6, 3, 2);
      }
      c.fillStyle = tc.d;
      c.beginPath();
      c.ellipse(0, 0, 3.6, 4.6, 0, 0, 7);
      c.fill();
      c.fillStyle = tc.m;
      c.beginPath();
      c.ellipse(0.3, 0, 2.6, 3.6, 0, 0, 7);
      c.fill();
      c.fillStyle = '#2a2a2a';
      c.fillRect(1, 1.2, 7.5, 1.5);
      if (u.type === 'rocket') {
        c.fillStyle = '#4b5320';
        c.fillRect(-3.5, -4.4, 11, 2.8);
        c.fillStyle = '#1a1a1a';
        c.fillRect(7, -4.4, 1.5, 2.8);
      }
      c.fillStyle = '#3d4a2a';
      c.beginPath();
      c.arc(0.5, 0, 2.4, 0, 7);
      c.fill();
      break;
    }
    case 'sniper': {
      const bob = u.moving ? Math.sin(u.anim * 12) * 1.4 : 0;
      c.fillStyle = 'rgba(0,0,0,.25)';
      c.beginPath();
      c.ellipse(2, 3, 5, 3, 0, 0, 7);
      c.fill();
      c.rotate(u.a);
      if (u.moving) {
        c.fillStyle = '#2b2b26';
        c.fillRect(-1 + bob, -3.6, 3, 2);
        c.fillRect(-1 - bob, 1.6, 3, 2);
      }
      c.fillStyle = '#4f5a33';
      c.beginPath();
      c.ellipse(-1, 0, 4.4, 5, 0, 0, 7);
      c.fill();
      c.fillStyle = tc.d;
      c.beginPath();
      c.ellipse(0, 0, 3.4, 4.2, 0, 0, 7);
      c.fill();
      c.fillStyle = tc.m;
      c.beginPath();
      c.ellipse(0.3, 0, 2.4, 3.2, 0, 0, 7);
      c.fill();
      c.fillStyle = '#1c1c1c';
      c.fillRect(0, 0.8, 13, 1.3);
      c.fillStyle = '#3a3a3a';
      c.fillRect(2.5, -0.4, 3.5, 1.2);
      c.fillStyle = '#55602f';
      for (const [x, y] of [
        [-3, -3],
        [-2, 3],
        [-4, 0]
      ]) {
        c.beginPath();
        c.arc(x, y, 1.3, 0, 7);
        c.fill();
      }
      c.fillStyle = '#4a5a2c';
      c.beginPath();
      c.arc(0.5, 0, 2.4, 0, 7);
      c.fill();
      break;
    }
    case 'arty': {
      c.fillStyle = 'rgba(0,0,0,.28)';
      c.beginPath();
      c.ellipse(3, 4, 16, 11, 0, 0, 7);
      c.fill();
      c.rotate(u.a);
      c.fillStyle = '#24282b';
      c.fillRect(-14, -10, 28, 5.5);
      c.fillRect(-14, 4.5, 28, 5.5);
      c.fillStyle = '#3a3f43';
      const off = (u.anim * 30) % 4;
      for (let x = -14 + off; x < 14; x += 4) {
        c.fillRect(x, -10, 1.4, 5.5);
        c.fillRect(x, 4.5, 1.4, 5.5);
      }
      c.fillStyle = tc.d;
      rr(c, -13, -6.5, 26, 13, 2);
      c.fill();
      c.fillStyle = tc.m;
      rr(c, 4, -5.5, 8, 11, 2);
      c.fill();
      c.fillStyle = 'rgba(170,225,255,.7)';
      c.fillRect(10, -4, 1.6, 8);
      c.rotate(u.ta - u.a);
      c.translate(-4, 0);
      c.fillStyle = tc.d;
      rr(c, -7, -6, 13, 12, 2.5);
      c.fill();
      c.fillStyle = tc.m;
      rr(c, -6, -4.8, 10, 9.6, 2);
      c.fill();
      c.fillStyle = '#30363a';
      c.fillRect(4, -1.6, 22, 3.2);
      c.fillStyle = '#202427';
      c.fillRect(24, -2.4, 4, 4.8);
      c.fillStyle = tc.l;
      c.fillRect(-4, -3, 3, 2);
      break;
    }
    case 'scout': {
      c.fillStyle = 'rgba(0,0,0,.25)';
      c.beginPath();
      c.ellipse(3, 4, 10, 7, 0, 0, 7);
      c.fill();
      c.rotate(u.a);
      c.fillStyle = '#1d1f21';
      for (const [x, y] of [
        [-7, -7],
        [3, -7],
        [-7, 4.5],
        [3, 4.5]
      ])
        c.fillRect(x, y, 5, 2.6);
      c.fillStyle = tc.d;
      rr(c, -9, -5.5, 18, 11, 3);
      c.fill();
      c.fillStyle = tc.m;
      rr(c, -8, -4.5, 13, 9, 2);
      c.fill();
      c.fillStyle = 'rgba(170,225,255,.8)';
      c.fillRect(3, -3.5, 2.5, 7);
      c.fillStyle = '#2b2f33';
      c.fillRect(-3, -1, 11, 2);
      c.beginPath();
      c.arc(-3, 0, 2.5, 0, 7);
      c.fill();
      break;
    }
    case 'heavy':
    case 'tank': {
      c.fillStyle = 'rgba(0,0,0,.28)';
      c.beginPath();
      c.ellipse(3, 4, 14, 10, 0, 0, 7);
      c.fill();
      c.rotate(u.a);
      c.fillStyle = '#24282b';
      c.fillRect(-12, -9.5, 24, 5.5);
      c.fillRect(-12, 4, 24, 5.5);
      c.fillStyle = '#3a3f43';
      const off = (u.anim * 30) % 4;
      for (let x = -12 + off; x < 12; x += 4) {
        c.fillRect(x, -9.5, 1.4, 5.5);
        c.fillRect(x, 4, 1.4, 5.5);
      }
      c.fillStyle = tc.d;
      rr(c, -11, -6, 22, 12, 2);
      c.fill();
      c.fillStyle = tc.m;
      rr(c, -9, -4.5, 17, 9, 2);
      c.fill();
      c.rotate(u.ta - u.a);
      c.fillStyle = '#30363a';
      c.fillRect(3, -1.7, 14, 3.4);
      c.fillStyle = tc.d;
      c.beginPath();
      c.arc(-1, 0, 6.8, 0, 7);
      c.fill();
      c.fillStyle = tc.m;
      c.beginPath();
      c.arc(-1.5, 0, 5.2, 0, 7);
      c.fill();
      c.fillStyle = tc.l;
      c.beginPath();
      c.arc(-3, -1.5, 1.6, 0, 7);
      c.fill();
      break;
    }
    case 'flame': {
      c.fillStyle = 'rgba(0,0,0,.28)';
      c.beginPath();
      c.ellipse(3, 4, 14, 10, 0, 0, 7);
      c.fill();
      c.rotate(u.a);
      c.fillStyle = '#24282b';
      c.fillRect(-12, -9.5, 24, 5.5);
      c.fillRect(-12, 4, 24, 5.5);
      c.fillStyle = '#3a3f43';
      const off = (u.anim * 30) % 4;
      for (let x = -12 + off; x < 12; x += 4) {
        c.fillRect(x, -9.5, 1.4, 5.5);
        c.fillRect(x, 4, 1.4, 5.5);
      }
      c.fillStyle = tc.d;
      rr(c, -11, -6, 22, 12, 2);
      c.fill();
      c.fillStyle = '#c9a24a';
      c.beginPath();
      c.arc(-7, -2.6, 3, 0, 7);
      c.arc(-7, 2.6, 3, 0, 7);
      c.fill();
      c.rotate(u.ta - u.a);
      c.fillStyle = tc.m;
      rr(c, -3, -4.5, 11, 9, 2);
      c.fill();
      c.fillStyle = '#30363a';
      c.fillRect(7, -2.4, 8, 4.8);
      c.fillStyle = '#ff8a3d';
      c.fillRect(14, -1.2, 2, 2.4);
      break;
    }
    case 'mcv': {
      c.fillStyle = 'rgba(0,0,0,.28)';
      c.beginPath();
      c.ellipse(3, 4, 19, 12, 0, 0, 7);
      c.fill();
      c.rotate(u.a);
      c.fillStyle = '#1d1f21';
      for (const x of [-14, -5, 4]) (c.fillRect(x, -11, 6, 3), c.fillRect(x, 8, 6, 3));
      c.fillStyle = tc.d;
      rr(c, -17, -9, 34, 18, 3);
      c.fill();
      c.fillStyle = '#8a9198';
      rr(c, -15, -7, 22, 14, 2);
      c.fill();
      c.fillStyle = '#e8b92e';
      for (let i = 0; i < 4; i++) c.fillRect(-14 + i * 5.5, -7, 2.5, 14);
      c.fillStyle = tc.m;
      rr(c, 8, -8, 9, 16, 2.5);
      c.fill();
      c.fillStyle = 'rgba(170,225,255,.85)';
      c.fillRect(13, -6, 2.5, 12);
      c.strokeStyle = '#cfd6dc';
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(-4, 0);
      c.lineTo(-12, -12);
      c.stroke();
      c.fillStyle = '#cfd6dc';
      c.beginPath();
      c.arc(-12, -12, 2, 0, 7);
      c.fill();
      break;
    }
    case 'gunboat': {
      c.fillStyle = 'rgba(255,255,255,.15)';
      c.beginPath();
      c.ellipse(-4, 0, 18, 9, u.a, 0, 7);
      c.fill();
      c.rotate(u.a);
      c.fillStyle = tc.d;
      c.beginPath();
      c.moveTo(15, 0);
      c.quadraticCurveTo(6, -7.5, -12, -6.5);
      c.lineTo(-12, 6.5);
      c.quadraticCurveTo(6, 7.5, 15, 0);
      c.fill();
      c.fillStyle = tc.m;
      c.beginPath();
      c.moveTo(11, 0);
      c.quadraticCurveTo(4, -5, -9, -4.6);
      c.lineTo(-9, 4.6);
      c.quadraticCurveTo(4, 5, 11, 0);
      c.fill();
      c.fillStyle = '#dfe6ea';
      c.fillRect(-6, -3, 7, 6);
      c.fillStyle = 'rgba(170,225,255,.9)';
      c.fillRect(0, -2.5, 1.5, 5);
      c.fillStyle = '#2b2f33';
      c.fillRect(4, -1, 9, 2);
      break;
    }
    case 'frigate': {
      c.fillStyle = 'rgba(255,255,255,.14)';
      c.beginPath();
      c.ellipse(-6, 0, 26, 11, u.a, 0, 7);
      c.fill();
      c.rotate(u.a);
      c.fillStyle = '#5f676e';
      c.beginPath();
      c.moveTo(22, 0);
      c.quadraticCurveTo(10, -9, -20, -8);
      c.lineTo(-20, 8);
      c.quadraticCurveTo(10, 9, 22, 0);
      c.fill();
      c.fillStyle = '#8b949a';
      c.beginPath();
      c.moveTo(17, 0);
      c.quadraticCurveTo(8, -6.5, -16, -6);
      c.lineTo(-16, 6);
      c.quadraticCurveTo(8, 6.5, 17, 0);
      c.fill();
      c.fillStyle = tc.m;
      c.fillRect(-16, -6, 3, 12);
      c.fillStyle = '#c9d0d4';
      c.fillRect(-10, -4, 10, 8);
      c.fillStyle = '#4a5157';
      c.fillRect(-7, -1, 4, 2);
      c.rotate(u.ta - u.a);
      c.translate(8, 0);
      c.fillStyle = '#30363a';
      c.fillRect(2, -1.8, 15, 3.6);
      c.fillStyle = tc.d;
      c.beginPath();
      c.arc(0, 0, 5.5, 0, 7);
      c.fill();
      c.fillStyle = tc.m;
      c.beginPath();
      c.arc(-0.5, 0, 4, 0, 7);
      c.fill();
      break;
    }
    case 'drone': {
      const bob = Math.sin(t * 6 + u.id) * 1.5;
      c.fillStyle = 'rgba(0,0,0,.22)';
      c.beginPath();
      c.ellipse(8, 14, 9, 6, 0, 0, 7);
      c.fill();
      c.translate(0, -6 + bob);
      c.rotate(u.a);
      c.strokeStyle = '#30363a';
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(-7, -7);
      c.lineTo(7, 7);
      c.moveTo(-7, 7);
      c.lineTo(7, -7);
      c.stroke();
      for (const [x, y] of [
        [-7, -7],
        [7, 7],
        [-7, 7],
        [7, -7]
      ]) {
        c.fillStyle = 'rgba(220,230,235,.35)';
        c.beginPath();
        c.arc(x, y, 4.5, 0, 7);
        c.fill();
        const a = t * 40 + x + y;
        c.strokeStyle = 'rgba(255,255,255,.7)';
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(x - Math.cos(a) * 4.5, y - Math.sin(a) * 4.5);
        c.lineTo(x + Math.cos(a) * 4.5, y + Math.sin(a) * 4.5);
        c.stroke();
      }
      c.fillStyle = tc.d;
      c.beginPath();
      c.ellipse(0, 0, 5, 3.6, 0, 0, 7);
      c.fill();
      c.fillStyle = tc.m;
      c.beginPath();
      c.ellipse(0.5, 0, 3.6, 2.5, 0, 0, 7);
      c.fill();
      c.fillStyle = tc.l;
      c.fillRect(3, -0.8, 3, 1.6);
      break;
    }
    case 'harv': {
      c.fillStyle = 'rgba(0,0,0,.28)';
      c.beginPath();
      c.ellipse(3, 4, 15, 10, 0, 0, 7);
      c.fill();
      c.rotate(u.a);
      c.fillStyle = '#1d1f21';
      for (const x of [-11, -3, 6]) (c.fillRect(x, -9, 5, 3), c.fillRect(x, 6, 5, 3));
      const g = c.createLinearGradient(0, -7, 0, 7);
      g.addColorStop(0, '#9aa1a6');
      g.addColorStop(0.5, '#d3d8db');
      g.addColorStop(1, '#7c8388');
      c.fillStyle = g;
      rr(c, -14, -7, 19, 14, 5);
      c.fill();
      c.fillStyle = '#1a1418';
      c.fillRect(-12, -1.5, 15 * (u.cargo / CAP), 3);
      c.fillStyle = tc.m;
      rr(c, 5, -7, 9, 14, 2.5);
      c.fill();
      c.fillStyle = 'rgba(170,225,255,.85)';
      c.fillRect(10, -5, 2.5, 10);
      if (u.mining) {
        c.fillStyle = '#e8b92e';
        c.save();
        c.translate(15, 0);
        c.rotate(t * 10);
        c.fillRect(-3, -1, 6, 2);
        c.fillRect(-1, -3, 2, 6);
        c.restore();
      }
      break;
    }
  }
  c.restore();
}
// soft: yatağın modeli varsa ləkə yalnız neftə hopmuş torpaq kimi zəif çəkilir (tükəndikcə kiçilir).
/** Neft ləkəsi: forması yalnız bucaqdan (7 variant) asılıdır, ölçüsü ehtiyata görə miqyaslanır. */
const RES_R = 56; // hazır şəkildəki radius (kanvas 160)
function drawRes(c, i, soft = false) {
  const x = (i % MW) * T + 16 + ((i * 73) % 9) - 4,
    y = ((i / MW) | 0) * T + 16 + ((i * 37) % 9) - 4,
    rad = 8 + 14 * Math.sqrt(res[i] / res0[i]),
    v = i % 7;
  const img = baked(`res${v}${soft ? 's' : ''}`, 160, (g, m) => paintRes(g, m, m, RES_R, v * 0.4, soft));
  stamp(c, img, x, y, (rad / RES_R) * 80);
}
function paintRes(c, x, y, rad, a, soft) {
  // Yumşaq kənarlı ləkə: qonşu xanalarınkı bir-birinə qarışıb vahid neft gölməçəsi olur.
  const st = c.createRadialGradient(x, y, rad * 0.2, x, y, rad * 1.35);
  st.addColorStop(0, soft ? 'rgba(30,24,18,.38)' : 'rgba(18,15,16,.92)');
  st.addColorStop(0.55, soft ? 'rgba(34,28,20,.22)' : 'rgba(24,20,18,.7)');
  st.addColorStop(1, 'rgba(40,32,24,0)');
  c.fillStyle = st;
  c.beginPath();
  c.ellipse(x, y, rad * 1.35, rad * 1.05, a, 0, 7);
  c.fill();
  if (soft) return;
  const g = c.createLinearGradient(x - rad, y - rad, x + rad, y + rad);
  g.addColorStop(0, 'rgba(140,90,200,0)');
  g.addColorStop(0.5, 'rgba(120,170,180,.16)');
  g.addColorStop(1, 'rgba(210,150,80,0)');
  c.fillStyle = g;
  c.beginPath();
  c.ellipse(x - rad * 0.2, y - rad * 0.2, rad * 0.5, rad * 0.28, a, 0, 7);
  c.fill();
}
// upright=false: yer qatı (dünya koordinatları); true: şaquli qat (yalnız uçan mətnlər, proyeksiya koordinatları).
function drawFx(c, upright = false) {
  for (const f of S.fx) {
    if (f.w > 0) continue;
    if ((f.k === 'tx') !== upright) continue;
    const k = f.l / f.m;
    switch (f.k) {
      case 'fl': {
        const flash = radial('flash', [
          [0, 'rgba(255,250,210,1)'],
          [0.4, 'rgba(255,160,50,.8)'],
          [1, 'rgba(200,50,10,0)']
        ]);
        stamp(c, flash, f.x, f.y, f.s * (1.2 - k * 0.6), k);
        break;
      }
      case 'fi':
        c.fillStyle = `hsla(${20 + k * 30},100%,${45 + k * 20}%,${k})`;
        c.beginPath();
        c.arc(f.x, f.y, f.s * (0.6 + k * 0.4), 0, 7);
        c.fill();
        break;
      case 'sm':
        c.fillStyle = `rgba(45,40,38,${0.4 * k})`;
        c.beginPath();
        c.arc(f.x, f.y, f.s * (1 + (1 - k) * 1.6), 0, 7);
        c.fill();
        break;
      case 'tr':
        c.strokeStyle = f.c ? rgba(f.c, k) : `rgba(255,230,140,${k})`;
        c.lineWidth = 1.3;
        c.beginPath();
        c.moveTo(f.x, f.y);
        c.lineTo(f.x2, f.y2);
        c.stroke();
        break;
      case 'gl': {
        // Görünüşün partlayış parıltısı: genişlənib sönən rəngli işıq.
        const shine = radial('gl' + f.c, [
          [0, rgba(f.c, 0.85)],
          [0.45, rgba(f.c, 0.35)],
          [1, rgba(f.c, 0)]
        ]);
        stamp(c, shine, f.x, f.y, f.s * (1.6 - k * 0.8), k);
        break;
      }
      case 'mz':
        c.fillStyle = f.c ? rgba(f.c, k) : `rgba(255,240,180,${k})`;
        c.beginPath();
        c.arc(f.x, f.y, f.s, 0, 7);
        c.fill();
        break;
      case 'du':
        c.fillStyle = `rgba(40,30,40,${0.5 * k})`;
        c.beginPath();
        c.arc(f.x, f.y, f.s * (1.5 - k * 0.5), 0, 7);
        c.fill();
        break;
      case 'mk':
        c.strokeStyle = f.c;
        c.globalAlpha = k;
        c.lineWidth = 2;
        c.beginPath();
        c.ellipse(f.x, f.y, 6 + 14 * k, (6 + 14 * k) * 0.6, 0, 0, 7);
        c.stroke();
        c.globalAlpha = 1;
        break;
      case 'wk':
        c.strokeStyle = `rgba(255,255,255,${0.35 * k})`;
        c.lineWidth = 1.5;
        c.beginPath();
        c.ellipse(f.x, f.y, f.s * (2 - k), f.s * (2 - k) * 0.6, 0, 0, 7);
        c.stroke();
        break;
      case 'lz':
        c.globalAlpha = k;
        c.strokeStyle = f.c;
        c.lineWidth = 3.5;
        c.beginPath();
        c.moveTo(f.x, f.y);
        c.lineTo(f.x2, f.y2);
        c.stroke();
        c.strokeStyle = '#fff';
        c.lineWidth = 1.2;
        c.stroke();
        c.globalAlpha = 1;
        break;
      case 'tx':
        c.font = '800 14px "Nunito Sans",sans-serif';
        c.textAlign = 'center';
        c.fillStyle = f.c || '#ffd76e';
        c.globalAlpha = Math.min(1, k * 2);
        c.strokeStyle = 'rgba(0,0,0,.6)';
        c.lineWidth = 3;
        c.strokeText(f.s, f.x - f.y, (f.x + f.y) / 2 - (1 - k) * 20);
        c.fillText(f.s, f.x - f.y, (f.x + f.y) / 2 - (1 - k) * 20);
        c.globalAlpha = 1;
        break;
    }
  }
}
export function updFx(dt) {
  for (const f of S.fx) {
    if (f.w > 0) {
      f.w -= dt;
      continue;
    }
    f.l -= dt;
    if (f.vx !== undefined) {
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.vx *= 0.94;
      f.vy *= 0.94;
      if (f.k === 'sm') {
        f.x -= 4 * dt;
        f.y -= 10 * dt;
      }
    }
  }
  S.fx = S.fx.filter(f => f.l > 0);
  const cap = OPT.fxq ? 900 : 350;
  if (S.fx.length > cap) S.fx.splice(0, S.fx.length - cap);
}
/**
 * Dənizin canlı qatı (Codex üslubu): sahilə gələn köpük xətləri və açıq suda günəş parıltıları.
 * Statik dərinlik rəngi relyef kanvasındadır (map.js), burada yalnız zamanla dəyişən hissə çəkilir.
 */
function drawSea(t, x0, y0, x1, y1) {
  ctx.lineCap = 'round';
  for (const [x, y, nx, ny, ph] of S.coast) {
    if (x < x0 - T || x > x1 + T || y < y0 - T || y > y1 + T) continue;
    for (let k = 0; k < 2; k++) {
      // Dalğa sahilə doğru irəliləyir və sönür; iki dalğa yarım faza ilə.
      const f = (t * 0.22 + ph * 0.16 + k * 0.5) % 1,
        d = T * (0.05 + f * 0.45),
        cx = x + nx * d,
        cy = y + ny * d,
        a = Math.sin(f * Math.PI) * (0.38 - k * 0.08);
      ctx.strokeStyle = `rgba(214,226,214,${a.toFixed(3)})`;
      ctx.lineWidth = 1.6 + (1 - f) * 1.8;
      ctx.beginPath();
      ctx.moveTo(cx - ny * T * 0.62, cy + nx * T * 0.62);
      ctx.quadraticCurveTo(cx + nx * 4, cy + ny * 4, cx + ny * T * 0.62, cy - nx * T * 0.62);
      ctx.stroke();
    }
  }
  ctx.fillStyle = 'rgba(255,246,220,.22)';
  for (let ty = (y0 / T) | 0; ty <= y1 / T; ty++)
    for (let tx = (x0 / T) | 0; tx <= x1 / T; tx++) {
      if (!inb(tx, ty) || ter[I(tx, ty)] !== 2) continue;
      const s = Math.sin(t * 1.1 + tx * 1.7 + ty * 2.3);
      if (s > 0.9) {
        const gx = tx * T + ((tx * 7) % 19),
          gy = ty * T + ((ty * 5) % 17),
          w = 2 + (s - 0.9) * 40;
        // Ekranda üfüqi qısa parıltı: dünyada (1,-1) istiqaməti izometrik ekranda üfüqidir.
        ctx.fillRect(gx, gy, 1.4, 1.4);
        ctx.beginPath();
        ctx.moveTo(gx - w / 2, gy + w / 2);
        ctx.lineTo(gx + w / 2, gy - w / 2);
        ctx.strokeStyle = ctx.fillStyle;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
}
/**
 * Atış məsafəsi: yerdə yumşaq sahə (mərkəzdən kənara qalınlaşır) və nazik kənar xətti. Dünya koordinatında
 * çəkilir, izometrik matrislə 2:1 ellips olur. list = [[x, y, R], ...]; R — mərkəzdən (bölmə/bina ölçüsü ilə, edgeDist-ə uyğun).
 */
function drawRanges(list, k = 1) {
  if (!list.length) return;
  const area = baked('range', 512, (c, m) => {
    const g = c.createRadialGradient(m, m, (m - 1) * 0.55, m, m, m - 1);
    g.addColorStop(0, 'rgba(120,255,190,0)');
    g.addColorStop(0.85, 'rgba(120,255,190,.1)');
    g.addColorStop(1, 'rgba(120,255,190,.16)');
    c.fillStyle = g;
    c.beginPath();
    c.arc(m, m, m - 1, 0, Math.PI * 2);
    c.fill();
  });
  // Əvvəl bütün sahələr, sonra bütün kənar xətləri bir stroke ilə: bütün ordu seçiləndə növbə ilə çəkmək bahadır.
  for (const [x, y, R] of list) stamp(ctx, area, x, y, (R * 256) / 255, k);
  ctx.beginPath();
  for (const [x, y, R] of list) {
    ctx.moveTo(x + R, y);
    ctx.arc(x, y, R, 0, Math.PI * 2);
  }
  ctx.strokeStyle = `rgba(150,255,205,${0.42 * k})`;
  ctx.lineWidth = 1.2;
  ctx.stroke();
}
let zone = { key: '' };
/**
 * Tikinti sərhədi: yeni binanın bir hissəsi bu xəttin içində olmalıdır (canPlace: aralıq ≤ BUILD_GAP).
 * rects = [[tx, ty, w, h], ...]; forma yalnız binalar dəyişəndə yenidən qurulur.
 */
function drawZone(rects) {
  const key = rects.join(';');
  if (zone.key !== key) {
    const g = BUILD_GAP + 1,
      ins = new Uint8Array(N),
      at = (x, y) => inb(x, y) && ins[I(x, y)] === 1,
      area = new Path2D(),
      edge = new Path2D();
    for (const [tx, ty, w, h] of rects)
      for (let y = ty - g; y < ty + h + g; y++)
        for (let x = tx - g; x < tx + w + g; x++) if (inb(x, y)) ins[I(x, y)] = 1;
    // Üfüqi və şaquli kənarlar bütöv xətlərlə (hər xana ayrıca olsa, qırıq xətt pozulur).
    for (let y = 0; y <= MH; y++)
      for (let x = 0, s = -1; x <= MW; x++) {
        const on = x < MW && at(x, y) !== at(x, y - 1);
        if (on && s < 0) s = x;
        if (!on && s >= 0) {
          edge.moveTo(s * T, y * T);
          edge.lineTo(x * T, y * T);
          s = -1;
        }
      }
    for (let x = 0; x <= MW; x++)
      for (let y = 0, s = -1; y <= MH; y++) {
        const on = y < MH && at(x, y) !== at(x - 1, y);
        if (on && s < 0) s = y;
        if (!on && s >= 0) {
          edge.moveTo(x * T, s * T);
          edge.lineTo(x * T, y * T);
          s = -1;
        }
      }
    for (let y = 0; y < MH; y++)
      for (let x = 0, s = -1; x <= MW; x++) {
        const on = x < MW && at(x, y);
        if (on && s < 0) s = x;
        if (!on && s >= 0) {
          area.rect(s * T, y * T, (x - s) * T, T);
          s = -1;
        }
      }
    zone = { key, area, edge };
  }
  ctx.fillStyle = 'rgba(110,255,180,.06)';
  ctx.fill(zone.area);
  ctx.strokeStyle = 'rgba(8,40,28,.55)';
  ctx.lineWidth = 5;
  ctx.stroke(zone.edge);
  ctx.strokeStyle = 'rgba(125,255,192,.85)';
  ctx.lineWidth = 2;
  ctx.setLineDash([14, 7]);
  ctx.stroke(zone.edge);
  ctx.setLineDash([]);
}
/** Binanın tutacağı xanalar: yaşıl — olar, qırmızı — olmaz. */
function drawCells(tx, ty, w, h, ok) {
  ctx.fillStyle = ok ? 'rgba(60,255,160,.3)' : 'rgba(255,70,60,.45)';
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) ctx.fillRect((tx + x) * T + 1, (ty + y) * T + 1, T - 2, T - 2);
}
const rangeR = e => {
  const d = e.cat === 'u' ? U[e.type] : B[e.type];
  if (!d || !d.range) return 0;
  return d.range * T + (e.cat === 'u' ? e.r || 0 : (Math.max(e.w, e.h) * T) / 2);
};
export function render(t) {
  ctx.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
  ctx.fillStyle = '#05070a';
  ctx.fillRect(0, 0, S.VW, S.VH);

  /* ---- 1. Yer qatı: dünya koordinatlarında, izometrik matrislə ---- */
  worldMatrix(ctx);
  const { x0, y0, x1, y1 } = viewWorldRect();
  if (x1 > x0 && y1 > y0) ctx.drawImage(S.terrC, x0, y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0);
  const inV = (x, y, m) => inView(x, y, m);
  drawSea(t, x0, y0, x1, y1);
  const burnt = radial('scorch', [
    [0, 'rgba(18,12,8,.55)'],
    [1, 'rgba(18,12,8,0)']
  ]);
  for (const s of S.scorch) if (inV(s.x, s.y, s.r)) stamp(ctx, burnt, s.x, s.y, s.r);
  for (const i of S.resTiles)
    if (res[i] && expl[i]) {
      const x = (i % MW) * T + 16,
        y = ((i / MW) | 0) * T + 16;
      if (inV(x, y, 24)) drawRes(ctx, i, S.deposits.length > 0);
    }
  // Neft yatağı (Codex modeli): yastı olduğu üçün yer qatındadır — üstündən keçən bölmələr örtülməsin.
  for (const q of S.deposits)
    if (expl[I(q.tx, q.ty)] && inV(q.x, q.y, 96)) {
      q.k = q.tiles.some(i => res[i]) ? 'deposit' : 'deposit_dry';
      drawProp(ctx, q);
    }
  drawPts(ctx, t);
  // Seçilmiş öz bölmələrin və müdafiə binalarının atış məsafəsi (çox seçiləndə solğun: üst-üstə düşür).
  const ranged = S.sel.filter(e => e.team === S.me && !e.dead && rangeR(e));
  drawRanges(
    ranged.map(e => [e.x, e.y, rangeR(e)]),
    ranged.length > 6 ? 0.45 : 1
  );
  // Tikinti sərhədi: bina yerləşdiriləndə, Qərargah və ya Qərargah maşını seçiləndə.
  const one = S.sel.length === 1 && S.sel[0].team === S.me && !S.sel[0].dead ? S.sel[0] : null,
    spot = one && one.type === 'mcv' ? deploySpot(one) : null;
  let own = null;
  if (S.placing || spot || (one && one.type === 'hq')) {
    own = S.ents
      .filter(e => e.cat === 'b' && !e.dead && e.team === S.me && e.type !== 'mine')
      .map(e => [e.tx, e.ty, e.w, e.h]);
    if (spot) {
      own.push([spot.tx, spot.ty, 3, 3]);
      drawCells(spot.tx, spot.ty, 3, 3, spot.ok);
    }
  }
  const selSet = new Set(S.sel);
  // Dərinlik: izometrikdə arxada olan (x + y kiçik) əvvəl çəkilir.
  const depth = e => e.x + e.y;
  const bs = S.ents.filter(e => e.cat === 'b' && !e.dead && inV(e.x, e.y, (e.w + e.h) * T) && seen(e));
  const sb = S.sel.length === 1 && S.sel[0].cat === 'b' ? S.sel[0] : null;
  if (sb && sb.rally) {
    ctx.strokeStyle = 'rgba(120,255,190,.6)';
    ctx.setLineDash([5, 5]);
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(sb.x, sb.y);
    ctx.lineTo(sb.rally.x, sb.rally.y);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  // Binalar, bəzəklər (ağac, qaya, ev) və yerüstü bölmələr birlikdə sıralanır ki, bir-birinin arxasında qalsınlar;
  // uçanlar ən sonda.
  const items = [];
  for (const b of bs) items.push(b);
  if (S.propSprites) for (const p of S.props) if (inV(p.x, p.y, p.m || 48)) items.push(p);
  if (S.propSprites)
    // Neft nöqtələri: quruda işləyən nasos, dənizdə platforma — sahibinin rəngində.
    for (const p of S.PTS)
      if (expl[I(p.tx, p.ty)] && inV(p.x, p.y, 64))
        items.push({
          k: p.sea ? 'platform' : 'oilpump',
          v: p.sea ? 0 : Math.floor(t * 8 + p.tx),
          x: p.x,
          y: p.y,
          fac: p.own >= 0 ? S.fac[p.own] : 'neutral'
        });
  const air = [];
  for (const e of S.ents)
    if (e.cat === 'u' && !e.dead && inV(e.x, e.y, 30) && seen(e)) (U[e.type].fly ? air : items).push(e);
  items.sort((a, b) => depth(a) - depth(b));
  air.sort((a, b) => depth(a) - depth(b));
  const drawU = u => {
    if (selSet.has(u)) {
      ctx.strokeStyle = 'rgba(120,255,190,.95)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(u.x, u.y, u.r + 3, 0, 7);
      ctx.stroke();
    }
    if (!drawUnitSprite(ctx, u)) drawUnit(ctx, u, t);
  };
  for (const e of items) {
    if (e.cat === 'u') drawU(e);
    else if (e.cat === 'b') {
      if (!drawBuildingSprite(ctx, e, t)) drawBuilding(ctx, e, t);
    } else drawProp(ctx, e);
  }
  for (const [x, y] of S.FLARES)
    if (expl[I(x | 0, y | 0)] && inV(x * T, y * T, 300)) drawFlame(ctx, x * T, y * T, 212, t);
  for (const u of air) drawU(u);
  const us = items.filter(e => e.cat === 'u').concat(air);
  for (const p of S.proj) {
    if (p.dl > 0) continue;
    if (p.k === 'shell') {
      ctx.strokeStyle = p.c ? rgba(p.c, 0.75) : 'rgba(255,220,140,.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - Math.cos(p.a) * 8, p.y - Math.sin(p.a) * 8);
      ctx.stroke();
      ctx.fillStyle = p.c || '#fff3c0';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.c ? 2.6 : 2, 0, 7);
      ctx.fill();
    } else {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.a);
      ctx.fillStyle = '#ddd';
      ctx.fillRect(-5, -1.3, 8, 2.6);
      ctx.fillStyle = p.c ? rgba(p.c, 0.95) : 'rgba(255,170,60,.9)';
      ctx.beginPath();
      ctx.arc(-6, 0, 2.4, 0, 7);
      ctx.fill();
      ctx.restore();
    }
  }
  drawFx(ctx);
  // Super silah: yerdəki hədəf dairələri (raket və tornado özləri şaquli qatda).
  for (const s of S.specials)
    if (s.k !== 'tor') {
      ctx.strokeStyle = `rgba(255,60,40,${0.5 + 0.5 * Math.sin(t * 12)})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 150, 0, 7);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(s.x, s.y, 18, 0, 7);
      ctx.stroke();
    }
  for (const e of bs)
    if (selSet.has(e)) {
      ctx.strokeStyle = 'rgba(120,255,190,.8)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(e.tx * T + 1, e.ty * T + 1, e.w * T - 2, e.h * T - 2);
    }
  if (S.placing) {
    const d = B[S.placing],
      tx = Math.round(S.hover.x / T - d.w / 2),
      ty = Math.round(S.hover.y / T - d.h / 2),
      ok = canPlaceHere(S.placing, tx, ty);
    ctx.globalAlpha = 0.55;
    const ghost = {
      tx,
      ty,
      w: d.w,
      h: d.h,
      team: 0,
      type: S.placing,
      skin: skinOf(S.META, S.placing),
      ta: Math.PI * 0.75,
      hp: 1,
      maxhp: 1,
      bt: 1
    };
    ctx.globalAlpha = 1;
    if (d.range) drawRanges([[(tx + d.w / 2) * T, (ty + d.h / 2) * T, rangeR(ghost)]]);
    ctx.globalAlpha = 0.55;
    if (!drawBuildingSprite(ctx, ghost, t)) drawBuilding(ctx, ghost, t);
    ctx.globalAlpha = 1;
    drawCells(tx, ty, d.w, d.h, ok);
  }
  if (S.targeting) {
    const r = S.fac[S.me] === 'green' ? 60 : 150;
    ctx.strokeStyle = 'rgba(255,90,60,.95)';
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(S.hover.x, S.hover.y, r, 0, 7);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(fogC, 0, 0, WW, WH);
  if (own && own.length) drawZone(own); // dumanın üstündə: sərhəd bütöv görünsün
  ctx.strokeStyle = 'rgba(0,0,0,.6)';
  ctx.lineWidth = 4;
  ctx.strokeRect(0, 0, WW, WH);

  /* ---- 2. Şaquli qat: proyeksiya koordinatlarında (px = x − y, py = (x + y) / 2) ---- */
  screenMatrix(ctx);
  if (sb && sb.rally) {
    const px = sb.rally.x - sb.rally.y,
      py = (sb.rally.x + sb.rally.y) / 2;
    ctx.fillStyle = '#7dffc0';
    ctx.fillRect(px - 1, py - 14, 2, 14);
    ctx.fillRect(px, py - 14, 8, 5);
  }
  for (const s of S.specials) {
    const px = s.x - s.y,
      py = (s.x + s.y) / 2;
    if (s.k === 'tor') {
      const gc = S.fac[s.team] === 'green' ? '190,235,220' : '200,190,170';
      for (let i = 0; i < 44; i++) {
        const h = i / 44,
          a = t * 7 + i * 0.7,
          r = 8 + h * 46;
        ctx.fillStyle = `rgba(${gc},${0.35 * (1 - h * 0.5)})`;
        ctx.beginPath();
        ctx.ellipse(px + Math.cos(a) * r, py - h * 60 + Math.sin(a) * r * 0.4, 4 + h * 6, 3 + h * 4, 0, 0, 7);
        ctx.fill();
      }
    } else {
      const k = Math.max(0, s.t / 3.2),
        my = py - k * 520;
      ctx.fillStyle = '#e6e6e6';
      ctx.fillRect(px - 3.5, my - 18, 7, 18);
      ctx.fillStyle = '#c0392b';
      ctx.fillRect(px - 3.5, my - 18, 7, 4);
      ctx.fillStyle = 'rgba(255,170,60,.9)';
      ctx.beginPath();
      ctx.arc(px, my - 22, 4.5, 0, 7);
      ctx.fill();
    }
  }
  drawFx(ctx, true);
  for (const u of us) {
    if (!u.rank) continue;
    const px = u.x - u.y,
      py = (u.x + u.y) / 2;
    ctx.fillStyle = '#f2b84b';
    for (let k = 0; k < u.rank; k++) {
      const cx = px + u.r - 2,
        cy = py - u.r * 0.5 - 6 - k * 4;
      ctx.beginPath();
      ctx.moveTo(cx - 4, cy);
      ctx.lineTo(cx, cy + 3);
      ctx.lineTo(cx + 4, cy);
      ctx.lineTo(cx + 4, cy + 1.8);
      ctx.lineTo(cx, cy + 4.8);
      ctx.lineTo(cx - 4, cy + 1.8);
      ctx.fill();
    }
  }
  for (const e of [...bs, ...us]) {
    const s = selSet.has(e);
    if (!s && !(e.hp < e.maxhp && S.time - (e.hitT ?? -99) < 4)) continue;
    const f = Math.max(0, e.hp / e.maxhp);
    let w, x, y;
    if (e.cat === 'b') {
      // Binanın rombunun yuxarı küncünün üstü
      w = Math.min(90, (e.w + e.h) * T * 0.45);
      x = e.x - e.y - w / 2;
      y = ((e.tx + e.ty) * T) / 2 - 10;
    } else {
      w = 22;
      x = e.x - e.y - 11;
      y = (e.x + e.y) / 2 - e.r * 0.6 - 10;
    }
    ctx.fillStyle = 'rgba(0,0,0,.6)';
    ctx.fillRect(x - 1, y - 1, w + 2, 5);
    ctx.fillStyle = f > 0.5 ? '#4be08f' : f > 0.25 ? '#f2c14b' : '#ef5a3c';
    ctx.fillRect(x, y, w * f, 3);
    if (e.type === 'harv' && s) {
      ctx.fillStyle = 'rgba(0,0,0,.6)';
      ctx.fillRect(x - 1, y + 4, w + 2, 4);
      ctx.fillStyle = '#b88cff';
      ctx.fillRect(x, y + 5, (w * e.cargo) / CAP, 2);
    }
  }

  /* ---- 3. Ekran qatı ---- */
  ctx.setTransform(S.dpr, 0, 0, S.dpr, 0, 0);
  drawWeather(t);
  if (S.dragBox) {
    const x = Math.min(S.dragBox.x0, S.dragBox.x1),
      y = Math.min(S.dragBox.y0, S.dragBox.y1),
      w = Math.abs(S.dragBox.x1 - S.dragBox.x0),
      h = Math.abs(S.dragBox.y1 - S.dragBox.y0);
    ctx.fillStyle = 'rgba(120,255,190,.12)';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(120,255,190,.9)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, w, h);
  }
}
export function renderMini() {
  mctx.setTransform(1, 0, 0, 1, 0, 0);
  mctx.fillStyle = '#05070a';
  mctx.fillRect(0, 0, mini.width, mini.height);
  // Relyef və duman: dünya koordinatlarında, romb matrisi ilə
  miniMatrix(mctx);
  mctx.imageSmoothingEnabled = false;
  mctx.drawImage(S.miniT, 0, 0, WW, WH);
  mctx.fillStyle = '#1a1020';
  for (const i of S.resTiles) if (res[i] && expl[i]) mctx.fillRect((i % MW) * T, ((i / MW) | 0) * T, T, T);
  for (const e of S.ents) {
    if (e.dead || !seen(e) || e.cat !== 'b') continue;
    mctx.fillStyle = col(e.team).m;
    mctx.fillRect(e.tx * T, e.ty * T, e.w * T, e.h * T);
  }
  mctx.imageSmoothingEnabled = true;
  mctx.drawImage(fogC, 0, 0, WW, WH);
  // Bölmələr, nöqtələr, siqnallar: mini xəritə piksellərində
  mctx.setTransform(1, 0, 0, 1, 0, 0);
  for (const e of S.ents) {
    if (e.dead || !seen(e) || e.cat !== 'u') continue;
    const p = toMini(e.x, e.y);
    mctx.fillStyle = col(e.team).m;
    mctx.fillRect(p.x - 1.5, p.y - 1.5, 3, 3);
  }
  for (const pt of S.PTS) {
    if (!expl[I(pt.tx, pt.ty)]) continue;
    const { x, y } = toMini(pt.tx * T + 16, pt.ty * T + 16);
    mctx.fillStyle = pt.own >= 0 ? col(pt.own).m : '#fff';
    mctx.strokeStyle = '#000';
    mctx.lineWidth = 1;
    mctx.beginPath();
    mctx.moveTo(x, y - 5);
    mctx.lineTo(x + 5, y);
    mctx.lineTo(x, y + 5);
    mctx.lineTo(x - 5, y);
    mctx.closePath();
    mctx.fill();
    mctx.stroke();
  }
  S.pings = S.pings.filter(p => S.time - p.t < 3);
  for (const pg of S.pings) {
    const a = (S.time - pg.t) % 1,
      p = toMini(pg.x, pg.y);
    mctx.strokeStyle = `rgba(255,80,60,${1 - a})`;
    mctx.lineWidth = 2;
    mctx.beginPath();
    mctx.arc(p.x, p.y, 4 + a * 14, 0, 7);
    mctx.stroke();
  }
  // Görünən sahə: ekranın dörd küncü
  mctx.strokeStyle = '#fff';
  mctx.lineWidth = 1.5;
  mctx.beginPath();
  for (const c of viewCorners()) {
    const p = toMini(c.x, c.y);
    mctx.lineTo(p.x, p.y);
  }
  mctx.closePath();
  mctx.stroke();
}
