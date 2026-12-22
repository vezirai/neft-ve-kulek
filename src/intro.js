import { fpsGate } from './fps.js';

window.Intro = (() => {
  const cv = document.getElementById('introCv');
  // Kadr həmişə tam örtülür: alfasız kanvas ekrana ucuz çıxır. ctx müvəqqəti olaraq qat kanvasına keçir (layer).
  let ctx = cv.getContext('2d', { alpha: false });
  const capEl = document.getElementById('cap'),
    titleEl = document.getElementById('titleCard'),
    skipEl = document.getElementById('skipBtn'),
    root = document.getElementById('intro');
  let W = 0,
    H = 0,
    dpr = 1,
    u = 1,
    Wu = 100,
    mode = 'idle',
    t0 = 0,
    raf = 0,
    onDone = null,
    OFF = 0,
    camFlame = 0,
    camEnd = 0,
    evs = [],
    evI = 0;
  const DUR = 38;
  const CAPS = [
    [0.8, 6, 'Bakı. 2049-cu il.'],
    [6.6, 12.6, 'Xəzər əsrlər boyu bu şəhərə həyat verdi.'],
    [13, 18.4, 'Amma neft tükəndikcə dünya ikiyə bölündü.'],
    [27.6, 33, 'Və bir səhər Xəzər sahilində müharibə başladı.']
  ];
  const cl = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v),
    ease = k => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2),
    lerp = (a, b, k) => a + (b - a) * k;
  const mixc = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k),
    rgb = (c, a = 1) => `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  function R(seed) {
    let s = seed;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  }
  function resize() {
    dpr = Math.min(2, devicePixelRatio || 1);
    W = innerWidth;
    H = innerHeight;
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    u = Math.max(H / 100, W / 170);
    Wu = W / u;
    camFlame = (66 - Wu / 2) / 0.6;
    camEnd = (330 - Wu / 2) / 0.45;
  }
  addEventListener('resize', resize);
  resize();
  const px = x => (x - OFF) * u,
    py = y => H * 0.62 + (y - 70) * u;

  const farB = [],
    nearB = [],
    stars = [],
    EXP = [],
    FIRES = [];
  {
    const r = R(7);
    let x = -40;
    while (x < 256) {
      const w = 3 + r() * 6;
      farB.push({ x, w, h: 5 + r() * 13, s: r() });
      x += w + r() * 1.2;
    }
    x = -40;
    while (x < 250) {
      const w = 2.5 + r() * 5,
        hill = x > 34 && x < 92,
        old = x > 106 && x < 150;
      nearB.push({ x, w, h: hill ? 0.8 + r() * 1.5 : old ? 1.5 + r() * 2 : 3 + r() * 9, s: r() });
      x += w + 0.4 + r() * 1.6;
    }
    for (let i = 0; i < 170; i++) stars.push([r(), r() * 0.6, r()]);
    const q = R(99);
    for (let i = 0; i < 18; i++)
      EXP.push({ t: 27.5 + i * 0.33 + q() * 0.2, x: 4 + q() * 120, y: 50 + q() * 18, s: 0.7 + q() * 0.8 });
    for (let i = 0; i < 12; i++) FIRES.push({ t: 27.8 + i * 0.4, x: 2 + q() * 125, y: 58 + q() * 10 });
  }
  const SK = {
    night: [
      [4, 8, 20],
      [12, 22, 46],
      [30, 42, 72]
    ],
    dawn: [
      [28, 38, 82],
      [190, 100, 92],
      [255, 186, 122]
    ],
    morn: [
      [78, 132, 196],
      [160, 196, 226],
      [240, 222, 188]
    ],
    war: [
      [16, 5, 8],
      [86, 20, 18],
      [206, 84, 40]
    ]
  };
  function sky(k, war) {
    if (war) return SK.war;
    return k < 0.5
      ? SK.night.map((c, i) => mixc(c, SK.dawn[i], k * 2))
      : SK.dawn.map((c, i) => mixc(c, SK.morn[i], (k - 0.5) * 2));
  }
  const hash = (a, b, c) => {
    const v = Math.sin(a * 917.1 + b * 13.7 + c * 7.3) * 43758.5;
    return v - Math.floor(v);
  };

  function windows(list, a, war, t) {
    if (a < 0.04) return;
    for (const b of list) {
      const X = px(b.x);
      if (X > W || X + b.w * u < 0) continue;
      // Hansı pəncərənin yandığı dəyişmir: bir dəfə hesablanır.
      if (!b.lit) {
        b.lit = [];
        const cols = Math.floor(b.w / 1.1),
          rows = Math.floor(b.h / 1.5);
        for (let i = 0; i < cols; i++)
          for (let j = 0; j < rows; j++) {
            const h = hash(b.s, i, j);
            if (h >= 0.55) b.lit.push([i, j, h]);
          }
      }
      for (const [i, j, h] of b.lit) {
        ctx.fillStyle =
          war && h > 0.9
            ? `rgba(255,90,50,${a * (0.5 + 0.5 * Math.sin(t * 9 + h * 40))})`
            : `rgba(255,212,140,${a * (0.55 + h * 0.4)})`;
        ctx.fillRect(px(b.x + 0.35 + i * 1.1), py(70 - b.h + 0.6 + j * 1.5), 0.45 * u, 0.6 * u);
      }
    }
  }

  /**
   * Başlanğıc ekranında gecədir və kamera yalnız yüngül yellənir: şəhər siluetləri və fənərlər dəyişmir.
   * Ona görə hər qat (y0..y1 hündürlüyü) bir dəfə ayrıca kanvasa çəkilir, sonra yalnız sürüşdürülür.
   * Kinoda (rənglər hər kadr dəyişir) qatlar birbaşa çəkilir.
   */
  const layers = {};
  function layer(key, y0, y1, draw) {
    if (mode !== 'idle') return draw();
    let L = layers[key];
    if (!L || L.u !== u || L.dpr !== dpr || L.H !== H || OFF < L.x0 || OFF + Wu > L.x0 + L.w) {
      const pad = 9,
        w = Wu + pad * 2,
        x0 = OFF - pad,
        top = Math.floor(py(y0) * dpr); // tam piksel: şaquli istiqamətdə itilik itmir
      L = layers[key] = { u, dpr, H, x0, w, top, cv: document.createElement('canvas') };
      L.cv.width = Math.ceil(w * u * dpr);
      L.cv.height = Math.ceil(py(y1) * dpr) - top;
      const keep = [ctx, OFF, W];
      ctx = L.cv.getContext('2d');
      ctx.setTransform(dpr, 0, 0, dpr, 0, -top);
      OFF = x0;
      W = w * u;
      draw();
      [ctx, OFF, W] = keep;
    }
    ctx.drawImage(L.cv, px(L.x0), L.top / dpr, L.cv.width / dpr, L.cv.height / dpr);
  }

  function flamePath(x, b, w, h) {
    ctx.beginPath();
    ctx.moveTo(px(x - w / 2), py(b));
    ctx.bezierCurveTo(
      px(x - w / 2 - 0.7),
      py(b - h * 0.45),
      px(x - w * 0.28),
      py(b - h * 0.86),
      px(x + w * 0.16),
      py(b - h)
    );
    ctx.bezierCurveTo(
      px(x + w * 0.34),
      py(b - h * 0.7),
      px(x + w / 2 + 0.5),
      py(b - h * 0.4),
      px(x + w / 2),
      py(b)
    );
    ctx.closePath();
  }
  function flame(x, b, w, h, i, night, war, t, hor) {
    flamePath(x, b, w, h);
    const g = ctx.createLinearGradient(px(x - w / 2), 0, px(x + w / 2), 0);
    const dk = mixc([60, 80, 104], [14, 18, 30], night),
      lt = mixc(mixc([170, 196, 222], hor, 0.35), [30, 36, 54], night);
    g.addColorStop(0, rgb(dk));
    g.addColorStop(0.55, rgb(lt));
    g.addColorStop(1, rgb(dk));
    ctx.fillStyle = g;
    ctx.fill();
    ctx.save();
    ctx.clip();
    const fa = war ? 1 : night;
    if (fa > 0.03) {
      ctx.globalAlpha = fa;
      const fg = ctx.createLinearGradient(0, py(b), 0, py(b - h));
      fg.addColorStop(0, '#ff6a00');
      fg.addColorStop(0.5, '#c62a00');
      fg.addColorStop(1, '#5a0d00');
      ctx.fillStyle = fg;
      ctx.fillRect(px(x - w), py(b - h - 1), w * 2 * u, (h + 2) * u);
      for (let j = 0; j < 11; j++) {
        const ph = (t * 0.5 + j / 11 + i * 0.17) % 1,
          tx = x + Math.sin(j * 2.3 + i) * w * 0.28,
          ty = b - ph * h * 1.15,
          s = w * 0.55 * (1 - ph * 0.45);
        ctx.fillStyle = ph < 0.45 ? 'rgba(255,214,70,.85)' : 'rgba(255,120,30,.75)';
        ctx.globalAlpha = fa * (1 - ph * 0.8);
        ctx.beginPath();
        ctx.ellipse(px(tx), py(ty), s * 0.45 * u, s * 1.25 * u, 0, 0, 7);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = 'rgba(0,0,0,.22)';
    ctx.lineWidth = 1;
    for (let y = b; y > b - h; y -= 1.3) {
      ctx.beginPath();
      ctx.moveTo(px(x - w), py(y));
      ctx.lineTo(px(x + w), py(y - 0.6));
      ctx.stroke();
    }
    if (night < 0.6) {
      ctx.strokeStyle = `rgba(255,255,255,${0.35 * (1 - night)})`;
      ctx.lineWidth = 0.4 * u;
      ctx.beginPath();
      ctx.moveTo(px(x - w * 0.2), py(b - 1));
      ctx.lineTo(px(x + w * 0.05), py(b - h * 0.8));
      ctx.stroke();
    }
    ctx.restore();
  }

  function landmarks(night, war, t, sil, hor) {
    ctx.fillStyle = rgb(sil);
    // TV tower
    ctx.beginPath();
    ctx.moveTo(px(15.3), py(70));
    ctx.lineTo(px(15.8), py(30));
    ctx.lineTo(px(16.2), py(30));
    ctx.lineTo(px(16.7), py(70));
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(px(16), py(38), 1.9 * u, 1.1 * u, 0, 0, 7);
    ctx.fill();
    ctx.fillRect(px(14.5), py(42.5), 3 * u, 0.8 * u);
    ctx.fillRect(px(15.9), py(19), 0.22 * u, 11 * u);
    if (night > 0.1 || war) {
      ctx.fillStyle = `rgba(255,220,150,${0.8 * Math.max(night, war ? 0.6 : 0)})`;
      for (let k = 0; k < 7; k++) ctx.fillRect(px(14.4 + k * 0.5), py(38.1), 0.25 * u, 0.25 * u);
      if (Math.sin(t * 3) > 0) {
        ctx.fillStyle = '#ff3030';
        ctx.beginPath();
        ctx.arc(px(16), py(19), 0.45 * u, 0, 7);
        ctx.fill();
      }
    }
    // hill
    ctx.fillStyle = rgb(sil);
    ctx.beginPath();
    ctx.moveTo(px(32), py(70.5));
    ctx.bezierCurveTo(px(46), py(60), px(54), py(58.5), px(66), py(58.5));
    ctx.bezierCurveTo(px(78), py(58.5), px(86), py(62), px(96), py(70.5));
    ctx.fill();
    flame(58, 59.6, 5.4, 25, 0, night, war, t, hor);
    flame(74.5, 59.6, 5.4, 23, 2, night, war, t, hor);
    flame(66, 59.2, 6.6, 31, 1, night, war, t, hor);
    // old city
    const stone = mixc(mixc([190, 158, 112], sil, Math.min(1, night * 0.8 + (war ? 0.35 : 0))), [0, 0, 0], 0);
    ctx.fillStyle = rgb(stone);
    ctx.fillRect(px(108), py(67), 40 * u, 3.3 * u);
    for (let x = 108; x < 148; x += 1.6) ctx.fillRect(px(x), py(66.2), 0.8 * u, 0.9 * u);
    for (const dx of [140, 143.5]) {
      ctx.beginPath();
      ctx.arc(px(dx), py(67), 1.3 * u, Math.PI, 0);
      ctx.fill();
    }
    // Maiden tower
    const mg = ctx.createLinearGradient(px(121.3), 0, px(126.7), 0);
    mg.addColorStop(0, rgb(mixc(stone, [0, 0, 0], 0.25)));
    mg.addColorStop(0.5, rgb(mixc(stone, [255, 240, 210], 0.12)));
    mg.addColorStop(1, rgb(mixc(stone, [0, 0, 0], 0.35)));
    ctx.fillStyle = mg;
    ctx.fillRect(px(121.3), py(54.5), 5.4 * u, 15.6 * u);
    ctx.fillStyle = rgb(mixc(stone, [0, 0, 0], 0.3));
    ctx.beginPath();
    ctx.moveTo(px(126.6), py(57));
    ctx.lineTo(px(129.4), py(70));
    ctx.lineTo(px(126.6), py(70));
    ctx.fill();
    ctx.fillStyle = mg;
    for (let k = 0; k < 4; k++) ctx.fillRect(px(121.3 + k * 1.45), py(53.7), 0.8 * u, 0.9 * u);
    if (night > 0.2 || war) {
      const lg = ctx.createRadialGradient(px(124), py(70), 0, px(124), py(70), 9 * u);
      lg.addColorStop(0, `rgba(255,200,120,${0.35 * night})`);
      lg.addColorStop(1, 'rgba(255,200,120,0)');
      ctx.fillStyle = lg;
      ctx.fillRect(px(115), py(61), 18 * u, 10 * u);
    }
    // Crystal hall
    ctx.fillStyle = rgb(sil);
    ctx.beginPath();
    ctx.moveTo(px(197), py(70));
    ctx.lineTo(px(199), py(66.5));
    ctx.lineTo(px(203), py(65.2));
    ctx.lineTo(px(208), py(65.6));
    ctx.lineTo(px(211.5), py(67));
    ctx.lineTo(px(213), py(70));
    ctx.fill();
    if (night > 0.1) {
      for (let k = 0; k < 12; k++) {
        ctx.fillStyle = `hsla(${(t * 40 + k * 30) % 360},90%,60%,${night * 0.8})`;
        ctx.fillRect(px(198.5 + k * 1.2), py(67.6 - Math.sin((k / 11) * Math.PI) * 1.8), 0.7 * u, 0.5 * u);
      }
    }
    // Flag square
    ctx.fillStyle = rgb(mixc(sil, [200, 200, 200], 0.15));
    ctx.fillRect(px(236), py(70.4), 0.28 * u, -42 * u);
    const fx = 236.25,
      fy = 28.6,
      fw = 11,
      N = 26,
      cols = ['#00b5e2', '#ef3340', '#509e2f'],
      wv = i => Math.sin(t * 2.6 - i * 0.38) * 0.6 * (i / N);
    ctx.globalAlpha = war ? 0.85 : 1 - night * 0.25;
    for (let s = 0; s < 3; s++) {
      ctx.fillStyle = cols[s];
      ctx.beginPath();
      for (let i = 0; i <= N; i++) ctx.lineTo(px(fx + (i * fw) / N), py(fy + s * 1.8 + wv(i)));
      for (let i = N; i >= 0; i--) ctx.lineTo(px(fx + (i * fw) / N), py(fy + (s + 1) * 1.8 + wv(i) + 0.02));
      ctx.fill();
    }
    const cxm = fx + fw * 0.47,
      cym = fy + 2.7 + wv(N * 0.47);
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(px(cxm), py(cym), 0.72 * u, 0, 7);
    ctx.fill();
    ctx.fillStyle = '#ef3340';
    ctx.beginPath();
    ctx.arc(px(cxm + 0.2), py(cym), 0.6 * u, 0, 7);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    for (let k = 0; k < 16; k++) {
      const a = (k * Math.PI) / 8,
        r = (k % 2 ? 0.18 : 0.42) * u;
      ctx.lineTo(px(cxm + 0.95) + Math.cos(a) * r, py(cym) + Math.sin(a) * r);
    }
    ctx.fill();
    ctx.globalAlpha = 1;
  }
  function boulevard(night, war, sil, stone) {
    ctx.fillStyle = rgb(mixc(sil, [150, 130, 100], 0.25));
    ctx.fillRect(px(-60), py(69.2), 312 * u, 1.3 * u);
    for (let x = -58; x < 250; x += 5) {
      if (px(x + 2) < 0 || px(x - 2) > W) continue; // ekrandan kənar fənər
      ctx.fillStyle = rgb(sil);
      ctx.fillRect(px(x), py(69.3), 0.18 * u, -2.6 * u);
      if (night > 0.15 || war) {
        const g = ctx.createRadialGradient(px(x + 0.1), py(66.7), 0, px(x + 0.1), py(66.7), 1.5 * u);
        g.addColorStop(0, `rgba(255,220,160,${night * 0.9})`);
        g.addColorStop(1, 'rgba(255,220,160,0)');
        ctx.fillStyle = g;
        ctx.fillRect(px(x - 1.4), py(65.3), 3 * u, 3 * u);
      }
    }
    ctx.strokeStyle = rgb(sil);
    ctx.lineWidth = Math.max(1, 0.25 * u);
    for (let x = -55; x < 250; x += 10.5) {
      if (x > 105 && x < 150) continue;
      ctx.beginPath();
      ctx.moveTo(px(x), py(69.3));
      ctx.quadraticCurveTo(px(x + 0.5), py(67.5), px(x + 0.3), py(65.8));
      ctx.stroke();
      for (let k = 0; k < 5; k++) {
        const a = -2.6 + k * 0.55;
        ctx.beginPath();
        ctx.moveTo(px(x + 0.3), py(65.8));
        ctx.quadraticCurveTo(
          px(x + 0.3 + Math.cos(a) * 1.2),
          py(65.8 + Math.sin(a) * 1.2),
          px(x + 0.3 + Math.cos(a) * 2),
          py(65.8 + Math.sin(a) * 0.6 + 1)
        );
        ctx.stroke();
      }
    }
  }
  function platform(x, t, sil, night) {
    if (px(x + 11) < 0 || px(x - 5) > W) return;
    ctx.strokeStyle = rgb(sil);
    ctx.fillStyle = rgb(sil);
    ctx.lineWidth = Math.max(1, 0.22 * u);
    for (const dx of [-3.4, -1.2, 1.2, 3.4]) {
      ctx.beginPath();
      ctx.moveTo(px(x + dx), py(71));
      ctx.lineTo(px(x + dx * 0.9), py(67.2));
      ctx.stroke();
    }
    ctx.fillRect(px(x - 4.6), py(67.2), 9.2 * u, 0.9 * u);
    ctx.fillRect(px(x + 1.6), py(66), 2.6 * u, 1.2 * u);
    ctx.beginPath();
    ctx.moveTo(px(x - 2), py(67.2));
    ctx.lineTo(px(x - 0.6), py(59.6));
    ctx.lineTo(px(x + 0.8), py(67.2));
    ctx.stroke();
    for (let k = 1; k < 5; k++) {
      const y = 67.2 - k * 1.5;
      ctx.beginPath();
      ctx.moveTo(px(x - 2 + k * 0.27), py(y));
      ctx.lineTo(px(x + 0.8 - k * 0.27), py(y + 1.5));
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(px(x + 4.2), py(67.2));
    ctx.lineTo(px(x + 7.4), py(62.4));
    ctx.stroke();
    const fl = 1 + Math.sin(t * 13 + x) * 0.15 + Math.sin(t * 7) * 0.1;
    const g = ctx.createRadialGradient(px(x + 7.5), py(61.6), 0, px(x + 7.5), py(61.6), 3 * u * fl);
    g.addColorStop(0, 'rgba(255,220,120,.9)');
    g.addColorStop(0.3, 'rgba(255,130,40,.6)');
    g.addColorStop(1, 'rgba(255,80,20,0)');
    ctx.fillStyle = g;
    ctx.fillRect(px(x + 4.5), py(58.6), 6 * u, 6 * u);
    ctx.fillStyle = '#ffd27a';
    ctx.beginPath();
    ctx.ellipse(px(x + 7.5), py(61.5), 0.45 * u, 1 * u * fl, 0.3, 0, 7);
    ctx.fill();
    if (night > 0.1) {
      ctx.fillStyle = `rgba(255,240,200,${night})`;
      for (let k = 0; k < 5; k++) ctx.fillRect(px(x - 4 + k * 2), py(67.6), 0.25 * u, 0.25 * u);
    }
  }
  function turbine(x, t, i, sil) {
    if (px(x + 5) < 0 || px(x - 5) > W) return;
    ctx.strokeStyle = rgb(sil);
    ctx.lineWidth = Math.max(1, 0.32 * u);
    ctx.beginPath();
    ctx.moveTo(px(x), py(70.8));
    ctx.lineTo(px(x), py(61.4));
    ctx.stroke();
    ctx.lineWidth = Math.max(1, 0.26 * u);
    for (let k = 0; k < 3; k++) {
      const a = t * 1.3 + i * 1.1 + k * 2.094;
      ctx.beginPath();
      ctx.moveTo(px(x), py(61.4));
      ctx.lineTo(px(x) + Math.cos(a) * 4.2 * u, py(61.4) + Math.sin(a) * 4.2 * u);
      ctx.stroke();
    }
    ctx.fillStyle = rgb(sil);
    ctx.beginPath();
    ctx.arc(px(x), py(61.4), 0.4 * u, 0, 7);
    ctx.fill();
  }

  function pano(c, k, war, t) {
    const [top, mid, hor] = sky(k, war),
      night = war ? 0.6 : cl(1 - k * 1.8),
      hy = py(70);
    let g = ctx.createLinearGradient(0, 0, 0, hy);
    g.addColorStop(0, rgb(top));
    g.addColorStop(0.62, rgb(mid));
    g.addColorStop(1, rgb(hor));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, hy + 1);
    if (night > 0.05 && !war) {
      ctx.fillStyle = '#fff';
      for (const s of stars) {
        ctx.globalAlpha = night * (0.3 + 0.7 * Math.abs(Math.sin(t * 1.2 + s[2] * 20))) * 0.85;
        ctx.fillRect(s[0] * W, s[1] * hy, 1.4, 1.4);
      }
      ctx.globalAlpha = 1;
    }
    if (!war && k > 0.2) {
      OFF = c * 0.15;
      const sx = px(310),
        sy = py(71 - (k - 0.2) * 26),
        r = 4.5 * u,
        sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, r * 6);
      sg.addColorStop(0, 'rgba(255,230,170,.9)');
      sg.addColorStop(0.2, 'rgba(255,190,120,.4)');
      sg.addColorStop(1, 'rgba(255,160,100,0)');
      ctx.fillStyle = sg;
      ctx.fillRect(sx - r * 6, sy - r * 6, r * 12, r * 12);
      ctx.fillStyle = '#fff3d6';
      ctx.beginPath();
      ctx.arc(sx, sy, r, 0, 7);
      ctx.fill();
    }
    if (war) {
      OFF = c * 0.6;
      for (let i = 0; i < 5; i++) {
        const x = px(10 + i * 28),
          gg = ctx.createRadialGradient(x, hy, 0, x, hy, 30 * u);
        gg.addColorStop(0, `rgba(255,90,30,${0.25 + 0.1 * Math.sin(t * 3 + i)})`);
        gg.addColorStop(1, 'rgba(255,60,20,0)');
        ctx.fillStyle = gg;
        ctx.fillRect(x - 30 * u, hy - 30 * u, 60 * u, 31 * u);
      }
    }
    const sil = war
      ? [24, 9, 12]
      : mixc(mixc([8, 12, 24], [46, 34, 52], cl(k * 2)), [96, 104, 122], cl(k * 2 - 1));
    const farC = mixc(sil, hor, 0.42),
      hillC = mixc(sil, hor, 0.62);
    OFF = c * 0.3;
    ctx.fillStyle = rgb(hillC);
    ctx.beginPath();
    ctx.moveTo(px(-80), hy);
    for (let x = -80; x <= 300; x += 4)
      ctx.lineTo(px(x), py(64.5 + 2.5 * Math.sin(x * 0.07) + 1.6 * Math.sin(x * 0.19 + 1)));
    ctx.lineTo(px(300), hy);
    ctx.fill();
    OFF = c * 0.55;
    layer('far', 48, 71, () => {
      ctx.fillStyle = rgb(farC);
      for (const b of farB) {
        const X = px(b.x);
        if (X > W || X + b.w * u < 0) continue;
        ctx.fillRect(X, py(70 - b.h - 2), b.w * u, (b.h + 2) * u);
      }
      windows(farB, night * 0.5, war, t);
    });
    OFF = c * 0.6;
    layer('near', 56, 71, () => {
      ctx.fillStyle = rgb(sil);
      for (const b of nearB) {
        const X = px(b.x);
        if (X > W || X + b.w * u < 0) continue;
        ctx.fillRect(X, py(70 - b.h), b.w * u, b.h * u);
      }
      windows(nearB, night, war, t);
    });
    landmarks(night, war, t, sil, hor);
    layer('boul', 62, 72, () => boulevard(night, war, sil));
    const sy0 = py(70.4);
    g = ctx.createLinearGradient(0, sy0, 0, H);
    g.addColorStop(0, rgb(mixc(hor, [10, 20, 40], 0.45)));
    g.addColorStop(1, rgb(mixc(top, [2, 6, 14], 0.55)));
    ctx.fillStyle = g;
    ctx.fillRect(0, sy0, W, H - sy0);
    if (!war && k > 0.2) {
      OFF = c * 0.15;
      const sx = px(310);
      for (let y = sy0 + 2; y < H; y += 3) {
        const w = (8 + (y - sy0) * 0.3) * (0.5 + 0.5 * Math.sin(y * 0.7 + t * 3));
        ctx.fillStyle = `rgba(255,200,140,${0.5 * (1 - (y - sy0) / (H - sy0)) * cl((k - 0.2) * 3)})`;
        ctx.fillRect(sx - w / 2 + Math.sin(y * 0.3 + t) * 4, y, w, 1.4);
      }
    }
    if (night > 0.1 || war) {
      OFF = c * 0.6;
      const fx = px(66);
      for (let y = sy0 + 2; y < H; y += 3) {
        const w = (10 + (y - sy0) * 0.15) * (0.4 + 0.6 * Math.abs(Math.sin(y * 0.5 + t * 2)));
        ctx.fillStyle = `rgba(255,120,40,${(war ? 0.35 : 0.3 * night) * (1 - (y - sy0) / (H - sy0))})`;
        ctx.fillRect(fx - w / 2 + Math.sin(y * 0.2 + t) * 5, y, w, 1.4);
      }
    }
    ctx.fillStyle = 'rgba(255,255,255,.08)';
    const r = R(5);
    for (let i = 0; i < 90; i++) {
      const yr = r(),
        y = sy0 + Math.pow(yr, 1.6) * (H - sy0),
        span = W * 1.5,
        x = ((((r() * span - t * (8 + yr * 30)) % span) + span) % span) - W * 0.25;
      ctx.fillRect(x, y, 8 + yr * 40, 1 + yr * 1.5);
    }
    OFF = c * 0.45;
    const ssil = mixc(sil, hor, 0.25);
    for (const x of [282, 328, 372]) platform(x, t, ssil, night);
    [298, 309, 344, 356, 388, 399].forEach((x, i) => turbine(x, t, i, ssil));
  }

  function warFX(t, c) {
    OFF = c * 0.6;
    let flash = 0;
    for (const f of FIRES) {
      if (t < f.t) continue;
      const fl = 1 + Math.sin(t * 14 + f.x) * 0.25;
      const g = ctx.createRadialGradient(px(f.x), py(f.y), 0, px(f.x), py(f.y), 3 * u * fl);
      g.addColorStop(0, 'rgba(255,200,90,.9)');
      g.addColorStop(0.4, 'rgba(255,100,30,.6)');
      g.addColorStop(1, 'rgba(255,60,20,0)');
      ctx.fillStyle = g;
      ctx.fillRect(px(f.x) - 3 * u, py(f.y) - 3 * u, 6 * u, 6 * u);
      for (let j = 0; j < 6; j++) {
        const ph = (t * 0.22 + j / 6 + f.x * 0.01) % 1;
        ctx.fillStyle = `rgba(28,18,18,${0.45 * (1 - ph)})`;
        ctx.beginPath();
        ctx.arc(px(f.x + ph * 7), py(f.y - ph * 20), (1 + ph * 3.5) * u, 0, 7);
        ctx.fill();
      }
    }
    for (const e of EXP) {
      const a = t - e.t;
      if (a > -1.1 && a < 0) {
        const k = 1 + a / 1.1;
        const sx = px(e.x - 50),
          sy = py(8),
          ex = px(e.x),
          ey = py(e.y),
          mx = (sx + ex) / 2,
          my = Math.min(sy, ey) - 10 * u;
        const P = q => [
          (1 - q) ** 2 * sx + 2 * (1 - q) * q * mx + q * q * ex,
          (1 - q) ** 2 * sy + 2 * (1 - q) * q * my + q * q * ey
        ];
        ctx.strokeStyle = 'rgba(255,200,150,.5)';
        ctx.lineWidth = Math.max(1, 0.25 * u);
        ctx.beginPath();
        for (let q = Math.max(0, k - 0.25); q <= k; q += 0.02) {
          const p = P(q);
          ctx.lineTo(p[0], p[1]);
        }
        ctx.stroke();
        const p = P(k);
        ctx.fillStyle = '#fff3c0';
        ctx.beginPath();
        ctx.arc(p[0], p[1], 0.5 * u, 0, 7);
        ctx.fill();
      }
      if (a >= 0 && a < 1.4) {
        const r = (a < 0.15 ? a / 0.15 : 1) * e.s * 7 * u,
          al = 1 - a / 1.4;
        const g = ctx.createRadialGradient(px(e.x), py(e.y), 0, px(e.x), py(e.y), r);
        g.addColorStop(0, `rgba(255,250,220,${al})`);
        g.addColorStop(0.35, `rgba(255,170,60,${al * 0.85})`);
        g.addColorStop(1, 'rgba(200,40,10,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(px(e.x), py(e.y), r, 0, 7);
        ctx.fill();
        if (a < 0.12) flash = Math.max(flash, 0.18 * (1 - a / 0.12));
      }
    }
    for (let i = 0; i < 2; i++) {
      const bx = px(40 + i * 90),
        by = py(69),
        a = -Math.PI / 2 + Math.sin(t * 0.6 + i * 2) * 0.6,
        L = 60 * u,
        s = 0.06;
      const g = ctx.createLinearGradient(bx, by, bx + Math.cos(a) * L, by + Math.sin(a) * L);
      g.addColorStop(0, 'rgba(220,230,255,.22)');
      g.addColorStop(1, 'rgba(220,230,255,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx + Math.cos(a - s) * L, by + Math.sin(a - s) * L);
      ctx.lineTo(bx + Math.cos(a + s) * L, by + Math.sin(a + s) * L);
      ctx.fill();
    }
    const ry = x => H * 0.9 + Math.sin(x * 0.006) * H * 0.025 + Math.sin(x * 0.017) * H * 0.01;
    ctx.fillStyle = '#070308';
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 10) ctx.lineTo(x, ry(x));
    ctx.lineTo(W, H);
    ctx.fill();
    const s = Math.max(1, u * 0.9);
    for (let i = 0; i < 4; i++) {
      const X = (((t - 27) * W * 0.07 + i * W * 0.33) % (W * 1.4)) - W * 0.2,
        Y = ry(X);
      ctx.save();
      ctx.translate(X, Y);
      ctx.fillStyle = '#070308';
      ctx.fillRect(-6 * s, -3 * s, 12 * s, 3 * s);
      ctx.fillRect(-4 * s, -5 * s, 7 * s, 2.2 * s);
      ctx.fillRect(2 * s, -4.6 * s, 7 * s, 0.8 * s);
      if ((t * 1.7 + i * 0.7) % 3 < 0.09) {
        ctx.fillStyle = '#ffd27a';
        ctx.beginPath();
        ctx.arc(9.5 * s, -4.2 * s, 1.4 * s, 0, 7);
        ctx.fill();
        flash = Math.max(flash, 0.05);
      }
      ctx.restore();
    }
    if (flash > 0) {
      ctx.fillStyle = `rgba(255,220,180,${flash})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  function panel(x, y, w, h, red, lt) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    const g = ctx.createLinearGradient(0, y, 0, y + h);
    if (red) {
      g.addColorStop(0, '#1a0604');
      g.addColorStop(1, '#73200f');
    } else {
      g.addColorStop(0, '#021a15');
      g.addColorStop(1, '#0b6a50');
    }
    ctx.fillStyle = g;
    ctx.fillRect(x, y, w, h);
    const r = R(red ? 3 : 4);
    for (let i = 0; i < 46; i++) {
      const rx = r(),
        ry = r(),
        sp = 0.05 + r() * 0.12;
      if (red) {
        const yy = y + h - ((lt * sp * h + ry * h) % h),
          xx = x + rx * w + Math.sin(lt + i) * 10;
        ctx.fillStyle = `rgba(255,${(120 + r() * 80) | 0},40,${(0.6 * (yy - y)) / h})`;
        ctx.fillRect(xx, yy, 2, 2);
      } else {
        const xx = x + ((lt * sp * w * 1.2 + rx * w) % w),
          yy = y + ry * h;
        ctx.strokeStyle = 'rgba(160,255,220,.18)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(xx, yy);
        ctx.lineTo(xx + 20 + r() * 30, yy);
        ctx.stroke();
      }
    }
    const cx = x + w / 2,
      cy = y + h * 0.38,
      S = Math.min(w, h) * 0.22;
    ctx.save();
    ctx.translate(cx, cy);
    if (red) {
      ctx.fillStyle = 'rgba(255,106,61,.9)';
      ctx.rotate(lt * 0.15);
      for (let k = 0; k < 12; k++) {
        ctx.rotate(Math.PI / 6);
        ctx.fillRect(S * 0.92, -S * 0.1, S * 0.22, S * 0.2);
      }
      ctx.beginPath();
      ctx.arc(0, 0, S, 0, 7);
      ctx.arc(0, 0, S * 0.82, 0, 7, true);
      ctx.fill();
      ctx.rotate(-lt * 0.15 - Math.PI * 2);
      ctx.strokeStyle = '#ffd2b8';
      ctx.lineWidth = Math.max(2, S * 0.05);
      ctx.beginPath();
      ctx.moveTo(-S * 0.42, S * 0.6);
      ctx.lineTo(0, -S * 0.65);
      ctx.lineTo(S * 0.42, S * 0.6);
      ctx.stroke();
      for (let k = 1; k < 5; k++) {
        const yy = S * 0.6 - k * S * 0.25,
          xw = S * 0.42 * (1 - (k * 0.25) / 1.25);
        ctx.beginPath();
        ctx.moveTo(-xw, yy);
        ctx.lineTo(xw - S * 0.06, yy - S * 0.25);
        ctx.stroke();
      }
      ctx.fillStyle = '#ffd2b8';
      ctx.fillRect(-S * 0.55, S * 0.58, S * 1.1, S * 0.08);
    } else {
      ctx.strokeStyle = 'rgba(127,240,200,.9)';
      ctx.lineWidth = Math.max(2, S * 0.07);
      ctx.beginPath();
      ctx.arc(0, 0, S, 0, 7);
      ctx.stroke();
      ctx.lineWidth = Math.max(2, S * 0.06);
      ctx.strokeStyle = '#d6fff0';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, S * 0.75);
      ctx.stroke();
      ctx.fillStyle = '#d6fff0';
      for (let k = 0; k < 3; k++) {
        ctx.save();
        ctx.rotate(lt * 2 + k * 2.094);
        ctx.beginPath();
        ctx.ellipse(S * 0.36, 0, S * 0.36, S * 0.07, 0, 0, 7);
        ctx.fill();
        ctx.restore();
      }
      ctx.beginPath();
      ctx.arc(0, 0, S * 0.08, 0, 7);
      ctx.fill();
    }
    ctx.restore();
    const fs = Math.min(w * 0.11, h * 0.12, 76);
    ctx.fillStyle = '#fff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.font = `700 ${fs}px 'Barlow Condensed', Impact, sans-serif`;
    ctx.fillText(red ? 'DƏMİR BİRLİK' : 'YAŞIL CƏBHƏ', cx, y + h * 0.72);
    ctx.font = `500 ${fs * 0.36}px 'Barlow Condensed', sans-serif`;
    ctx.fillStyle = red ? '#ffc2a8' : '#b8ffe6';
    ctx.fillText(red ? 'Son damla neftə qədər' : 'Külək bizim tərəfimizdədir', cx, y + h * 0.72 + fs * 0.62);
    ctx.fillStyle = 'rgba(0,0,0,.5)';
    const gy = y + h * 0.93,
      s = Math.max(2, fs * 0.07);
    for (let i = 0; i < 5; i++) {
      const X = x + ((lt * w * 0.05 + i * w * 0.24) % (w * 1.2)) - w * 0.1;
      if (red) {
        ctx.fillRect(X - 6 * s, gy - 3 * s, 12 * s, 3 * s);
        ctx.fillRect(X - 4 * s, gy - 5 * s, 7 * s, 2.2 * s);
        ctx.fillRect(X + 2 * s, gy - 4.6 * s, 7 * s, 0.8 * s);
      } else if (i % 2) {
        ctx.fillRect(X - 5 * s, gy - 3 * s, 10 * s, 2.4 * s);
        ctx.beginPath();
        ctx.arc(X - 3 * s, gy - 0.4 * s, 1.2 * s, 0, 7);
        ctx.arc(X + 3 * s, gy - 0.4 * s, 1.2 * s, 0, 7);
        ctx.fill();
      } else
        for (let k = 0; k < 3; k++) {
          const xx = X + k * 3 * s;
          ctx.fillRect(xx - 0.6 * s, gy - 4 * s, 1.2 * s, 4 * s);
          ctx.beginPath();
          ctx.arc(xx, gy - 4.8 * s, 0.9 * s, 0, 7);
          ctx.fill();
        }
    }
    ctx.restore();
  }
  function factions(t) {
    const lt = t - 19,
      land = W >= H,
      a = ease(cl(lt / 1.1)),
      b = ease(cl((lt - 4) / 1.1));
    if (land) {
      const wA = lerp(W, W / 2, b);
      panel(-(1 - a) * W, 0, wA, H, true, lt);
      if (b > 0) {
        panel(W - (b * W) / 2, 0, W / 2, H, false, lt - 4);
        ctx.fillStyle = '#f2b84b';
        ctx.fillRect(W - (b * W) / 2 - 1, 0, 2, H);
      }
    } else {
      const hA = lerp(H, H / 2, b);
      panel(0, -(1 - a) * H, W, hA, true, lt);
      if (b > 0) {
        panel(0, H - (b * H) / 2, W, H / 2, false, lt - 4);
        ctx.fillStyle = '#f2b84b';
        ctx.fillRect(0, H - (b * H) / 2 - 1, W, 2);
      }
    }
  }
  function embers(t) {
    const r = R(11);
    for (let i = 0; i < 60; i++) {
      const x = r() * W,
        sp = 20 + r() * 50,
        y = H - ((t * sp + r() * H) % H);
      ctx.fillStyle = `rgba(255,${(130 + r() * 90) | 0},50,${(0.7 * y) / H})`;
      ctx.fillRect(x + Math.sin(t + i) * 8, y, 2, 2);
    }
  }
  let vig = null; // ölçü dəyişənə qədər eyni keçid
  function vignette() {
    if (!vig || vig.W !== W || vig.H !== H) {
      const g = ctx.createRadialGradient(
        W / 2,
        H / 2,
        Math.min(W, H) * 0.35,
        W / 2,
        H / 2,
        Math.max(W, H) * 0.75
      );
      g.addColorStop(0, 'rgba(0,0,0,0)');
      g.addColorStop(1, 'rgba(0,0,0,.55)');
      vig = { W, H, g };
    }
    ctx.fillStyle = vig.g;
    ctx.fillRect(0, 0, W, H);
  }

  function render(t) {
    if (t < 19) {
      const k = ease(cl(t / 18.6));
      pano(lerp(0, camEnd, k), cl(t / 12) * 0.8, false, t);
    } else if (t < 27) {
      pano(camEnd, 0.8, false, t);
      factions(t);
    } else if (t < 33.5) {
      ctx.save();
      if (t < 33) ctx.translate((Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5);
      pano(camFlame, 0, true, t);
      warFX(t, camFlame);
      ctx.restore();
    } else {
      pano(camFlame, 0, true, t);
      warFX(t, camFlame);
      ctx.fillStyle = 'rgba(0,0,0,.62)';
      ctx.fillRect(0, 0, W, H);
      embers(t);
    }
    let fa = cl(1 - t / 1.2);
    for (const c of [19, 27, 33.5]) fa = Math.max(fa, 1 - Math.abs(t - c) / 0.45);
    if (t > DUR - 1) fa = Math.max(fa, t - (DUR - 1));
    if (fa > 0) {
      ctx.fillStyle = `rgba(0,0,0,${cl(fa)})`;
      ctx.fillRect(0, 0, W, H);
    }
    vignette();
  }

  /* audio */
  let ac = null,
    master = null,
    nb = null;
  function audioStart() {
    if (ac) {
      try {
        master.gain.cancelScheduledValues(ac.currentTime);
        master.gain.linearRampToValueAtTime(0.7, ac.currentTime + 2);
      } catch (e) {}
      return;
    }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain();
      master.gain.value = 0;
      master.connect(ac.destination);
      master.gain.linearRampToValueAtTime(0.7, ac.currentTime + 3);
      nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = nb.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const lp = ac.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 420;
      lp.connect(master);
      [55, 55.5, 82.4, 110.3].forEach((f, i) => {
        const o = ac.createOscillator();
        o.type = i > 2 ? 'triangle' : 'sawtooth';
        o.frequency.value = f;
        const g = ac.createGain();
        g.gain.value = i > 2 ? 0.03 : 0.05;
        o.connect(g).connect(lp);
        o.start();
      });
      const s = ac.createBufferSource();
      s.buffer = nb;
      s.loop = true;
      const bp = ac.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 600;
      bp.Q.value = 0.6;
      const wg = ac.createGain();
      wg.gain.value = 0.1;
      s.connect(bp).connect(wg).connect(master);
      s.start();
      const lfo = ac.createOscillator();
      lfo.frequency.value = 0.08;
      const lg = ac.createGain();
      lg.gain.value = 300;
      lfo.connect(lg).connect(bp.frequency);
      lfo.start();
    } catch (e) {
      ac = null;
    }
  }
  function noise(dur, f, v, t = 0) {
    if (!ac) return;
    const t1 = ac.currentTime + t,
      s = ac.createBufferSource();
    s.buffer = nb;
    const fl = ac.createBiquadFilter();
    fl.type = 'lowpass';
    fl.frequency.setValueAtTime(f, t1);
    fl.frequency.exponentialRampToValueAtTime(60, t1 + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(v, t1);
    g.gain.exponentialRampToValueAtTime(0.001, t1 + dur);
    s.connect(fl).connect(g).connect(master);
    s.start(t1, Math.random());
    s.stop(t1 + dur + 0.1);
  }
  function tone(f1, f2, dur, v, type = 'sine', t = 0) {
    if (!ac) return;
    const t1 = ac.currentTime + t,
      o = ac.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(f1, t1);
    o.frequency.exponentialRampToValueAtTime(f2, t1 + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(v, t1);
    g.gain.exponentialRampToValueAtTime(0.001, t1 + dur);
    o.connect(g).connect(master);
    o.start(t1);
    o.stop(t1 + dur + 0.1);
  }
  const boom = v => {
      noise(1.4, 900, 0.55 * v);
      tone(90, 30, 0.6, 0.5 * v);
    },
    kick = () => tone(130, 40, 0.25, 0.55);
  function chord() {
    if (!ac) return;
    const t1 = ac.currentTime,
      lp = ac.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1400;
    lp.connect(master);
    [110, 164.8, 220, 261.6, 329.6].forEach(f => {
      const o = ac.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = f;
      const g = ac.createGain();
      g.gain.setValueAtTime(0, t1);
      g.gain.linearRampToValueAtTime(0.05, t1 + 0.8);
      g.gain.exponentialRampToValueAtTime(0.001, t1 + 5);
      o.connect(g).connect(lp);
      o.start(t1);
      o.stop(t1 + 5.2);
    });
  }
  function buildEvents() {
    evs = [
      [19, () => boom(1)],
      [23, () => boom(1)]
    ];
    for (let t = 27; t < 33.4; t += 0.5) evs.push([t, kick]);
    for (const e of EXP) evs.push([e.t, () => noise(1, 700, 0.3)]);
    evs.push([
      33.6,
      () => {
        boom(1.6);
        chord();
      }
    ]);
    evs.sort((a, b) => a[0] - b[0]);
    evI = 0;
  }
  function audioQuiet() {
    if (!ac) return;
    try {
      master.gain.cancelScheduledValues(ac.currentTime);
      master.gain.setValueAtTime(master.gain.value, ac.currentTime);
      master.gain.linearRampToValueAtTime(0.25, ac.currentTime + 2);
    } catch (e) {}
  }
  function audioStop() {
    if (!ac) return;
    try {
      master.gain.cancelScheduledValues(ac.currentTime);
      master.gain.setValueAtTime(master.gain.value, ac.currentTime);
      master.gain.linearRampToValueAtTime(0, ac.currentTime + 0.6);
      const a = ac;
      setTimeout(() => {
        try {
          a.close();
        } catch (e) {}
      }, 800);
    } catch (e) {}
    ac = null;
  }

  function setCap(txt) {
    if (capEl.dataset.t === txt) return;
    capEl.dataset.t = txt;
    if (txt) {
      capEl.textContent = txt;
      capEl.classList.add('on');
    } else capEl.classList.remove('on');
  }
  const due = fpsGate();
  let covered = false; // üstündə tam örtən ekran (anqar, kampaniya) var
  function frame(now) {
    if (covered && mode === 'idle') {
      raf = 0;
      return;
    }
    raf = requestAnimationFrame(frame);
    if (!due(now)) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (mode === 'idle') {
      const t = now / 1000;
      pano(camFlame + Math.sin(t * 0.07) * 12, 0, false, t);
      vignette();
      return;
    }
    const t = (now - t0) / 1000;
    render(t);
    while (evI < evs.length && evs[evI][0] <= t) {
      try {
        evs[evI][1]();
      } catch (e) {}
      evI++;
    }
    const c = CAPS.find(c => t >= c[0] && t < c[1]);
    setCap(c ? c[2] : '');
    titleEl.classList.toggle('on', t >= 34 && t < DUR - 0.6);
    if (t >= DUR) finish();
  }
  function finish() {
    mode = 'idle';
    root.classList.remove('cine');
    skipEl.hidden = true;
    setCap('');
    titleEl.classList.remove('on');
    audioQuiet();
    const cb = onDone;
    onDone = null;
    cb && cb();
  }
  skipEl.addEventListener('click', finish);
  return {
    /** Kino oynayır (menyu musiqisi susur). */
    get playing() {
      return mode === 'play';
    },
    idle() {
      root.hidden = false;
      mode = 'idle';
      root.classList.remove('cine');
      skipEl.hidden = true;
      setCap('');
      titleEl.classList.remove('on');
      if (!raf && !covered) raf = requestAnimationFrame(frame);
    },
    /** Fon başqa ekranın altında qalanda çəkmə dayanır (görünmür, amma telefonu qızdırırdı). */
    cover(on) {
      covered = on;
      if (!on && !raf && !root.hidden) raf = requestAnimationFrame(frame);
    },
    play(cb) {
      onDone = cb;
      root.hidden = false;
      mode = 'play';
      t0 = performance.now();
      buildEvents();
      audioStart();
      skipEl.hidden = false;
      root.classList.add('cine');
      if (!raf) raf = requestAnimationFrame(frame);
    },
    stop() {
      cancelAnimationFrame(raf);
      raf = 0;
      root.hidden = true;
      audioStop();
    },
    _at(t) {
      cancelAnimationFrame(raf);
      raf = 0;
      mode = 'test';
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      render(t);
      const c = CAPS.find(c => t >= c[0] && t < c[1]);
      setCap(c ? c[2] : '');
      titleEl.classList.toggle('on', t >= 34);
    }
  };
})();
