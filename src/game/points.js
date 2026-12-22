/* Strateji nöqtələr (neft buruqları, platformalar) və onların AI-si. */

import { U } from './data/rules.js';
import * as Voice from './voice.js';
import { rand } from './rng.js';
import { cos, hypot, sin } from './dmath.js';
import { S } from './state.js';
import { I, T, col, dist, expl, human, inb, ter } from './core.js';
import { pathTo } from './pathfinding.js';
import { ping } from './combat.js';
import { toast } from './ui.js';
import { sfx } from './audio.js';

export function updPts(dt) {
  for (const p of S.PTS) {
    const c = [0, 0];
    for (const e of S.ents) {
      if (
        e.dead ||
        e.cat !== 'u' ||
        e.type === 'harv' ||
        e.type === 'mcv' ||
        U[e.type].fly ||
        !!U[e.type].nav !== p.sea
      )
        continue;
      if (Math.abs(e.x - p.x) < p.r && Math.abs(e.y - p.y) < p.r && hypot(e.x - p.x, e.y - p.y) < p.r)
        c[e.team]++;
    }
    p.c = c;
    const dir = c[0] && !c[1] ? -1 : c[1] && !c[0] ? 1 : 0;
    if (dir)
      p.prog = Math.max(
        -1,
        Math.min(1, p.prog + ((dir * dt) / 7) * Math.min(2, 1 + 0.25 * (Math.max(c[0], c[1]) - 1)))
      );
    else if (!c[0] && !c[1] && p.own < 0) p.prog *= 1 - dt * 0.15;
    const pv = p.own;
    if (p.prog <= -1) p.own = 0;
    else if (p.prog >= 1) p.own = 1;
    else if ((p.own === 0 && p.prog > 0) || (p.own === 1 && p.prog < 0)) p.own = -1;
    if (p.own !== pv) {
      if (p.own === S.me) {
        toast(p.n + ' ' + p.L + ' ələ keçirildi: +' + p.inc + '/san');
        Voice.say('derrick_captured');
        sfx('ready');
      } else if (pv === S.me) {
        toast(p.n + ' ' + p.L + ' itirildi!', 'bad');
        Voice.say('derrick_lost');
        sfx('alarm');
        ping(p.x, p.y);
      } else if (p.own >= 0) {
        toast('Düşmən ' + p.n + ' ' + p.L + ' nöqtəsini tutdu', 'bad');
        ping(p.x, p.y);
      }
    }
    if (p.own >= 0 && S.P[p.own]) {
      const v = p.inc * dt * (human(p.own) ? 1 : S.AI.inc);
      S.P[p.own].credits += v;
      S.P[p.own].oil += v; // nöqtələr də neft hasilatıdır (Neft yarışı)
    }
  }
}
export function drawPts(c, t) {
  for (const p of S.PTS) {
    if (!expl[I(p.tx, p.ty)]) continue;
    const x = p.x,
      y = p.y,
      oc = p.own >= 0 ? col(p.own).m : '#e8e8e8';
    c.save();
    c.globalAlpha = 0.9;
    c.strokeStyle = oc;
    c.lineWidth = 2;
    c.setLineDash([6, 6]);
    c.lineDashOffset = -t * 8;
    c.beginPath();
    c.arc(x, y, p.r, 0, 7);
    c.stroke();
    c.setLineDash([]);
    c.globalAlpha = 0.1;
    c.fillStyle = oc;
    c.beginPath();
    c.arc(x, y, p.r, 0, 7);
    c.fill();
    c.restore();
    // Sprite rejimində qurğunun özü və bayraq draw.js-də sprite kimi (dərinliklə) çəkilir.
    if (S.propSprites) {
      /* yalnız dairə, irəliləyiş və hərf */
    } else if (p.sea) {
      c.fillStyle = 'rgba(0,0,0,.3)';
      c.fillRect(x - 17, y - 11, 38, 30);
      c.strokeStyle = '#3d4247';
      c.lineWidth = 3;
      for (const [a, b] of [
        [-14, -10],
        [14, -10],
        [-14, 14],
        [14, 14]
      ]) {
        c.beginPath();
        c.moveTo(x + a, y + b);
        c.lineTo(x + a * 1.1, y + b + 6);
        c.stroke();
      }
      c.fillStyle = '#6c737a';
      c.fillRect(x - 18, y - 14, 36, 28);
      c.fillStyle = '#8a9198';
      c.fillRect(x - 16, y - 12, 32, 24);
      c.fillStyle = '#e0a22b';
      c.fillRect(x + 6, y + 4, 8, 6);
      c.strokeStyle = '#c7ccd1';
      c.lineWidth = 1.6;
      c.beginPath();
      c.moveTo(x - 10, y + 8);
      c.lineTo(x - 4, y - 24);
      c.lineTo(x + 2, y + 8);
      c.moveTo(x - 8, y);
      c.lineTo(x, y);
      c.moveTo(x - 6, y - 8);
      c.lineTo(x - 2, y - 8);
      c.stroke();
      c.fillStyle = 'rgba(255,140,40,' + (0.6 + 0.4 * sin(t * 9)) + ')';
      c.beginPath();
      c.arc(x + 15, y - 14, 3, 0, 7);
      c.fill();
    } else {
      c.fillStyle = '#a08a62';
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * 6.28;
        c.beginPath();
        c.ellipse(x + cos(a) * 15, y + sin(a) * 12, 5, 3.4, a, 0, 7);
        c.fill();
      }
      c.fillStyle = '#4a4743';
      c.fillRect(x - 10, y + 2, 20, 4);
      c.strokeStyle = '#3a3734';
      c.lineWidth = 2.2;
      c.beginPath();
      c.moveTo(x - 5, y + 3);
      c.lineTo(x, y - 9);
      c.lineTo(x + 5, y + 3);
      c.stroke();
      const a = sin(t * 2.2 + p.tx) * 0.3;
      c.save();
      c.translate(x, y - 9);
      c.rotate(a);
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(-11, 0);
      c.lineTo(10, 0);
      c.stroke();
      c.fillStyle = '#5b3a2a';
      c.beginPath();
      c.arc(11, 2, 4, -1.6, 1.6);
      c.fill();
      c.restore();
    }
    if (!S.propSprites) {
      const fx0 = x + (p.sea ? -16 : -14),
        fy = y - (p.sea ? 30 : 24);
      c.strokeStyle = '#ddd';
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(fx0, fy + 20);
      c.lineTo(fx0, fy);
      c.stroke();
      c.fillStyle = oc;
      c.beginPath();
      c.moveTo(fx0, fy);
      c.lineTo(fx0 + 12 + sin(t * 6) * 1.5, fy + 3);
      c.lineTo(fx0, fy + 7);
      c.fill();
    }
    if (Math.abs(p.prog) > 0.01 && Math.abs(p.prog) < 1) {
      c.strokeStyle = 'rgba(0,0,0,.5)';
      c.lineWidth = 5;
      c.beginPath();
      c.arc(x, y, p.r - 6, 0, 7);
      c.stroke();
      c.strokeStyle = col(p.prog < 0 ? 0 : 1).m;
      c.lineWidth = 3;
      c.beginPath();
      c.arc(x, y, p.r - 6, -Math.PI / 2, -Math.PI / 2 + Math.abs(p.prog) * 6.283);
      c.stroke();
    }
    c.fillStyle = 'rgba(0,0,0,.65)';
    c.beginPath();
    c.arc(x + (p.sea ? 20 : 17), y - (p.sea ? 20 : 16), 8, 0, 7);
    c.fill();
    c.fillStyle = oc;
    c.font = '800 11px Nunito Sans,sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(p.L, x + (p.sea ? 20 : 17), y - (p.sea ? 20 : 16) + 0.5);
  }
}
export function aiPts(my, home) {
  if (!S.PTS.length) return;
  for (const p of S.PTS) {
    if (p.own === 1 && !p.c[0]) continue;
    const land = !p.sea,
      pool = home.filter(
        u =>
          !u.cap &&
          (u.order.t === 'idle' || u.order.t === 'move') &&
          !!U[u.type].nav === p.sea &&
          !U[u.type].fly
      );
    const sent = my.filter(u => u.cap === p.L && !u.dead).length;
    if (sent >= (p.c[0] ? 4 : 2)) continue;
    pool.sort((a, b) => dist(a, p) - dist(b, p));
    for (const u of pool.slice(0, (p.c[0] ? 4 : 2) - sent)) {
      u.cap = p.L;
      u.order = { t: 'amove', x: p.x + (rand() - 0.5) * 30, y: p.y + (rand() - 0.5) * 30 };
      pathTo(u, u.order.x, u.order.y);
    }
  }
  for (const u of my)
    if (u.cap) {
      const p = S.PTS.find(q => q.L === u.cap);
      if (p && p.own === 1 && !p.c[0] && u.order.t === 'idle' && rand() < 0.03) u.cap = null;
    }
  const idleS = my.filter(u => u.cat === 'u' && U[u.type].nav && !u.cap && u.order.t === 'idle');
  if (idleS.length >= 3 && rand() < 0.2) {
    let best = null,
      bd = 1e9;
    for (const e of S.ents) {
      if (e.dead || e.team !== 0 || e.type === 'mine') continue;
      const tx = e.cat === 'b' ? e.tx + 1 : (e.x / T) | 0,
        ty = e.cat === 'b' ? e.ty + 1 : (e.y / T) | 0;
      let w = null,
        wd = 99;
      for (let y = ty - 7; y <= ty + 7; y++)
        for (let x = tx - 7; x <= tx + 7; x++)
          if (inb(x, y) && ter[I(x, y)] === 2) {
            const d = hypot(x - tx, y - ty);
            if (d < wd) {
              wd = d;
              w = [x, y];
            }
          }
      if (!w) continue;
      const d = hypot(w[0] * T - idleS[0].x, w[1] * T - idleS[0].y) + (e.cat === 'b' ? 0 : 200);
      if (d < bd) {
        bd = d;
        best = w;
      }
    }
    if (best) {
      for (const u of idleS) {
        u.order = {
          t: 'amove',
          x: best[0] * T + 16 + (rand() - 0.5) * 40,
          y: best[1] * T + 16 + (rand() - 0.5) * 40
        };
        pathTo(u, u.order.x, u.order.y);
      }
      toast('Düşmən gəmiləri sahilə hücum edir!', 'bad');
      Voice.say('enemy_fleet');
      ping(best[0] * T, best[1] * T);
    }
  }
}
