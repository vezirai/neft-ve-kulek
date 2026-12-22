/* Xəritə generasiyası (relyef, neft yataqları, keçidlər). */

import { PALS } from './data/palettes.js';
import { S } from './state.js';
import { I, MH, MW, N, T, WH, WW, inb, res, res0, rng, ter, vnoise } from './core.js';
import { deco, isW } from './named-maps.js';
import { hasSprites, spriteSize, textures } from './sprites.js';

const PROP_MODELS = ['rock', 'tree', 'pine', 'house', 'bush', 'pumpjack'];
const CODEX_PROPS = ['container', 'crane', 'pole', 'jersey'];
const QUARTER = Math.PI / 2,
  snap4 = a => Math.round(a / QUARTER) * QUARTER;

/**
 * Codex səhnəsinin bəzəkləri (görünüş üçün, simulyasiyaya təsir etmir; hamısı xana hash-i ilə — r() toxunulmur):
 * suya yaxın qayalıq xanalar liman olur (konteyner, suya baxan kran), yolların kənarında elektrik dirəkləri,
 * nəzarət nöqtələrinin ətrafında beton səddlər.
 */
function placeCodexProps() {
  const hash = i => Math.imul(i + 7, 2654435761) >>> 0,
    near = (tx, ty, R) => {
      let best = null;
      for (let dy = -R; dy <= R; dy++)
        for (let dx = -R; dx <= R; dx++) {
          const x = tx + dx,
            y = ty + dy;
          if (inb(x, y) && isW(I(x, y)) && (!best || dx * dx + dy * dy < best[0]))
            best = [dx * dx + dy * dy, dx, dy];
        }
      return best;
    };
  for (const q of S.props) {
    if (q.k !== 'rock') continue;
    const tx = (q.x / T) | 0,
      ty = (q.y / T) | 0,
      w = near(tx, ty, 2);
    if (!w) continue;
    const h = hash(I(tx, ty));
    q.x = tx * T + 16;
    q.y = ty * T + 16;
    if (h % 5 === 0) {
      q.k = 'crane';
      q.v = 0;
      q.a = snap4(Math.atan2(w[2], w[1]) + QUARTER); // modelin oxu −y istiqamətindədir
    } else if (h % 4 !== 0) {
      q.k = 'container';
      q.v = 0;
      q.a = (h >>> 4) % 2 ? QUARTER : 0;
    }
  }
  // Hazır xəritələrdə yolların öz fənərləri var (S.CPROPS): dirək qoyulmur.
  for (const rd of S.CPROPS ? [] : S.ROADS) {
    let acc = 2.5;
    for (let k = 1; k < rd.length; k++) {
      const [ax, ay] = rd[k - 1],
        [bx, by] = rd[k],
        L = Math.hypot(bx - ax, by - ay);
      for (; acc < L; acc += 6) {
        const f = acc / L,
          side = (k + Math.round(acc)) % 2 ? 1 : -1,
          x = ax + (bx - ax) * f - ((by - ay) / L) * 1.05 * side,
          y = ay + (by - ay) * f + ((bx - ax) / L) * 1.05 * side,
          i = I(x | 0, y | 0);
        if (inb(x | 0, y | 0) && ter[i] === 0 && !res[i])
          S.props.push({ k: 'pole', v: 0, x: x * T, y: y * T, a: snap4(Math.atan2(by - ay, bx - ax)) });
      }
      acc -= L;
    }
  }
  for (const pt of S.PTS) {
    if (pt.sea) continue;
    const h = hash(pt.tx * 131 + pt.ty);
    for (let j = 0; j < 3; j++) {
      const th = (h % 628) / 100 + (j * 2 * Math.PI) / 3,
        x = pt.x + Math.cos(th) * pt.r * 1.08,
        y = pt.y + Math.sin(th) * pt.r * 1.08,
        i = I((x / T) | 0, (y / T) | 0);
      if (inb((x / T) | 0, (y / T) | 0) && ter[i] === 0)
        S.props.push({ k: 'jersey', v: 0, x, y, a: snap4(th) });
    }
  }
}

export function genMap(seed, rock = 0.66) {
  const n1 = vnoise(seed),
    n2 = vnoise(seed + 77);
  res.fill(0);
  res0.fill(0);
  for (let y = 0; y < MH; y++)
    for (let x = 0; x < MW; x++) {
      const i = I(x, y),
        coast = 55.5 + n2(y / 4, 2) * 4.5 - (y > 40 ? (y - 40) * 0.5 : 0);
      let t = x > coast ? 2 : x > coast - 1.8 ? 1 : 0;
      const dB = Math.min(
        Math.hypot(x - S.PB[0] - 1, y - S.PB[1] - 1),
        Math.hypot(x - S.EB[0] - 1, y - S.EB[1] - 1)
      );
      let dF = 99;
      for (const f of S.FIELDS) dF = Math.min(dF, Math.hypot(x - f[0], y - f[1]) - f[2]);
      if (t === 0 && n1(x / 3.6, y / 3.6) > rock && dB > 7.5 && dF > 2) t = 3;
      ter[i] = t;
    }
  for (const f of S.FIELDS)
    for (let y = f[1] - 4; y <= f[1] + 4; y++)
      for (let x = f[0] - 4; x <= f[0] + 4; x++) {
        if (!inb(x, y)) continue;
        const i = I(x, y),
          d = Math.hypot(x - f[0], y - f[1]) + n1(x / 2, y / 2) * 1.2 - 0.6;
        if (d < f[2] && ter[i] < 2) {
          ter[i] = 0;
          res[i] = res0[i] = Math.round(f[3] * 1.7 * (1 - (d / f[2]) * 0.4));
        }
      }
  let s = reach(S.PB);
  if (!s[I(S.EB[0], S.EB[1])]) {
    carve(S.PB, S.EB);
    s = reach(S.PB);
  }
  for (const f of S.FIELDS)
    if (!s[I(f[0], f[1])]) {
      carve([f[0], f[1]], [31, 23]);
      carve([31, 23], S.PB);
      s = reach(S.PB);
    }
  S.resTiles = [];
  for (let i = 0; i < N; i++) if (res[i]) S.resTiles.push(i);
}
export function reach(from) {
  const seen = new Uint8Array(N),
    q = [I(from[0], from[1])];
  seen[q[0]] = 1;
  while (q.length) {
    const c = q.pop(),
      x = c % MW,
      y = (c / MW) | 0;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ]) {
      const nx = x + dx,
        ny = y + dy;
      if (!inb(nx, ny)) continue;
      const n = I(nx, ny);
      if (!seen[n] && (ter[n] < 2 || ter[n] === 4)) {
        seen[n] = 1;
        q.push(n);
      }
    }
  }
  return seen;
}
export function carve(a, b) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
  for (let s = 0; s <= d; s += 0.5) {
    const x = Math.round(a[0] + ((b[0] - a[0]) * s) / d),
      y = Math.round(a[1] + ((b[1] - a[1]) * s) / d);
    for (let oy = -1; oy <= 1; oy++)
      for (let ox = -1; ox <= 1; ox++)
        if (inb(x + ox, y + oy) && ter[I(x + ox, y + oy)] === 3) ter[I(x + ox, y + oy)] = 0;
  }
}
/** Yolların çəkilən əyrisi (renderTerrain ilə eyni forma) üzrə nöqtələr, xana ilə. */
function roadPoints() {
  const out = [],
    curve = (n, f) => {
      for (let k = 0; k <= n; k++) out.push(f(k / n));
    },
    mix = (a, b, t) => a + (b - a) * t,
    line = (a, b) =>
      curve(Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2) || 1, t => [
        mix(a[0], b[0], t),
        mix(a[1], b[1], t)
      ]);
  if (!S.ROADS.length && !(S.PAL && S.PAL.city)) {
    // Yolu olmayan xəritədə renderTerrain bazaların arasında bir yol çəkir.
    const a = [S.PB[0] + 1.5, S.PB[1] + 1.5],
      b = [S.EB[0] + 1.5, S.EB[1] + 1.5];
    curve(160, t => {
      const u = 1 - t;
      return [0, 1].map(
        j => u * u * u * a[j] + 3 * u * u * t * [36, 42][j] + 3 * u * t * t * [28, 18][j] + t * t * t * b[j]
      );
    });
  }
  for (const rd of S.ROADS) {
    let at = rd[0];
    for (let k = 1; k < rd.length - 1; k++) {
      const c = rd[k],
        m = [(c[0] + rd[k + 1][0]) / 2, (c[1] + rd[k + 1][1]) / 2],
        a = at;
      curve(60, t => [0, 1].map(j => (1 - t) * (1 - t) * a[j] + 2 * (1 - t) * t * c[j] + t * t * m[j]));
      at = m;
    }
    line(at, rd[rd.length - 1]);
  }
  return out;
}
const MINROCK = 7; // bundan kiçik qaya/ağac topası xəritədə qalmır
/**
 * Qaya və ağacların planı. Küylə səpələnmiş xanalar hərəkətə mane olurdu: bir xanalıq keçidlər, hər tərəfdən bağlı
 * ciblər, yolun üstündə qayalar. Burada: yollar, neft yataqları, nöqtələr və bazaların ətrafı açılır, tək-tük
 * qayalar silinir, 3 xanadan dar aralıqlar bütöv massivə çevrilir, vacib yerlər ən azı 3 xanalıq keçidlə bağlanır.
 * Nəticədə hər boş xanaya ordu ilə çatmaq olur. pocketsOnly: əllə qurulmuş plan — yalnız bağlı ciblər doldurulur.
 * Təsadüfilik yoxdur (determinizm).
 */
export function tidyRocks(pocketsOnly) {
  const rock = i => ter[i] === 3,
    keep = new Uint8Array(N),
    kind0 = new Uint8Array(N),
    free = i => {
      if (!rock(i)) return;
      ter[i] = 0;
      deco[i] = 0;
    },
    near = (i, r, f) => {
      const x0 = i % MW,
        y0 = (i / MW) | 0;
      for (let y = y0 - r; y <= y0 + r; y++)
        for (let x = x0 - r; x <= x0 + r; x++) if (inb(x, y) && f(I(x, y))) return true;
      return false;
    },
    zone = (cx, cy, r) => {
      for (let y = Math.floor(cy - r); y <= cy + r; y++)
        for (let x = Math.floor(cx - r); x <= cx + r; x++)
          if (inb(x, y) && Math.hypot(x + 0.5 - cx, y + 0.5 - cy) <= r) {
            keep[I(x, y)] = 1;
            free(I(x, y));
          }
    },
    // Boş xana ən yaxın massivin növünü alır (meşədə ağac, şəhərdə ev, dağda qaya).
    fill = i => {
      const n = [0, 0, 0, 0, 0, 0],
        count = j => {
          if (kind0[j]) n[kind0[j] - 1]++;
        };
      for (let r = 1; r < 5 && !Math.max(...n); r++) near(i, r, count);
      ter[i] = 3;
      deco[i] = n.indexOf(Math.max(...n));
    };
  // İlkin növlər (1 + deco): doldurma öz doldurduğuna baxıb zolaq salmasın.
  for (let i = 0; i < N; i++) kind0[i] = rock(i) ? 1 + deco[i] : 0;
  if (!pocketsOnly) {
    for (const [x, y] of roadPoints()) zone(x, y, 2.4);
    for (const f of S.FIELDS) zone(f[0] + 0.5, f[1] + 0.5, f[2] + 2.2);
    for (const p of S.PTS) if (!p.sea) zone(p.tx + 0.5, p.ty + 0.5, 3.6);
    for (const b of [S.PB, S.EB]) zone(b[0] + 3.5, b[1] + 3.5, 7.5);
    for (let i = 0; i < N; i++) if (deco[i] === 9) keep[i] = 1; // şəhərin küçələri
    dropSmall(rock, free);
    for (let k = 0; k < 8 && widen(); k++);
    dropSmall(rock, free);
    link();
    widen();
  }
  const R = reach(S.PB);
  for (let i = 0; i < N; i++) if (!R[i] && ter[i] < 2 && !res[i] && near(i, 1, rock)) sealed(i, R);

  /** 3 × 3 boş yerə sığmayan xanalar: sahildə və qorunan yerdə qonşu qayalar silinir, qalan yerdə aralıq dolur. */
  function widen() {
    const wide = new Uint8Array(N),
      ok = (x, y) => inb(x, y) && !rock(I(x, y));
    for (let y = 0; y < MH - 2; y++)
      for (let x = 0; x < MW - 2; x++) {
        let a = true;
        for (let k = 0; k < 9 && a; k++) a = ok(x + (k % 3), y + ((k / 3) | 0));
        if (a) for (let k = 0; k < 9; k++) wide[I(x + (k % 3), y + ((k / 3) | 0))] = 1;
      }
    const add = [],
      del = [];
    for (let i = 0; i < N; i++) {
      if (wide[i] || rock(i) || ter[i] === 2) continue;
      if (keep[i] || ter[i] === 4 || near(i, 2, j => ter[j] === 2)) del.push(i);
      else add.push(i);
    }
    for (const i of del)
      near(i, 2, j => {
        free(j);
        return false;
      });
    for (const i of add) if (near(i, 2, rock)) fill(i);
    return add.length + del.length > 0;
  }
  /** Bazadan enli (3 xana) yolla çatmayan yataq, nöqtə və ya düşmən bazası üçün ən yaxın enli yerə keçid açılır. */
  function link() {
    const goals = [[S.EB[0] + 3, S.EB[1] + 3]]
      .concat(S.FIELDS.filter(f => !isW(I(f[0], f[1]))).map(f => [f[0], f[1]]))
      .concat(S.PTS.filter(p => !p.sea).map(p => [p.tx, p.ty]));
    for (const [gx, gy] of goals) {
      const seen = new Uint8Array(N),
        q = [I(S.PB[0] + 3, S.PB[1] + 3)],
        open = i => ter[i] !== 2 && !near(i, 1, rock);
      seen[q[0]] = 1;
      let best = q[0],
        bd = 1e9;
      while (q.length) {
        const c = q.pop(),
          x = c % MW,
          y = (c / MW) | 0,
          d = Math.hypot(x - gx, y - gy);
        if (d < bd) {
          bd = d;
          best = c;
        }
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1]
        ]) {
          const n = I(x + dx, y + dy);
          if (inb(x + dx, y + dy) && !seen[n] && open(n)) {
            seen[n] = 1;
            q.push(n);
          }
        }
      }
      if (bd < 3) continue;
      const bx = best % MW,
        by = (best / MW) | 0;
      for (let s = 0; s <= bd; s += 0.5)
        zone(bx + 0.5 + ((gx - bx) * s) / bd, by + 0.5 + ((gy - by) * s) / bd, 2.4);
    }
  }
  /** Bağlı cib qaya ilə dolur; böyük ada (40 xanadan çox) olduğu kimi qalır: ora hoverkraft çıxa bilər. */
  function sealed(i0, R) {
    const q = [i0],
      cells = new Set(q);
    let water = false;
    while (q.length) {
      const c = q.pop(),
        x = c % MW,
        y = (c / MW) | 0;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1]
      ]) {
        const n = I(x + dx, y + dy);
        if (!inb(x + dx, y + dy) || cells.has(n)) continue;
        if (ter[n] === 2) water = true;
        else if (!rock(n)) {
          cells.add(n);
          q.push(n);
        }
      }
    }
    for (const c of cells) {
      R[c] = 1;
      if (!(water && cells.size > 40) && !res[c]) fill(c);
    }
  }
}
/** Kiçik topaları (8 qonşuluqla) silir. */
function dropSmall(rock, free) {
  const seen = new Uint8Array(N);
  for (let i = 0; i < N; i++) {
    if (seen[i] || !rock(i)) continue;
    const q = [i];
    seen[i] = 1;
    for (let k = 0; k < q.length; k++) {
      const x = q[k] % MW,
        y = (q[k] / MW) | 0;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const n = I(x + dx, y + dy);
          if (inb(x + dx, y + dy) && !seen[n] && rock(n)) {
            seen[n] = 1;
            q.push(n);
          }
        }
    }
    if (q.length < MINROCK) for (const c of q) free(c);
  }
}
export function renderTerrain(seed) {
  S.terrC = document.createElement('canvas');
  S.terrC.width = WW;
  S.terrC.height = WH;
  const g = S.terrC.getContext('2d'),
    r = rng(seed + 11),
    n = vnoise(seed + 33),
    p = S.PAL || PALS.sand;
  for (let y = 0; y < MH; y++)
    for (let x = 0; x < MW; x++) {
      const v = n(x / 2.5, y / 2.5);
      g.fillStyle = `hsl(${p.h + v * 12},${p.s + v * 12}%,${p.l + v * 9}%)`;
      g.fillRect(x * T, y * T, T, T);
    }
  for (let i = 0; i < 520; i++) {
    const x = r() * WW,
      y = r() * WH,
      rad = 24 + r() * 70,
      gr = g.createRadialGradient(x, y, 0, x, y, rad),
      c = r() < 0.5 ? p.dust[0] : p.dust[1];
    gr.addColorStop(0, c + '.2)');
    gr.addColorStop(1, c + '0)');
    g.fillStyle = gr;
    g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = r() < 0.5 ? p.speck[0] : p.speck[1];
    g.fillRect(r() * WW, r() * WH, 1 + r() * 2, 1 + r() * 2);
  }
  // Qum teksturası (Poly Haven, CC0): neytral detal xəritəsi overlay rejimində — rəng palitradan qalır.
  overlayTexture(g, textures[p.tex || 'sand'], 0.5, p.texA || 0.5, () => g.fillRect(0, 0, WW, WH));
  // Hazır xəritənin neft ləkələri (Codex: ContaminatedGround): tünd, parıltılı ləkə; r() işlənmir.
  for (const [sx, sy, sr] of S.STAINS) {
    const x = sx * T,
      y = sy * T,
      R = sr * T,
      gr = g.createRadialGradient(x, y, 0, x, y, R);
    gr.addColorStop(0, 'rgba(14,12,10,.78)');
    gr.addColorStop(0.55, 'rgba(24,20,16,.55)');
    gr.addColorStop(1, 'rgba(30,24,18,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.ellipse(x, y, R, R * 0.8, (sx * 7 + sy) % 3, 0, 7);
    g.fill();
  }
  if (p.city)
    for (let i = 0; i < N; i++)
      if (deco[i] === 9 && ter[i] === 0) {
        const x = (i % MW) * T,
          y = ((i / MW) | 0) * T;
        g.fillStyle = '#4b4b4e';
        g.fillRect(x, y, T, T);
        g.fillStyle = 'rgba(255,255,255,.05)';
        g.fillRect(x + r() * 28, y + r() * 28, 4, 3);
      }
  if (p.city) {
    g.strokeStyle = 'rgba(235,225,190,.35)';
    g.lineWidth = 2;
    g.setLineDash([12, 12]);
    for (let k = 1; k < MW; k += 10) {
      g.beginPath();
      g.moveTo(k * T + T, 0);
      g.lineTo(k * T + T, WH);
      g.stroke();
    }
    for (let k = 1; k < MH; k += 10) {
      g.beginPath();
      g.moveTo(0, k * T + T);
      g.lineTo(WW, k * T + T);
      g.stroke();
    }
    g.setLineDash([]);
  }
  if (p.h > 60 && p.h < 100 && !p.city)
    for (let k = 0, tries = 0; k < 9 && tries < 200; tries++) {
      const tx = 2 + ((r() * (MW - 8)) | 0),
        ty = 2 + ((r() * (MH - 7)) | 0);
      let ok = true;
      for (let y = ty; y < ty + 4 && ok; y++)
        for (let x = tx; x < tx + 5; x++)
          if (
            ter[I(x, y)] !== 0 ||
            res[I(x, y)] ||
            Math.hypot(x - S.PB[0] - 2, y - S.PB[1] - 2) < 8 ||
            Math.hypot(x - S.EB[0] - 2, y - S.EB[1] - 2) < 8
          ) {
            ok = false;
            break;
          }
      if (!ok) continue;
      k++;
      g.save();
      g.translate(tx * T + 80, ty * T + 64);
      g.rotate((r() - 0.5) * 0.5);
      g.fillStyle = r() < 0.5 ? 'rgba(150,130,60,.35)' : 'rgba(90,110,40,.35)';
      g.fillRect(-76, -58, 152, 116);
      g.strokeStyle = 'rgba(60,50,20,.25)';
      g.lineWidth = 2;
      for (let yy = -54; yy < 58; yy += 8) {
        g.beginPath();
        g.moveTo(-76, yy);
        g.lineTo(76, yy);
        g.stroke();
      }
      g.strokeStyle = 'rgba(90,70,40,.6)';
      g.lineWidth = 2;
      g.strokeRect(-78, -60, 156, 120);
      g.restore();
    }
  if (S.ROADS.length) {
    const RW = S.ROADW || 22;
    for (const pass of [
      [RW + 4, 'rgba(0,0,0,.12)'],
      [RW, p.road]
    ]) {
      g.strokeStyle = pass[1];
      g.lineWidth = pass[0];
      g.lineCap = 'round';
      g.lineJoin = 'round';
      for (const rd of S.ROADS) {
        g.beginPath();
        g.moveTo(rd[0][0] * T, rd[0][1] * T);
        for (let k = 1; k < rd.length - 1; k++) {
          const mx = (rd[k][0] + rd[k + 1][0]) / 2,
            my = (rd[k][1] + rd[k + 1][1]) / 2;
          g.quadraticCurveTo(rd[k][0] * T, rd[k][1] * T, mx * T, my * T);
        }
        const L = rd[rd.length - 1];
        g.lineTo(L[0] * T, L[1] * T);
        g.stroke();
      }
    }
    overlayTexture(g, textures.concrete, 0.5, 0.7, () => {
      g.lineWidth = RW;
      for (const rd of S.ROADS) roadPath(g, rd);
    });
    g.strokeStyle = p.lane || 'rgba(110,86,52,.3)';
    g.lineWidth = 2;
    g.setLineDash([10, 14]);
    for (const rd of S.ROADS) {
      g.beginPath();
      g.moveTo(rd[0][0] * T, rd[0][1] * T);
      for (let k = 1; k < rd.length - 1; k++) {
        const mx = (rd[k][0] + rd[k + 1][0]) / 2,
          my = (rd[k][1] + rd[k + 1][1]) / 2;
        g.quadraticCurveTo(rd[k][0] * T, rd[k][1] * T, mx * T, my * T);
      }
      const L = rd[rd.length - 1];
      g.lineTo(L[0] * T, L[1] * T);
      g.stroke();
    }
    g.setLineDash([]);
  } else if (!p.city) {
    g.strokeStyle = 'rgba(212,188,138,.55)';
    g.lineWidth = 24;
    g.lineCap = 'round';
    g.beginPath();
    g.moveTo((S.PB[0] + 1.5) * T, (S.PB[1] + 1.5) * T);
    g.bezierCurveTo(36 * T, 42 * T, 28 * T, 18 * T, (S.EB[0] + 1.5) * T, (S.EB[1] + 1.5) * T);
    g.stroke();
    g.strokeStyle = 'rgba(110,86,52,.3)';
    g.lineWidth = 2;
    g.setLineDash([10, 14]);
    g.stroke();
    g.setLineDash([]);
  }
  for (let k = 0; k < 14; k++) {
    const x = r() * WW,
      y = r() * WH,
      i = I((x / T) | 0, (y / T) | 0);
    if (ter[i] !== 0 || res[i]) continue;
    const rad = 10 + r() * 16,
      gr = g.createRadialGradient(x, y, 0, x, y, rad);
    gr.addColorStop(0, 'rgba(30,22,14,.5)');
    gr.addColorStop(0.7, 'rgba(50,38,24,.25)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.arc(x, y, rad, 0, 7);
    g.fill();
  }
  for (let k = 0, tries = 0; k < 5 && tries < 200; tries++) {
    const tx = 1 + ((r() * (MW - 2)) | 0),
      ty = 1 + ((r() * (MH - 2)) | 0),
      i = I(tx, ty);
    if (
      ter[i] !== 0 ||
      res[i] ||
      deco[i] === 9 ||
      Math.hypot(tx - S.PB[0], ty - S.PB[1]) < 8 ||
      Math.hypot(tx - S.EB[0], ty - S.EB[1]) < 8
    )
      continue;
    k++;
    g.save();
    g.translate(tx * T + 16, ty * T + 16);
    g.rotate(r() * 6.28);
    g.fillStyle = 'rgba(0,0,0,.3)';
    g.fillRect(-11, -7, 24, 16);
    g.fillStyle = '#3b3631';
    g.fillRect(-12, -8, 24, 16);
    g.fillStyle = '#2a2622';
    g.fillRect(-12, -9, 24, 3);
    g.fillRect(-12, 6, 24, 3);
    g.fillStyle = '#4a433b';
    g.beginPath();
    g.arc(0, 0, 6, 0, 7);
    g.fill();
    g.strokeStyle = '#2a2622';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(15, -3);
    g.stroke();
    g.restore();
  }
  // sea depth
  const depth = new Int16Array(N).fill(-1),
    q = [];
  for (let i = 0; i < N; i++)
    if (!isW(i)) {
      depth[i] = 0;
      q.push(i);
    }
  for (let qi = 0; qi < q.length; qi++) {
    const c = q[qi],
      x = c % MW,
      y = (c / MW) | 0;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ]) {
      const nx = x + dx,
        ny = y + dy;
      if (!inb(nx, ny)) continue;
      const k = I(nx, ny);
      if (depth[k] < 0) {
        depth[k] = depth[c] + 1;
        q.push(k);
      }
    }
  }
  // Dəniz (Codex üslubu): dairələrdən yalnız sahil xəttinin forması qalır, rəng isə dərinliyə görə hamar
  // qradiyentdir (xana başına 1 piksel, bilinear böyüdülür). Çimərlik və yaş qum yumşaq keçidlə.
  const circ = (c, i, rad, col) => {
    c.fillStyle = col;
    c.beginPath();
    c.arc((i % MW) * T + 16, ((i / MW) | 0) * T + 16, rad, 0, 7);
    c.fill();
  };
  const layer = () => {
      const c = document.createElement('canvas');
      c.width = WW;
      c.height = WH;
      return c;
    },
    beach = layer(),
    bg = beach.getContext('2d');
  for (let i = 0; i < N; i++) if (ter[i] === 1 || isW(i)) circ(bg, i, T * 1.0, '#b9ab86');
  for (let i = 0; i < N; i++) if (ter[i] === 1) circ(bg, i, T * 0.62, '#c6b994');
  for (let i = 0; i < N; i++) if (isW(i)) circ(bg, i, T * 0.9, '#8f8467');
  g.save();
  g.filter = 'blur(5px)';
  g.drawImage(beach, 0, 0);
  g.restore();
  overlayTexture(g, textures.sand, 0.5, 0.7, () => {
    g.beginPath();
    for (let i = 0; i < N; i++)
      if (ter[i] === 1 || isW(i)) {
        g.moveTo((i % MW) * T + 16 + T, ((i / MW) | 0) * T + 16);
        g.arc((i % MW) * T + 16, ((i / MW) | 0) * T + 16, T, 0, 7);
      }
    g.fill();
  });
  const SEA = [
      [0, 92, 132, 128],
      [2, 60, 106, 110],
      [5, 40, 86, 95],
      [10, 28, 68, 78]
    ],
    seaCol = d => {
      let k = 0;
      while (k < SEA.length - 2 && d > SEA[k + 1][0]) k++;
      const a = SEA[k],
        b = SEA[k + 1],
        f = Math.min(1, Math.max(0, (d - a[0]) / (b[0] - a[0])));
      return [1, 2, 3].map(j => a[j] + (b[j] - a[j]) * f);
    },
    dc = document.createElement('canvas');
  dc.width = MW;
  dc.height = MH;
  const dgx = dc.getContext('2d'),
    img = dgx.createImageData(MW, MH);
  for (let i = 0; i < N; i++) {
    const c = seaCol(isW(i) ? depth[i] - 1 + (n((i % MW) / 3, ((i / MW) | 0) / 3) - 0.5) * 1.2 : 0);
    img.data.set([c[0], c[1], c[2], 255], i * 4);
  }
  dgx.putImageData(img, 0, 0);
  const sea = layer(),
    sg = sea.getContext('2d');
  for (let i = 0; i < N; i++) if (isW(i)) circ(sg, i, T * 0.82, '#000');
  sg.globalCompositeOperation = 'source-in';
  sg.imageSmoothingEnabled = true;
  sg.drawImage(dc, 0, 0, WW, WH);
  g.save();
  g.filter = 'blur(1.2px)';
  g.drawImage(sea, 0, 0);
  g.restore();
  // Sahil xanaları (köpük üçün, draw.js-də animasiya): suyun quruya baxan istiqaməti.
  S.coast = [];
  for (let i = 0; i < N; i++)
    if (isW(i) && depth[i] === 1) {
      const x = i % MW,
        y = (i / MW) | 0;
      let nx = 0,
        ny = 0;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++)
          if ((dx || dy) && inb(x + dx, y + dy) && !isW(I(x + dx, y + dy))) {
            nx += dx;
            ny += dy;
          }
      const l = Math.hypot(nx, ny) || 1;
      S.coast.push([x * T + 16, y * T + 16, nx / l, ny / l, ((i * 2654435761) % 628) / 100]);
    }
  // bridges
  for (let i = 0; i < N; i++)
    if (ter[i] === 4) {
      const x = (i % MW) * T,
        y = ((i / MW) | 0) * T,
        w = (dx, dy) => {
          const xx = (i % MW) + dx,
            yy = ((i / MW) | 0) + dy;
          return inb(xx, yy) && ter[I(xx, yy)] !== 4;
        };
      g.fillStyle = 'rgba(0,0,0,.3)';
      g.fillRect(x + 3, y + 5, T, T);
      g.fillStyle = '#7d5e3c';
      g.fillRect(x, y, T, T);
      g.strokeStyle = 'rgba(60,40,20,.55)';
      g.lineWidth = 1.2;
      for (let k = 4; k < T; k += 6) {
        g.beginPath();
        if (w(1, 0) || w(-1, 0)) {
          g.moveTo(x, y + k);
          g.lineTo(x + T, y + k);
        } else {
          g.moveTo(x + k, y);
          g.lineTo(x + k, y + T);
        }
        g.stroke();
      }
      g.fillStyle = '#4e3a26';
      if (w(0, -1) && ter[i - MW] === 2) g.fillRect(x, y, T, 4);
      if (w(0, 1) && ter[i + MW] === 2) g.fillRect(x, y + T - 4, T, 4);
      if (w(-1, 0) && ter[i - 1] === 2) g.fillRect(x, y, 4, T);
      if (w(1, 0) && ter[i + 1] === 2) g.fillRect(x + T - 4, y, 4, T);
    }
  // Sprite-lar hazırdırsa, qaya/ağac/ev/kol/nasos şaquli sprite kimi çəkilir (S.props, draw.js-də dərinliklə);
  // yastı çəkmə atılan kanvasa gedir ki, r() ardıcıllığı (və xəritənin qalan görünüşü) dəyişməsin.
  const flat = !hasSprites(PROP_MODELS),
    go = flat ? g : document.createElement('canvas').getContext('2d');
  S.propSprites = !flat;
  S.props = [];
  // rocks
  const rk = i => T * (0.62 + ((((i * 2654435761) >>> 0) % 1000) / 1000) * 0.38),
    ro = i => (((i * 40503) >>> 0) % 9) - 4;
  for (let i = 0; i < N; i++)
    if (ter[i] === 3 && !deco[i]) {
      const x = (i % MW) * T + 16 + ro(i),
        y = ((i / MW) | 0) * T + 16 + ro(i * 7);
      go.fillStyle = 'rgba(40,28,15,.35)';
      go.beginPath();
      go.arc(x + 7, y + 9, rk(i), 0, 7);
      go.fill();
    }
  for (let i = 0; i < N; i++)
    if (ter[i] === 3 && !deco[i]) {
      const x = (i % MW) * T + 16 + ro(i),
        y = ((i / MW) | 0) * T + 16 + ro(i * 7);
      go.fillStyle = '#7f7262';
      go.beginPath();
      go.arc(x, y, rk(i), 0, 7);
      go.fill();
    }
  for (let i = 0; i < N; i++)
    if (ter[i] === 3 && !deco[i]) {
      const x = (i % MW) * T + 16 + ro(i),
        y = ((i / MW) | 0) * T + 16 + ro(i * 7);
      go.fillStyle = '#9c8f7c';
      go.beginPath();
      go.arc(x - 4, y - 5, rk(i) * 0.68, 0, 7);
      go.fill();
    }
  for (let i = 0; i < N; i++)
    if (ter[i] === 3 && !deco[i]) {
      const x = (i % MW) * T + 16,
        y = ((i / MW) | 0) * T + 16;
      go.fillStyle = '#aaa092';
      go.beginPath();
      go.arc(x - 7 + r() * 4, y - 9 + r() * 3, 5 + r() * 4, 0, 7);
      go.fill();
      go.fillStyle = 'rgba(50,40,30,.4)';
      for (let k = 0; k < 4; k++) go.fillRect(x - 10 + r() * 20, y - 8 + r() * 18, 2, 2);
    }

  // trees
  for (let i = 0; i < N; i++)
    if (ter[i] === 3 && deco[i] === 1) {
      const x = (i % MW) * T + 16 + ((i * 37) % 7) - 3,
        y = ((i / MW) | 0) * T + 16 + ((i * 53) % 7) - 3;
      go.fillStyle = 'rgba(10,20,5,.35)';
      go.beginPath();
      go.ellipse(x + 6, y + 8, 15, 10, 0, 0, 7);
      go.fill();
    }
  for (let i = 0; i < N; i++)
    if (ter[i] === 3 && deco[i] === 1) {
      const x = (i % MW) * T + 16 + ((i * 37) % 7) - 3,
        y = ((i / MW) | 0) * T + 16 + ((i * 53) % 7) - 3;
      if (p.snow) {
        for (let k = 0; k < 2; k++) {
          const ox = k ? 9 : -5,
            oy = k ? 6 : -3,
            s = k ? 11 : 14;
          go.fillStyle = '#1d3a26';
          go.beginPath();
          go.moveTo(x + ox, y + oy - s);
          go.lineTo(x + ox + s * 0.75, y + oy + s * 0.6);
          go.lineTo(x + ox - s * 0.75, y + oy + s * 0.6);
          go.fill();
          go.fillStyle = '#2c5236';
          go.beginPath();
          go.moveTo(x + ox, y + oy - s);
          go.lineTo(x + ox + s * 0.2, y + oy + s * 0.6);
          go.lineTo(x + ox - s * 0.75, y + oy + s * 0.6);
          go.fill();
        }
      } else {
        for (let k = 0; k < 3; k++) {
          const ox = [-6, 6, 0][k],
            oy = [2, 4, -6][k],
            s = [10, 9, 11][k];
          go.fillStyle = `hsl(${p.bush[0] + k * 6},${p.bush[1] + 8}%,${20 + k * 3}%)`;
          go.beginPath();
          go.arc(x + ox, y + oy, s, 0, 7);
          go.fill();
        }
        go.fillStyle = 'rgba(255,255,200,.12)';
        go.beginPath();
        go.arc(x - 3, y - 8, 6, 0, 7);
        go.fill();
      }
    }
  // houses
  for (let i = 0; i < N; i++)
    if (ter[i] === 3 && deco[i] === 2) {
      const x = (i % MW) * T,
        y = ((i / MW) | 0) * T;
      go.fillStyle = 'rgba(0,0,0,.35)';
      go.fillRect(x + 5, y + 6, T, T);
    }
  for (let i = 0; i < N; i++)
    if (ter[i] === 3 && deco[i] === 2) {
      const x = (i % MW) * T,
        y = ((i / MW) | 0) * T,
        gid = ((i % MW) >> 1) * 977 + (((i / MW) | 0) >> 1) * 131,
        h = ((gid * 2654435761) >>> 0) % 100,
        hd = j =>
          ter[j] === 3 && deco[j] === 2 && ((j % MW) >> 1) * 977 + (((j / MW) | 0) >> 1) * 131 === gid,
        l = hd(i - 1) ? 0 : 2,
        r2 = hd(i + 1) ? 0 : 2,
        u = hd(i - MW) ? 0 : 2,
        d = hd(i + MW) ? 0 : 2;
      go.fillStyle = h < 50 ? '#8d7f70' : '#9c8a72';
      go.fillRect(x + l, y + u, T - l - r2, T - u - d);
      const L = l + 1,
        U2 = u + 1,
        Rr = r2 + 1,
        D2 = d + 1;
      if (h < 30) {
        go.fillStyle = '#3a332d';
        go.fillRect(x + L, y + U2, T - L - Rr, T - U2 - D2);
        go.fillStyle = '#6d5f52';
        for (let k = 0; k < 5; k++)
          go.fillRect(x + 4 + ((i + k * 7) % 20), y + 4 + ((i * 3 + k * 11) % 20), 5, 4);
      } else {
        go.fillStyle = h < 65 ? '#8e4a34' : h < 85 ? '#5f6a72' : '#7a6450';
        go.fillRect(x + L, y + U2, T - L - Rr, T - U2 - D2);
        go.fillStyle = 'rgba(255,255,255,.1)';
        if (((i / MW) | 0) % 2 === 0) go.fillRect(x + L, y + U2, T - L - Rr, T - U2 - D2);
        if (h % 4 === 0 && i % 3 === 0) {
          go.fillStyle = '#262220';
          go.beginPath();
          go.arc(x + 12 + (i % 9), y + 12 + (i % 8), 6, 0, 7);
          go.fill();
        }
      }
    }
  // bushes
  for (let k = 0; k < 160; k++) {
    const x = r() * WW,
      y = r() * WH,
      i = I((x / T) | 0, (y / T) | 0);
    if (ter[i] !== 0 || res[i]) continue;
    if (!flat && !S.CPROPS) S.props.push({ k: 'bush', v: k % 3, x, y }); // hazır xəritələrdə kol yoxdur
    go.fillStyle = 'rgba(40,30,15,.3)';
    go.beginPath();
    go.arc(x + 2, y + 3, 5, 0, 7);
    go.fill();
    for (let j = 0; j < 4; j++) {
      go.fillStyle = `hsl(${70 + r() * 30},${30 + r() * 20}%,${28 + r() * 12}%)`;
      go.beginPath();
      go.arc(x + (r() - 0.5) * 7, y + (r() - 0.5) * 6, 2.5 + r() * 2.5, 0, 7);
      go.fill();
    }
  }
  // abandoned pump jacks
  for (let k = 0, tries = 0; k < 22 && tries < 500; tries++) {
    const tx = 1 + ((r() * (MW - 2)) | 0),
      ty = 1 + ((r() * (MH - 2)) | 0),
      i = I(tx, ty);
    if (ter[i] !== 0 || res[i]) continue;
    if (Math.hypot(tx - S.PB[0], ty - S.PB[1]) < 7 || Math.hypot(tx - S.EB[0], ty - S.EB[1]) < 7) continue;
    const x = tx * T + 16,
      y = ty * T + 16,
      a = r() * 0.6 - 0.3;
    k++;
    if (!flat) S.props.push({ k: 'pumpjack', v: 0, x, y, a: ((tx * 7 + ty * 3) % 4) * (Math.PI / 2) });
    go.save();
    go.translate(x, y);
    go.fillStyle = 'rgba(0,0,0,.25)';
    go.fillRect(-12, 4, 26, 5);
    go.fillStyle = '#4a4743';
    go.fillRect(-12, 2, 24, 4);
    go.strokeStyle = '#3a3734';
    go.lineWidth = 2.4;
    go.beginPath();
    go.moveTo(-6, 3);
    go.lineTo(0, -10);
    go.lineTo(6, 3);
    go.stroke();
    go.rotate(a);
    go.lineWidth = 3;
    go.beginPath();
    go.moveTo(-13, -10);
    go.lineTo(12, -10);
    go.stroke();
    go.fillStyle = '#5b3a2a';
    go.beginPath();
    go.arc(13, -8, 4, -1.6, 1.6);
    go.fill();
    go.restore();
  }
  if (!flat)
    for (let i = 0; i < N; i++) {
      if (ter[i] !== 3) continue;
      const x = (i % MW) * T + 16,
        y = ((i / MW) | 0) * T + 16,
        h = Math.imul(i, 2654435761) >>> 0;
      if (!deco[i]) S.props.push({ k: 'rock', v: h % 6, x: x + ro(i) * 0.5, y: y + ro(i * 7) * 0.5 });
      else if (deco[i] === 1)
        S.props.push({
          k: p.snow ? 'pine' : 'tree',
          v: h % (p.snow ? 4 : 5),
          x: x + ((i * 37) % 7) - 3,
          y: y + ((i * 53) % 7) - 3
        });
      else if (deco[i] === 2) {
        // Bir qrupdakı evlər eyni tipdədir (köhnə çəkmədəki kimi gid-ə görə).
        const gid = ((i % MW) >> 1) * 977 + (((i / MW) | 0) >> 1) * 131,
          hv = Math.imul(gid, 2654435761) >>> 0,
          q = hv % 100,
          v = hv % 13 === 0 ? 4 : q >= 30 && q < 65 ? 3 : q >= 65 && q < 85 ? 2 : (hv >>> 3) % 2;
        S.props.push({ k: 'house', v, x, y });
      } else if (deco[i] === 3) S.props.push({ k: 'house', v: 4, x, y });
      else if (deco[i] === 4) S.props.push({ k: 'container', v: 0, x, y, a: (h >>> 5) % 2 ? QUARTER : 0 });
    }
  if (!flat && hasSprites(CODEX_PROPS)) placeCodexProps();
  // Codex-in hazır xəritəsinin bəzəkləri: öz yerlərində, böyük olduqlarından görünmə payı ölçüyə görə.
  if (!flat && S.CPROPS && hasSprites([...new Set(S.CPROPS.map(q => q[0]))]))
    for (const [k, v, x, y] of S.CPROPS) {
      const sz = spriteSize(k, 'neutral');
      S.props.push({ k, v, x: x * T, y: y * T, m: sz ? Math.max(sz[0], sz[1]) * 0.3 : 64 });
    }
  S.deposits = [];
  if (hasSprites(['deposit', 'deposit_dry']))
    for (const f of S.FIELDS) {
      const tiles = S.resTiles.filter(i => Math.hypot((i % MW) - f[0], ((i / MW) | 0) - f[1]) < f[2] + 0.5);
      if (tiles.length)
        S.deposits.push({
          k: 'deposit',
          v: 0,
          tx: f[0],
          ty: f[1],
          x: f[0] * T + 16,
          y: f[1] * T + 16,
          tiles
        });
    }
  S.miniT = document.createElement('canvas');
  S.miniT.width = 192;
  S.miniT.height = 144;
  S.miniT.getContext('2d').drawImage(S.terrC, 0, 0, 192, 144);
  if (!flat) {
    // Mini xəritədə bəzəklər rəngli nöqtələrdir (yer kanvasında artıq yoxdurlar).
    const mg = S.miniT.getContext('2d'),
      k = 192 / WW,
      MC = {
        rock: '#8a8070',
        tree: '#3f5a26',
        pine: '#24402c',
        house: '#b3a68c',
        container: '#95614a',
        crane: '#dab368'
      };
    for (const q of S.props)
      if (MC[q.k]) {
        mg.fillStyle = MC[q.k];
        mg.fillRect(q.x * k - 1.5, q.y * k - 1.5, 3, 3);
      }
  }
}

/** Teksturanı (detal xəritəsi) overlay rejimində çəkir; shape() doldurulacaq formanı çəkir (fill/stroke). */
function overlayTexture(g, tex, scale, alpha, shape) {
  if (!tex) return;
  const pat = g.createPattern(tex, 'repeat');
  pat.setTransform(new DOMMatrix().scale(scale));
  g.save();
  g.globalCompositeOperation = 'overlay';
  g.globalAlpha = alpha;
  g.fillStyle = g.strokeStyle = pat;
  shape();
  g.restore();
}
function roadPath(g, rd) {
  g.beginPath();
  g.moveTo(rd[0][0] * T, rd[0][1] * T);
  for (let k = 1; k < rd.length - 1; k++) {
    const mx = (rd[k][0] + rd[k + 1][0]) / 2,
      my = (rd[k][1] + rd[k + 1][1]) / 2;
    g.quadraticCurveTo(rd[k][0] * T, rd[k][1] * T, mx * T, my * T);
  }
  const L = rd[rd.length - 1];
  g.lineTo(L[0] * T, L[1] * T);
  g.stroke();
}
