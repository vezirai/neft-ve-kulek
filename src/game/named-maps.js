/* Adlı xəritələr: Abşeron, Kür, Körfəz, Adalar, Qafqaz, Şəhər. */

import { DEF_FIELDS } from './data/rules.js';
import { PALS } from './data/palettes.js';
import { hypot, sin } from './dmath.js';
import { S } from './state.js';
import { I, MH, MW, N, T, inb, res, res0, ter, vnoise } from './core.js';
import { carve, genMap, reach, tidyRocks } from './map.js';
import * as KECID from './data/map-kecid.js';
import * as LIMAN from './data/map-liman.js';
import * as SENAYE from './data/map-senaye.js';

export const deco = new Uint8Array(N);
S.PAL = null;
S.ROADS = [];
S.ROADW = 0; // yolun eni (dünya pikseli); 0 → standart
S.CPROPS = null; // hazır xəritənin Codex bəzəkləri: [model, variant, x, y] (xana)
S.LAMPS = []; // gecə işıq ləkələri (xana)
S.STAINS = []; // neft ləkələri: [x, y, radius] (xana), relyefə çəkilir
S.FLARES = []; // məşəl qüllələri (xana): başında alov
S.PTS = [];
S.MAPID = null;
S.MAPNAV = true;
export const MAPS = [
  {
    id: 'abseron',
    n: 'Abşeron sahili',
    d: 'Şərqdə dəniz, mərkəzdə zəngin neft. 2 dəniz platforması.',
    pal: 'sand',
    gen: genAbs
  },
  {
    id: 'kur',
    n: 'Kür çayı',
    d: 'Çay xəritəni ikiyə bölür. 3 körpü əsas keçiddir, çayda gəmilər üzür.',
    pal: 'grass',
    gen: genKur
  },
  {
    id: 'korfez',
    n: 'Xəzər körfəzi',
    d: 'Bazalar arasında körfəz. Quru yolu uzun, dəniz yolu qısadır.',
    pal: 'sand',
    gen: genKorfez
  },
  {
    id: 'adalar',
    n: 'Adalar',
    d: 'Üç ada, iki körpü. Dənizə kim hakimdirsə, o qalib gəlir.',
    pal: 'isle',
    gen: genAdalar
  },
  {
    id: 'qafqaz',
    n: 'Qafqaz keçidi',
    d: 'Dağlar, meşələr və 3 dar keçid. Dəniz yoxdur.',
    pal: 'mount',
    gen: genQafqaz,
    nonav: true
  },
  {
    id: 'kecid',
    n: 'Abşeron keçidləri',
    d: 'Üç geniş yol və iki diaqonal keçid, 8 neft yatağı. Şimalda Xəzər.',
    pal: 'sand',
    plan: true, // hazır plan: qayaların yeri dəyişmir
    gen: genKecid
  },
  {
    id: 'liman',
    n: 'Gecə Bakı limanı',
    d: 'Konteyner meydanları, anbarlar və kranlar. Üç əsas yol, 8 neft yatağı, şərqdə liman.',
    pal: 'port',
    plan: true, // hazır plan: qayaların yeri dəyişmir
    gen: genLiman
  },
  {
    id: 'senaye',
    n: 'Neft sənaye zonası',
    d: 'İki emal kompleksi, çən parkları və boru keçidləri. Dörd yol, 8 neft yatağı, mərkəzdə nəzarət nöqtəsi.',
    pal: 'sand',
    plan: true, // hazır plan: qayaların yeri dəyişmir
    gen: genSenaye,
    nonav: true
  },
  {
    id: 'seher',
    n: 'Şəhər xarabalıqları',
    d: 'Küçə döyüşləri, dağılmış binalar, cənubda liman.',
    pal: 'city',
    gen: genSeher
  }
];
export const isW = i => ter[i] === 2 || ter[i] === 4;
function setT(x, y, t, d = 0) {
  if (inb(x, y)) {
    ter[I(x, y)] = t;
    deco[I(x, y)] = d;
  }
}
function clearLand(x0, y0, w, h) {
  for (let y = y0; y < y0 + h; y++)
    for (let x = x0; x < x0 + w; x++)
      if (inb(x, y) && !isW(I(x, y))) {
        ter[I(x, y)] = 0;
        deco[I(x, y)] = deco[I(x, y)] === 9 ? 9 : 0;
      }
}
export function nearWater(x, y) {
  let best = null,
    bd = 1e9;
  for (let yy = 0; yy < MH; yy++)
    for (let xx = 0; xx < MW; xx++) {
      if (ter[I(xx, yy)] !== 2) continue;
      let deep = 1;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1]
      ])
        if (!inb(xx + dx, yy + dy) || ter[I(xx + dx, yy + dy)] !== 2) deep = 0;
      const d = (xx - x) * (xx - x) + (yy - y) * (yy - y) + (deep ? 0 : 20);
      if (d < bd) {
        bd = d;
        best = [xx, yy];
      }
    }
  return best;
}
function addPt(n, x, y, sea) {
  if (sea) {
    const w = nearWater(x, y);
    if (!w) return;
    x = w[0];
    y = w[1];
  } else clearLand(x - 1, y - 1, 3, 3);
  S.PTS.push({
    n,
    tx: x,
    ty: y,
    x: x * T + 16,
    y: y * T + 16,
    sea,
    r: sea ? 3 * T : 2.6 * T,
    inc: sea ? 5 : 3,
    own: -1,
    prog: 0,
    c: [0, 0],
    L: String.fromCharCode(65 + S.PTS.length)
  });
}
function finishMap() {
  clearLand(S.PB[0] - 2, S.PB[1] - 2, 12, 11);
  clearLand(S.EB[0] - 2, S.EB[1] - 2, 12, 11);
  for (const f of S.FIELDS)
    for (let y = f[1] - 4; y <= f[1] + 4; y++)
      for (let x = f[0] - 4; x <= f[0] + 4; x++) {
        if (!inb(x, y)) continue;
        const i = I(x, y),
          d = hypot(x - f[0], y - f[1]);
        if (d < f[2] && ter[i] < 2) {
          ter[i] = 0;
          deco[i] = 0;
          res[i] = res0[i] = Math.round(f[3] * 1.7 * (1 - (d / f[2]) * 0.4));
        }
      }
  let s = reach(S.PB);
  if (!s[I(S.EB[0], S.EB[1])]) {
    carve(S.PB, S.EB);
    s = reach(S.PB);
  }
  for (const f of S.FIELDS)
    if (!isW(I(f[0], f[1])) && !s[I(f[0], f[1])]) {
      carve([f[0], f[1]], S.PB);
      s = reach(S.PB);
    }
  for (const p of S.PTS)
    if (!p.sea && !s[I(p.tx, p.ty)]) {
      carve([p.tx, p.ty], S.PB);
      s = reach(S.PB);
    }
  S.resTiles = [];
  for (let i = 0; i < N; i++) if (res[i]) S.resTiles.push(i);
}
function forest(n, th, dens) {
  for (let y = 0; y < MH; y++)
    for (let x = 0; x < MW; x++) {
      const i = I(x, y);
      if (ter[i] === 0 && !deco[i] && n(x / 3, y / 3) > th && ((x * 7 + y * 13) % 10) / 10 < dens) {
        ter[i] = 3;
        deco[i] = 1;
      }
    }
}
function genAbs(seed) {
  S.PB = [48, 36];
  S.EB = [9, 7];
  S.FIELDS = DEF_FIELDS;
  genMap(seed, 0.66);
  const n = vnoise(seed + 9);
  forest(n, 0.72, 0.55);
  S.ROADS = [
    [
      [S.PB[0] + 1.5, S.PB[1] + 1.5],
      [36, 42],
      [28, 18],
      [S.EB[0] + 1.5, S.EB[1] + 1.5]
    ]
  ];
  addPt('Neft buruğu', 30, 6, false);
  addPt('Neft buruğu', 34, 40, false);
  addPt('Dəniz platforması', 62, 12, true);
  addPt('Dəniz platforması', 62, 28, true);
  finishMap();
}
function genKur(seed) {
  S.PB = [50, 36];
  S.EB = [6, 5];
  const n1 = vnoise(seed),
    n2 = vnoise(seed + 5),
    n3 = vnoise(seed + 19),
    ph = seed % 7;
  const cx = y => 31 + 5 * sin(y / 7.5 + ph) + (n2(y / 4, 3) - 0.5) * 3;
  for (let y = 0; y < MH; y++)
    for (let x = 0; x < MW; x++) {
      const d = Math.abs(x - cx(y));
      let t = d < 2.2 ? 2 : d < 3.2 ? 1 : 0;
      if (t === 0 && n1(x / 3.4, y / 3.4) > 0.78) t = 3;
      setT(x, y, t);
    }
  forest(n3, 0.6, 0.75);
  const br = [];
  for (const by of [8, 24, 40]) {
    let xs = [];
    for (let y = by; y < by + 2; y++)
      for (let x = 0; x < MW; x++)
        if (ter[I(x, y)] === 2) {
          ter[I(x, y)] = 4;
          xs.push(x);
        }
    br.push([(Math.min(...xs) + Math.max(...xs)) / 2, by + 1]);
    for (let y = by - 1; y < by + 3; y++)
      for (let x = Math.min(...xs) - 4; x <= Math.max(...xs) + 4; x++)
        if (inb(x, y) && ter[I(x, y)] === 3) {
          ter[I(x, y)] = 0;
          deco[I(x, y)] = 0;
        }
  }
  S.FIELDS = [
    [42, 45, 2.5, 320],
    [20, 3, 2.5, 320],
    [18, 24, 3, 400],
    [45, 24, 3, 400],
    [46, 10, 2.5, 300],
    [14, 40, 2.5, 300]
  ];
  S.ROADS = [
    [[S.EB[0] + 4, S.EB[1] + 4], [14, 10], br[0], [44, 14], [S.PB[0] + 1, S.PB[1] + 1]],
    [[S.EB[0] + 4, S.EB[1] + 4], [18, 22], br[1], [44, 28], [S.PB[0] + 1, S.PB[1] + 1]],
    [[12, 30], br[2], [S.PB[0] + 1, S.PB[1] + 3]]
  ];
  addPt('Neft buruğu', 16, 28, false);
  addPt('Neft buruğu', 47, 20, false);
  addPt('Çay platforması', Math.round(cx(16)), 16, true);
  addPt('Çay platforması', Math.round(cx(32)), 32, true);
  finishMap();
}
function genKorfez(seed) {
  S.PB = [50, 6];
  S.EB = [6, 6];
  const n1 = vnoise(seed),
    n2 = vnoise(seed + 3),
    n3 = vnoise(seed + 21);
  for (let y = 0; y < MH; y++)
    for (let x = 0; x < MW; x++) {
      const w = 13 + (n2(y / 4, 1) - 0.5) * 4 - Math.max(0, y - 17) * 0.95,
        bot = 30 + (n2(x / 4, 5) - 0.5) * 3;
      const d = Math.abs(x - 32) - w;
      let t = d < 0 && y < bot ? 2 : d < 1.2 && y < bot + 1.2 ? 1 : 0;
      if (t === 0 && n1(x / 3.4, y / 3.4) > 0.73) t = 3;
      setT(x, y, t);
    }
  forest(n3, 0.66, 0.6);
  S.FIELDS = [
    [8, 22, 2.6, 320],
    [56, 22, 2.6, 320],
    [20, 40, 2.6, 320],
    [44, 40, 2.6, 320],
    [32, 43, 3, 440],
    [3, 40, 2.3, 300]
  ];
  S.ROADS = [
    [
      [S.PB[0] + 1.5, S.PB[1] + 5],
      [54, 30],
      [32, 39],
      [10, 30],
      [S.EB[0] + 1.5, S.EB[1] + 5]
    ]
  ];
  addPt('Neft buruğu', 32, 37, false);
  addPt('Neft buruğu', 13, 32, false);
  addPt('Neft buruğu', 51, 32, false);
  addPt('Dəniz platforması', 32, 4, true);
  addPt('Dəniz platforması', 26, 17, true);
  addPt('Dəniz platforması', 38, 17, true);
  finishMap();
}
function genAdalar(seed) {
  S.EB = [7, 19];
  S.PB = [49, 19];
  const n1 = vnoise(seed),
    n2 = vnoise(seed + 3),
    n3 = vnoise(seed + 17);
  const IS = [
    [14, 24, 11.5],
    [50, 24, 11.5],
    [32, 24, 5.8]
  ];
  for (let y = 0; y < MH; y++)
    for (let x = 0; x < MW; x++) {
      let m = 9;
      for (const [a, b, r] of IS)
        m = Math.min(m, hypot(x - a, (y - b) * 1.05) / (r * (0.82 + n2(x / 3, y / 3) * 0.36)));
      let t = m < 0.9 ? 0 : m < 1 ? 1 : 2;
      if (t === 0 && n1(x / 3.4, y / 3.4) > 0.74) t = 3;
      setT(x, y, t);
    }
  forest(n3, 0.62, 0.6);
  for (let y = 23; y < 25; y++)
    for (let x = 18; x < 46; x++) if (ter[I(x, y)] === 2 && (x < 30 || x > 34)) ter[I(x, y)] = 4;
  for (let y = 22; y < 26; y++)
    for (let x = 18; x < 46; x++)
      if (ter[I(x, y)] === 3) {
        ter[I(x, y)] = 0;
        deco[I(x, y)] = 0;
      }
  S.FIELDS = [
    [13, 13, 2.4, 320],
    [16, 34, 2.4, 320],
    [51, 13, 2.4, 320],
    [49, 34, 2.4, 320],
    [32, 25, 3, 460]
  ];
  S.ROADS = [
    [
      [S.EB[0] + 1.5, S.EB[1] + 1.5],
      [24, 24],
      [32, 24],
      [40, 24],
      [S.PB[0] + 1.5, S.PB[1] + 1.5]
    ]
  ];
  addPt('Neft buruğu', 32, 21, false);
  addPt('Dəniz platforması', 32, 6, true);
  addPt('Dəniz platforması', 32, 42, true);
  addPt('Dəniz platforması', 3, 44, true);
  addPt('Dəniz platforması', 60, 3, true);
  finishMap();
}
function genQafqaz(seed) {
  S.PB = [50, 36];
  S.EB = [6, 4];
  const n1 = vnoise(seed),
    n2 = vnoise(seed + 3),
    n3 = vnoise(seed + 29);
  for (let y = 0; y < MH; y++)
    for (let x = 0; x < MW; x++) {
      let t = 0;
      const r = Math.abs(n1(x / 4, y / 4) - 0.5);
      if (r < 0.055 || n2(x / 3.2, y / 3.2) > 0.68) t = 3;
      if (hypot(x - 15, (y - 40) * 1.3) < 3.6 + n3(x, y)) t = 2;
      else if (hypot(x - 15, (y - 40) * 1.3) < 4.6) t = 1;
      setT(x, y, t);
    }
  forest(n3, 0.55, 0.8);
  const passes = [
    [
      [S.EB[0] + 4, S.EB[1] + 4],
      [18, 30],
      [S.PB[0] + 2, S.PB[1] + 2]
    ],
    [
      [S.EB[0] + 4, S.EB[1] + 4],
      [32, 22],
      [S.PB[0] + 2, S.PB[1] + 2]
    ],
    [
      [S.EB[0] + 4, S.EB[1] + 4],
      [46, 10],
      [S.PB[0] + 2, S.PB[1] + 2]
    ]
  ];
  for (const p of passes)
    for (let k = 0; k < p.length - 1; k++) {
      carve(p[k], p[k + 1]);
      carve([p[k][0] + 1, p[k][1]], [p[k + 1][0] + 1, p[k + 1][1]]);
    }
  for (let i = 0; i < N; i++) if (ter[i] !== 3 && deco[i] === 1) deco[i] = 0;
  S.FIELDS = [
    [16, 16, 2.5, 320],
    [46, 25, 2.5, 320],
    [30, 8, 2.5, 350],
    [34, 40, 2.5, 350],
    [8, 28, 2.4, 300],
    [57, 14, 2.4, 300]
  ];
  S.ROADS = passes;
  addPt('Neft buruğu', 18, 30, false);
  addPt('Neft buruğu', 32, 22, false);
  addPt('Neft buruğu', 46, 10, false);
  finishMap();
}
function genSeher(seed) {
  S.PB = [50, 29];
  S.EB = [5, 4];
  const n1 = vnoise(seed),
    n2 = vnoise(seed + 3);
  for (let y = 0; y < MH; y++)
    for (let x = 0; x < MW; x++) {
      const sea = 42.5 + (n2(x / 4, 2) - 0.5) * 2;
      let t = y > sea ? 2 : y > sea - 1.3 ? 1 : 0,
        d = 0;
      if (t === 0) {
        const st = x % 10 < 2 || y % 10 < 2;
        if (st) d = 9;
        else {
          const bx = (x / 10) | 0,
            by = (y / 10) | 0,
            kind = (bx * 7 + by * 13 + seed) % 5;
          const v = n1(x / 2.2, y / 2.2);
          if (kind <= 2 && v > 0.32 && x % 10 > 2 && x % 10 < 9 && y % 10 > 2 && y % 10 < 9)
            ((t = 3), (d = 2));
          else if (kind === 3 && v > 0.45) ((t = 3), (d = 1));
        }
      }
      setT(x, y, t, d);
    }
  for (const px of [18, 40])
    for (let y = 40; y < 47; y++)
      if (inb(px, y) && ter[I(px, y)] === 2) {
        ter[I(px, y)] = 4;
        if (ter[I(px + 1, y)] === 2) ter[I(px + 1, y)] = 4;
      }
  S.FIELDS = [
    [13, 25, 2.4, 320],
    [35, 15, 2.6, 350],
    [45, 25, 2.4, 320],
    [25, 35, 2.4, 320],
    [56, 15, 2.4, 300],
    [35, 35, 2.2, 300]
  ];
  S.ROADS = [];
  addPt('Neft buruğu', 21, 21, false);
  addPt('Neft buruğu', 41, 11, false);
  addPt('Neft buruğu', 31, 31, false);
  addPt('Liman platforması', 12, 46, true);
  addPt('Liman platforması', 52, 46, true);
  finishMap();
}
/**
 * Codex-in Blender-də qurduğu döyüş meydanı (models/abseron-battlefield → tools/maps/import_battlefield.py).
 * Xanalar birbaşa GRID-dən gəlir; dənizə bitişik quru çimərlikdir. Deco: 3 xarabalıq, 4 neft çəni.
 */
function genKecid() {
  const [w, e] = KECID.SPAWNS;
  S.EB = [w[0] - 1, w[1] - 1];
  S.PB = [e[0] - 1, e[1] - 1];
  S.FIELDS = KECID.FIELDS.map(([x, y]) => [Math.round(x), Math.round(y), 2.4, 320]);
  const KIND = { '~': [2, 0], '.': [0, 0], '#': [3, 0], '^': [3, 0], r: [3, 3], o: [3, 4] };
  for (let y = 0; y < MH; y++)
    for (let x = 0; x < MW; x++) {
      const [t, d] = KIND[KECID.GRID[y][x]] || KIND['.'];
      setT(x, y, t, d);
    }
  for (let y = 0; y < MH; y++)
    for (let x = 0; x < MW; x++)
      if (ter[I(x, y)] === 0)
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1]
        ])
          if (inb(x + dx, y + dy) && ter[I(x + dx, y + dy)] === 2) ter[I(x, y)] = 1;
  // Codex quyu başını maneə kimi işarələyib; oyunda yatağın ortası boş olmalıdır (toplayıcı girsin).
  for (const f of S.FIELDS)
    for (let y = f[1] - 3; y <= f[1] + 3; y++)
      for (let x = f[0] - 3; x <= f[0] + 3; x++)
        if (inb(x, y) && hypot(x - f[0], y - f[1]) <= f[2] + 0.5 && ter[I(x, y)] === 3) setT(x, y, 0);
  S.ROADS = KECID.ROADS;
  addPt('Neft buruğu', 31, 17, false);
  addPt('Neft buruğu', 33, 31, false);
  finishMap();
}
/**
 * Codex-in hazır xəritəsi (tools/maps/import_codex_map.py): plan olduğu kimi, bəzəklər öz yerlərində.
 * Baza (HQ + enerji + emal, ~8 × 8 xana) Codex-in 64 × 64 m tikinti sahəsinin ortasında. o: { eb: düşmən bazasının
 * sürüşməsi, wx: hava, pts: nöqtələrin adları }.
 */
function genCodex(M, o) {
  const [a, b] = M.SPAWNS;
  S.PB = [a[0] - 4, a[1] - 4];
  S.EB = [b[0] - 4 + (o.eb || 0), b[1] - 4];
  S.FIELDS = M.FIELDS.map(([x, y, n]) => [x, y, 2.4, Math.round(n / 18)]);
  const KIND = { '~': [2, 0], '.': [0, 0], b: [3, 5] }; // deco 5: Codex tikilisi (qaya/ağac qoyulmur)
  for (let y = 0; y < MH; y++)
    for (let x = 0; x < MW; x++) {
      const [t, d] = KIND[M.GRID[y][x]] || KIND['.'];
      setT(x, y, t, d);
    }
  // Quyu başları maneə kimi işarələnib; yatağın ortası boş olmalıdır (toplayıcı girsin).
  for (const f of S.FIELDS)
    for (let y = f[1] - 3; y <= f[1] + 3; y++)
      for (let x = f[0] - 3; x <= f[0] + 3; x++)
        if (inb(x, y) && hypot(x - f[0], y - f[1]) <= f[2] + 0.5 && ter[I(x, y)] === 3) setT(x, y, 0);
  S.ROADS = M.ROADS;
  S.ROADW = M.ROADW;
  S.CPROPS = M.PROPS.map(([k, v, x, y]) => [M.PREFIX + '_' + k, v, x, y]).concat(
    M.LAMPS.map(([x, y]) => [M.PREFIX + '_lamp', 0, x, y])
  );
  S.LAMPS = o.wx && o.wx.night ? M.LAMPS : [];
  S.STAINS = M.STAINS;
  S.FLARES = M.PROPS.filter(p => p[0] === 'flare').map(([, , x, y]) => [x, y]);
  if (o.wx) S.WX = { ...S.WX, ...o.wx };
  M.OBJECTIVES.forEach(([x, y], i) => addPt(o.pts[i] || 'Nöqtə', Math.floor(x), Math.floor(y), false));
  finishMap();
}
// Gecə Bakı limanı: kranın altına düşməsin deyə düşmən bazası bir xana qərbə.
function genLiman() {
  genCodex(LIMAN, { eb: -1, wx: { night: true, dark: 0.5 }, pts: ['Mərkəz', 'Liman'] });
}
// Neft sənaye zonası: günortadan sonra, isti işıq.
function genSenaye() {
  genCodex(SENAYE, { wx: { tint: 'rgba(255,150,70,.07)' }, pts: ['Emal mərkəzi'] });
}
export function genNamed(id, seed) {
  const m = MAPS.find(q => q.id === id) || MAPS[0];
  S.MAPID = m.id;
  S.MAPNAV = !m.nonav;
  S.PAL = PALS[m.pal];
  deco.fill(0);
  res.fill(0);
  res0.fill(0);
  S.ROADS = [];
  S.ROADW = 0;
  S.CPROPS = null;
  S.LAMPS = [];
  S.STAINS = [];
  S.FLARES = [];
  S.PTS = [];
  m.gen(seed);
  tidyRocks(m.plan);
  return m;
}
export function mapPreview(id) {
  const sv = [
    S.PB,
    S.EB,
    S.FIELDS,
    S.MAPID,
    S.PAL,
    S.PTS,
    S.ROADS,
    S.ROADW,
    S.CPROPS,
    S.LAMPS,
    S.STAINS,
    S.FLARES,
    S.WX
  ];
  genNamed(id, 4242);
  const c = document.createElement('canvas');
  c.width = MW * 4;
  c.height = MH * 4;
  const g = c.getContext('2d'),
    p = S.PAL;
  for (let y = 0; y < MH; y++)
    for (let x = 0; x < MW; x++) {
      const i = I(x, y),
        t = ter[i];
      g.fillStyle =
        t === 2
          ? '#2a6a90'
          : t === 4
            ? '#8a6a44'
            : t === 1
              ? '#d8c38c'
              : t === 3
                ? deco[i] === 1
                  ? '#2f5a2a'
                  : deco[i] === 2
                    ? '#6b5a4c'
                    : deco[i] === 5
                      ? '#454c55'
                      : p.snow
                        ? '#8f9088'
                        : '#7f7262'
                : deco[i] === 9
                  ? '#4a4a4c'
                  : res[i]
                    ? '#2a1a30'
                    : `hsl(${p.h},${p.s}%,${p.l}%)`;
      g.fillRect(x * 4, y * 4, 4, 4);
    }
  g.strokeStyle = p.road;
  g.lineWidth = S.ROADW ? S.ROADW / 8 : 2;
  for (const r of S.ROADS) {
    g.beginPath();
    g.moveTo(r[0][0] * 4, r[0][1] * 4);
    for (const q of r.slice(1)) g.lineTo(q[0] * 4, q[1] * 4);
    g.stroke();
  }
  g.fillStyle = '#2fd29a';
  g.fillRect(S.PB[0] * 4, S.PB[1] * 4, 12, 12);
  g.fillStyle = '#e4532f';
  g.fillRect(S.EB[0] * 4, S.EB[1] * 4, 12, 12);
  for (const q of S.PTS) {
    g.fillStyle = '#fff';
    g.beginPath();
    g.moveTo(q.tx * 4 + 2, q.ty * 4 - 3);
    g.lineTo(q.tx * 4 + 7, q.ty * 4 + 2);
    g.lineTo(q.tx * 4 + 2, q.ty * 4 + 7);
    g.lineTo(q.tx * 4 - 3, q.ty * 4 + 2);
    g.fill();
  }
  const url = c.toDataURL();
  [
    S.PB,
    S.EB,
    S.FIELDS,
    S.MAPID,
    S.PAL,
    S.PTS,
    S.ROADS,
    S.ROADW,
    S.CPROPS,
    S.LAMPS,
    S.STAINS,
    S.FLARES,
    S.WX
  ] = sv;
  return url;
}
