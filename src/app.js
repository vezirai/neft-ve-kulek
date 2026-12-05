/* Menyular, kampaniya xəritəsi, parametrlər və xəritə redaktoru */
{
  const $ = id => document.getElementById(id);
  let diff = 1,
    faction = 0;
  const show = id => {
    for (const k of ['titleScr', 'menuScr', 'skScr', 'setScr', 'campScr', 'edScr']) $(k).hidden = k !== id;
  };
  document.querySelectorAll('.fac button').forEach(
    b =>
      (b.onclick = () => {
        faction = +b.dataset.f;
        document.querySelectorAll('.fac button').forEach(x => {
          x.classList.toggle('on', x === b);
          x.setAttribute('aria-checked', x === b);
        });
      })
  );
  document.querySelectorAll('.diff button').forEach(
    b =>
      (b.onclick = () => {
        diff = +b.dataset.d;
        document.querySelectorAll('.diff button').forEach(x => x.classList.toggle('on', x === b));
      })
  );
  Intro.idle();
  const TIPS = [
    'Raketçilər tanklara və dronlara qarşı ən yaxşı seçimdir.',
    'Düşmən toplayıcısını partlatsan, yükünün yarısı sənin olur.',
    'Qərargah dağılsa, Texnika zavodunda Səyyar qərargah hazırla.',
    'Göz düyməsi ilə panelləri gizlədib xəritəni tam ekranda gör.',
    'Freqatlar sahildəki binaları dənizdən bombalaya bilir.',
    'Enerji çatmayanda istehsal yarıya düşür: stansiyaları unutma.',
    'Mina görünməzdir: düşmənin gəldiyi yola qoy.'
  ];
  function menuInfo() {
    Game.setFac(Meta.save.fac || 0);
    Meta.show();
  }
  Meta.init();
  function toMenu() {
    show('menuScr');
    menuInfo();
    let seen = 1;
    try {
      seen = localStorage.getItem('neft-tut') || localStorage.getItem('neft-tut-ask');
    } catch (e) {}
    if (!seen && !document.getElementById('tutAsk')) {
      try {
        localStorage.setItem('neft-tut-ask', '1');
      } catch (e) {}
      const d = document.createElement('div');
      d.id = 'tutAsk';
      d.innerHTML =
        '<div class="card"><div class="cp">' +
        document.querySelector('#coach .cp').innerHTML +
        '</div><div><h2>İlk dəfə oynayırsan?</h2><p>Leytenant Aysel 3 dəqiqəyə sənə hər şeyi öyrədəcək: nöqtə tutmaq, baza qurmaq, ordu və hücum.</p></div><div class="row"><button class="pri" id="taGo">Təlimə başla</button><button class="sec" id="taNo">Sonra</button></div></div>';
      document.body.appendChild(d);
      $('taGo').onclick = () => {
        d.remove();
        show('');
        Intro.stop();
        Game.startTutorial();
      };
      $('taNo').onclick = () => d.remove();
    }
  }
  $('bTut').onclick = () => {
    show('');
    Intro.stop();
    Game.startTutorial();
  };
  $('tapStart').onclick = () => toMenu();
  $('titleScr').addEventListener('click', e => {
    if (e.target === $('titleScr')) toMenu();
  });
  $('bReplay').onclick = () => {
    show('');
    Intro.play(() => toMenu());
  };
  let mapSel = 'rand';
  function buildMaps() {
    const box = $('skMaps');
    if (box.children.length) return;
    const L = [{ id: 'rand', n: 'Təsadüfi', d: 'Hər döyüşdə fərqli xəritə.' }, ...Game.MAPS];
    for (const m of L) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'mcard' + (m.id === mapSel ? ' on' : '');
      b.dataset.m = m.id;
      b.setAttribute('role', 'radio');
      b.innerHTML =
        (m.id === 'rand'
          ? '<span class="rnd">?</span>'
          : '<img alt="" src="' + Game.mapPreview(m.id) + '">') +
        '<b></b><small></small>' +
        (m.nav ? '<i>⚓ Dəniz döyüşü</i>' : '');
      b.querySelector('b').textContent = m.n;
      b.querySelector('small').textContent = m.d;
      b.onclick = () => {
        mapSel = m.id;
        box.querySelectorAll('.mcard').forEach(x => x.classList.toggle('on', x === b));
      };
      box.appendChild(b);
    }
  }
  $('bSk').onclick = () => {
    show('skScr');
    buildMaps();
    {
      const fb = document.querySelector('.fac button[data-f="' + (Meta.save.fac || 0) + '"]');
      if (fb) fb.click();
    }
    const o = $('skMap').options;
    for (let i = 1; i < 4; i++) {
      let ok = false;
      try {
        ok = !!localStorage.getItem('neft-map-' + i);
      } catch (e) {}
      o[i].disabled = !ok;
      o[i].textContent = 'Redaktor: yer ' + i + (ok ? '' : ' (boş)');
    }
  };
  $('bSet').onclick = () => show('setScr');
  document.querySelectorAll('[data-back]').forEach(b => (b.onclick = () => toMenu()));
  $('bStart').onclick = () => {
    const v = $('skMap').value;
    let map = null;
    if (v !== 'rand') {
      try {
        map = JSON.parse(localStorage.getItem('neft-map-' + v));
      } catch (e) {}
    }
    Meta.setFac(faction);
    show('');
    Intro.stop();
    if (map && map.t) Game.startCustom(map, diff, faction);
    else Game.start(diff, faction, mapSel);
  };
  let SET = { mus: 70, sfx: 100, vo: 100, fxq: 1, hints: 1 };
  try {
    Object.assign(SET, JSON.parse(localStorage.getItem('neft-set') || '{}'));
  } catch (e) {}
  function applySet() {
    Game.setOpts({
      mus: SET.mus / 100,
      sfx: SET.sfx / 100,
      vo: SET.vo / 100,
      fxq: SET.fxq,
      hints: SET.hints
    });
    $('vMus').value = SET.mus;
    $('oMus').textContent = SET.mus;
    $('vSfx').value = SET.sfx;
    $('oSfx').textContent = SET.sfx;
    $('vVo').value = SET.vo;
    $('oVo').textContent = SET.vo;
    document.querySelectorAll('#fxQ button').forEach(b => b.classList.toggle('on', +b.dataset.v === SET.fxq));
    document
      .querySelectorAll('#hintQ button')
      .forEach(b => b.classList.toggle('on', +b.dataset.v === SET.hints));
    try {
      localStorage.setItem('neft-set', JSON.stringify(SET));
    } catch (e) {}
  }
  $('vMus').oninput = e => {
    SET.mus = +e.target.value;
    applySet();
  };
  $('vSfx').oninput = e => {
    SET.sfx = +e.target.value;
    applySet();
  };
  $('vVo').oninput = e => {
    SET.vo = +e.target.value;
    applySet();
  };
  document.querySelectorAll('#fxQ button').forEach(
    b =>
      (b.onclick = () => {
        SET.fxq = +b.dataset.v;
        applySet();
      })
  );
  document.querySelectorAll('#hintQ button').forEach(
    b =>
      (b.onclick = () => {
        SET.hints = +b.dataset.v;
        applySet();
      })
  );
  let rstT = 0;
  $('resetProg').onclick = () => {
    if (Date.now() - rstT < 3000) {
      try {
        localStorage.removeItem('neft-camp');
        localStorage.removeItem('neft-camp-iron');
      } catch (e) {}
      $('resetProg').textContent = 'Sıfırlandı';
      $('setMsg').textContent = 'Hər iki kampaniya başdan başlayacaq.';
    } else {
      rstT = Date.now();
      $('resetProg').textContent = 'Əminsən? Yenə bas';
    }
  };
  applySet();
  let side = 'green';
  const LS = () => (side === 'iron' ? Game.IRON : Game.MISSIONS);
  const cv = $('campMap'),
    cx = cv.getContext('2d');
  let csel = 0,
    craf = 0;
  const prog = () => {
    try {
      return (
        JSON.parse(localStorage.getItem(side === 'iron' ? 'neft-camp-iron' : 'neft-camp') || '{}').done || []
      );
    } catch (e) {
      return [];
    }
  };
  const LAND = [
    [0, 0],
    [0.55, 0],
    [0.57, 0.16],
    [0.6, 0.27],
    [0.68, 0.34],
    [0.8, 0.36],
    [0.9, 0.39],
    [0.97, 0.44],
    [0.92, 0.5],
    [0.8, 0.53],
    [0.7, 0.55],
    [0.65, 0.62],
    [0.6, 0.66],
    [0.56, 0.73],
    [0.5, 0.86],
    [0.47, 1],
    [0, 1]
  ];
  const CITY = [
    ['Sumqayıt', 0.56, 0.2],
    ['Bakı', 0.66, 0.6],
    ['Şamaxı', 0.18, 0.28],
    ['Qobustan', 0.46, 0.8],
    ['Mərdəkan', 0.86, 0.46],
    ['Neft Daşları', 0.95, 0.66]
  ];
  function nodes() {
    const r = cv.getBoundingClientRect();
    return LS().map((m, i) => ({ i, x: m.pos[0] * r.width, y: m.pos[1] * r.height }));
  }
  function drawCamp(now) {
    craf = requestAnimationFrame(drawCamp);
    const r = cv.getBoundingClientRect(),
      d = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== Math.round(r.width * d)) {
      cv.width = Math.round(r.width * d);
      cv.height = Math.round(r.height * d);
    }
    const W = r.width,
      H = r.height,
      t = now / 1000;
    cx.setTransform(d, 0, 0, d, 0, 0);
    let g = cx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, '#0d2a3d');
    g.addColorStop(1, '#071722');
    cx.fillStyle = g;
    cx.fillRect(0, 0, W, H);
    cx.strokeStyle = 'rgba(120,180,210,.07)';
    cx.lineWidth = 1;
    for (let x = 0; x < W; x += 40) {
      cx.beginPath();
      cx.moveTo(x, 0);
      cx.lineTo(x, H);
      cx.stroke();
    }
    for (let y = 0; y < H; y += 40) {
      cx.beginPath();
      cx.moveTo(0, y);
      cx.lineTo(W, y);
      cx.stroke();
    }
    for (let k = 0; k < 3; k++) {
      cx.strokeStyle = `rgba(140,200,230,${0.12 - k * 0.03})`;
      cx.lineWidth = 1.5;
      cx.beginPath();
      LAND.forEach(([a, b], i) => {
        const x = a * W + k * 9,
          y = b * H;
        i ? cx.lineTo(x, y) : cx.moveTo(x, y);
      });
      cx.stroke();
    }
    g = cx.createLinearGradient(0, 0, W * 0.6, H);
    g.addColorStop(0, '#5d5236');
    g.addColorStop(1, '#3e3a28');
    cx.fillStyle = g;
    cx.beginPath();
    LAND.forEach(([a, b], i) => (i ? cx.lineTo(a * W, b * H) : cx.moveTo(a * W, b * H)));
    cx.closePath();
    cx.fill();
    cx.strokeStyle = '#d8c38c';
    cx.lineWidth = 2;
    cx.stroke();
    cx.fillStyle = 'rgba(120,100,70,.5)';
    for (const [a, b, s] of [
      [0.2, 0.5, 0.12],
      [0.3, 0.15, 0.08],
      [0.4, 0.6, 0.1]
    ]) {
      cx.beginPath();
      cx.ellipse(a * W, b * H, s * W, s * H * 0.5, 0.3, 0, 7);
      cx.fill();
    }
    cx.font = '600 12px "Nunito Sans",sans-serif';
    cx.textAlign = 'center';
    if (W > 560)
      for (const [n, a, b] of CITY) {
        cx.fillStyle = 'rgba(230,220,200,.5)';
        cx.fillText(n, Math.min(W - 40, a * W), b * H + 30);
      }
    cx.font = 'italic 600 15px "Barlow Condensed",sans-serif';
    cx.fillStyle = 'rgba(160,210,235,.45)';
    cx.fillText('X Ə Z Ə R   D Ə N İ Z İ', W * 0.86, H * 0.85);
    const N = nodes(),
      done = prog(),
      un = Math.min(LS().length - 1, done.length);
    cx.setLineDash([6, 7]);
    cx.lineWidth = 2.5;
    for (let i = 1; i < N.length; i++) {
      cx.strokeStyle =
        i <= un
          ? side === 'iron'
            ? 'rgba(255,106,61,.85)'
            : 'rgba(47,210,154,.8)'
          : 'rgba(255,255,255,.18)';
      cx.beginPath();
      cx.moveTo(N[i - 1].x, N[i - 1].y);
      cx.lineTo(N[i].x, N[i].y);
      cx.stroke();
    }
    cx.setLineDash([]);
    for (const n of N) {
      const ok = done.includes(n.i),
        open = n.i <= un,
        cur = n.i === csel;
      if (cur) {
        cx.strokeStyle = 'rgba(242,184,75,.9)';
        cx.lineWidth = 2;
        cx.beginPath();
        cx.arc(n.x, n.y, 18 + Math.sin(t * 4) * 3, 0, 7);
        cx.stroke();
      }
      cx.fillStyle = ok ? (side === 'iron' ? '#ff6a3d' : '#2fd29a') : open ? '#f2b84b' : '#3a4651';
      cx.beginPath();
      cx.arc(n.x, n.y, 13, 0, 7);
      cx.fill();
      cx.strokeStyle = '#071722';
      cx.lineWidth = 3;
      cx.stroke();
      cx.fillStyle = ok || open ? '#071722' : '#8a97a0';
      cx.font = '800 14px "Barlow Condensed",sans-serif';
      cx.textBaseline = 'middle';
      cx.fillText(ok ? '✓' : String(n.i + 1), n.x, n.y + 1);
      cx.textBaseline = 'alphabetic';
      cx.font = '700 14px "Barlow Condensed",sans-serif';
      cx.fillStyle = open ? '#fff' : '#7d8a93';
      const tw = cx.measureText(LS()[n.i].name).width / 2 + 6;
      cx.fillText(LS()[n.i].name, Math.max(tw, Math.min(W - tw, n.x)), n.y - 20);
    }
  }
  function selCamp(i) {
    const done = prog(),
      un = Math.min(LS().length - 1, done.length);
    csel = Math.max(0, Math.min(i, LS().length - 1));
    const m = LS()[csel],
      open = csel <= un;
    $('cNum').textContent =
      'Missiya ' + (csel + 1) + ' / ' + LS().length + (done.includes(csel) ? ' · tamamlanıb' : '');
    $('cName').textContent = m.name;
    const wx = m.weather || {};
    $('cTag').textContent =
      m.tag +
      (wx.night ? ' · gecə' : wx.rain ? ' · yağış' : wx.sand ? ' · qum fırtınası' : '') +
      ' · ' +
      ['asan', 'normal', 'çətin'][m.diff];
    $('cBrief').textContent = m.brief;
    const ul = $('cObj');
    ul.innerHTML = '';
    for (const o of m.obj) {
      const li = document.createElement('li');
      li.textContent = o.txt;
      ul.appendChild(li);
    }
    if (m.limit) {
      const li = document.createElement('li');
      li.textContent = 'Vaxt həddi: ' + Math.round(m.limit / 60) + ' dəqiqə';
      ul.appendChild(li);
    }
    $('cStart').disabled = !open;
    $('cStart').textContent = open ? 'Missiyaya başla' : 'Əvvəlki missiyanı keç';
    $('cProg').textContent = done.length + ' / ' + LS().length + ' missiya tamamlanıb';
  }
  function showCamp(i) {
    $('menuScr').hidden = true;
    $('campScr').hidden = false;
    const done = prog();
    selCamp(i ?? Math.min(LS().length - 1, done.length));
    cancelAnimationFrame(craf);
    craf = requestAnimationFrame(drawCamp);
  }
  function hideCamp() {
    $('campScr').hidden = true;
    cancelAnimationFrame(craf);
  }
  cv.addEventListener('click', e => {
    const r = cv.getBoundingClientRect(),
      x = e.clientX - r.left,
      y = e.clientY - r.top;
    let b = null,
      bd = 34;
    for (const n of nodes()) {
      const d = Math.hypot(n.x - x, n.y - y);
      if (d < bd) {
        bd = d;
        b = n;
      }
    }
    if (b) selCamp(b.i);
  });
  $('bCamp').onclick = () => showCamp();
  $('cBack').onclick = () => {
    hideCamp();
    toMenu();
  };
  $('cStart').onclick = () => {
    hideCamp();
    Intro.stop();
    Game.startMission(csel, side);
  };
  function setSide(sd) {
    side = sd;
    document.querySelectorAll('.ctabs button').forEach(b => b.classList.toggle('on', b.dataset.side === sd));
    $('campScr').dataset.side = sd;
  }
  document.querySelectorAll('.ctabs button').forEach(
    b =>
      (b.onclick = () => {
        setSide(b.dataset.side);
        const d = prog();
        selCamp(Math.min(LS().length - 1, d.length));
      })
  );
  $('rotOk').onclick = () => $('game').classList.add('pok');
  /* ---------- map editor ---------- */
  const EW = 64,
    EH = 48,
    ed = {
      t: new Uint8Array(EW * EH),
      r: new Uint8Array(EW * EH),
      pb: [48, 36],
      eb: [9, 7],
      tool: '2',
      b: 2
    },
    ecv = $('edCv'),
    ex = ecv.getContext('2d');
  let eview = { s: 1, ox: 0, oy: 0 };
  function edFrom(d) {
    for (let i = 0; i < EW * EH; i++) {
      ed.t[i] = +d.t[i] || 0;
      ed.r[i] = +d.r[i] || 0;
    }
    ed.pb = [...d.pb];
    ed.eb = [...d.eb];
    edDraw();
  }
  function edData() {
    return { t: Array.from(ed.t).join(''), r: Array.from(ed.r).join(''), pb: ed.pb, eb: ed.eb };
  }
  const TCOL = ['#b49a64', '#dcc690', '#2f7aa3', '#7f7262'];
  function edDraw() {
    const r = ecv.getBoundingClientRect(),
      d = Math.min(2, devicePixelRatio || 1);
    if (!r.width) return;
    ecv.width = Math.round(r.width * d);
    ecv.height = Math.round(r.height * d);
    ex.setTransform(d, 0, 0, d, 0, 0);
    ex.fillStyle = '#05070a';
    ex.fillRect(0, 0, r.width, r.height);
    const s = Math.min(r.width / EW, r.height / EH),
      ox = (r.width - EW * s) / 2,
      oy = (r.height - EH * s) / 2;
    eview = { s, ox, oy };
    for (let y = 0; y < EH; y++)
      for (let x = 0; x < EW; x++) {
        const i = y * EW + x;
        ex.fillStyle = TCOL[ed.t[i]];
        ex.fillRect(ox + x * s, oy + y * s, s + 0.5, s + 0.5);
      }
    ex.fillStyle = 'rgba(255,255,255,.1)';
    for (let y = 0; y < EH; y++)
      for (let x = 0; x < EW; x++) {
        const i = y * EW + x;
        if (ed.t[i] === 3) {
          ex.beginPath();
          ex.arc(ox + x * s + s * 0.4, oy + y * s + s * 0.35, s * 0.25, 0, 7);
          ex.fill();
        }
      }
    for (let i = 0; i < EW * EH; i++)
      if (ed.r[i]) {
        const x = i % EW,
          y = (i / EW) | 0;
        ex.fillStyle = '#17121a';
        ex.beginPath();
        ex.arc(ox + x * s + s / 2, oy + y * s + s / 2, s * (0.2 + ed.r[i] * 0.08), 0, 7);
        ex.fill();
      }
    ex.strokeStyle = 'rgba(0,0,0,.12)';
    ex.lineWidth = 1;
    for (let x = 0; x <= EW; x += 8) {
      ex.beginPath();
      ex.moveTo(ox + x * s, oy);
      ex.lineTo(ox + x * s, oy + EH * s);
      ex.stroke();
    }
    for (let y = 0; y <= EH; y += 8) {
      ex.beginPath();
      ex.moveTo(ox, oy + y * s);
      ex.lineTo(ox + EW * s, oy + y * s);
      ex.stroke();
    }
    for (const [b, c, l] of [
      [ed.pb, '#2fd29a', 'Sən'],
      [ed.eb, '#e4532f', 'Düşmən']
    ]) {
      ex.fillStyle = c + 'aa';
      ex.fillRect(ox + b[0] * s, oy + b[1] * s, 7 * s, 6 * s);
      ex.strokeStyle = c;
      ex.lineWidth = 2;
      ex.strokeRect(ox + b[0] * s, oy + b[1] * s, 7 * s, 6 * s);
      ex.fillStyle = '#fff';
      ex.font = `800 ${Math.max(11, s * 1.6)}px "Barlow Condensed",sans-serif`;
      ex.textAlign = 'center';
      ex.textBaseline = 'middle';
      ex.fillText(l, ox + (b[0] + 3.5) * s, oy + (b[1] + 3) * s);
    }
  }
  function edPaint(e) {
    const r = ecv.getBoundingClientRect(),
      x = Math.floor((e.clientX - r.left - eview.ox) / eview.s),
      y = Math.floor((e.clientY - r.top - eview.oy) / eview.s);
    if (x < 0 || y < 0 || x >= EW || y >= EH) return;
    const t = ed.tool;
    if (t === 'pb' || t === 'eb') {
      ed[t] = [Math.max(1, Math.min(EW - 8, x - 3)), Math.max(1, Math.min(EH - 8, y - 3))];
      edDraw();
      return;
    }
    const rad = ed.b - 1;
    for (let yy = y - rad; yy <= y + rad; yy++)
      for (let xx = x - rad; xx <= x + rad; xx++) {
        if (xx < 0 || yy < 0 || xx >= EW || yy >= EH || Math.hypot(xx - x, yy - y) > rad + 0.5) continue;
        const i = yy * EW + xx;
        if (t === 'oil') {
          if (ed.t[i] >= 2) ed.t[i] = 0;
          ed.r[i] = Math.max(ed.r[i], Math.max(1, 4 - Math.round(Math.hypot(xx - x, yy - y))));
        } else if (t === 'erase') {
          ed.t[i] = 0;
          ed.r[i] = 0;
        } else {
          ed.t[i] = +t;
          if (+t >= 2) ed.r[i] = 0;
        }
      }
    edDraw();
  }
  let edDown = false;
  ecv.addEventListener('pointerdown', e => {
    edDown = true;
    try {
      ecv.setPointerCapture(e.pointerId);
    } catch (_) {}
    edPaint(e);
  });
  ecv.addEventListener('pointermove', e => {
    if (edDown) edPaint(e);
  });
  addEventListener('pointerup', () => (edDown = false));
  document.querySelectorAll('.tools button').forEach(
    b =>
      (b.onclick = () => {
        ed.tool = b.dataset.tool;
        document.querySelectorAll('.tools button').forEach(x => x.classList.toggle('on', x === b));
      })
  );
  document.querySelectorAll('.brush button').forEach(
    b =>
      (b.onclick = () => {
        ed.b = +b.dataset.b;
        document.querySelectorAll('.brush button').forEach(x => x.classList.toggle('on', x === b));
      })
  );
  const edMsg = m => {
    $('edMsg').textContent = m;
  };
  $('edRand').onclick = () => {
    edFrom(Game.genMapData());
    edMsg('Yeni təsadüfi xəritə yaradıldı.');
  };
  $('edClear').onclick = () => {
    ed.t.fill(0);
    ed.r.fill(0);
    for (let y = 0; y < EH; y++) for (let x = 57; x < EW; x++) ed.t[y * EW + x] = 2;
    ed.pb = [48, 36];
    ed.eb = [9, 7];
    edDraw();
    edMsg('Boş xəritə: yalnız sahil qaldı.');
  };
  $('edSave').onclick = () => {
    try {
      localStorage.setItem('neft-map-' + $('edSlot').value, JSON.stringify(edData()));
      edMsg('Xəritə yer ' + $('edSlot').value + '-də saxlanıldı.');
    } catch (e) {
      edMsg('Saxlamaq alınmadı: brauzer yaddaşı bağlıdır.');
    }
  };
  $('edLoad').onclick = () => {
    try {
      const d = JSON.parse(localStorage.getItem('neft-map-' + $('edSlot').value));
      if (d && d.t) {
        edFrom(d);
        edMsg('Yer ' + $('edSlot').value + ' yükləndi.');
      } else edMsg('Bu yerdə xəritə yoxdur.');
    } catch (e) {
      edMsg('Yükləmək alınmadı.');
    }
  };
  const rle = s => s.replace(/(.)\1*/g, m => m[0] + (m.length > 1 ? m.length : '') + '.'),
    unrle = s =>
      s
        .split('.')
        .filter(Boolean)
        .map(p => p[0].repeat(+p.slice(1) || 1))
        .join('');
  $('edCode').onclick = () => {
    const d = edData();
    $('edTxt').value = btoa(JSON.stringify({ t: rle(d.t), r: rle(d.r), pb: d.pb, eb: d.eb }));
    $('edCodeBox').hidden = false;
  };
  $('edClose').onclick = () => {
    $('edCodeBox').hidden = true;
  };
  $('edCopy').onclick = () => {
    try {
      navigator.clipboard.writeText($('edTxt').value).then(
        () => edMsg('Kod kopyalandı.'),
        () => edMsg('Kopyalamaq alınmadı: mətni əl ilə seç.')
      );
    } catch (e) {
      edMsg('Kopyalamaq alınmadı: mətni əl ilə seç.');
    }
    $('edCodeBox').hidden = true;
  };
  $('edApply').onclick = () => {
    try {
      const o = JSON.parse(atob($('edTxt').value.trim()));
      const d = { t: unrle(o.t), r: unrle(o.r), pb: o.pb, eb: o.eb };
      if (d.t.length !== EW * EH) throw 0;
      edFrom(d);
      edMsg('Kod tətbiq olundu.');
      $('edCodeBox').hidden = true;
    } catch (e) {
      edMsg('Kod yanlışdır.');
    }
  };
  $('edPlay').onclick = () => {
    $('edScr').hidden = true;
    Intro.stop();
    Game.startCustom(edData(), diff, faction);
  };
  $('edBack').onclick = () => {
    $('edScr').hidden = true;
    toMenu();
  };
  $('bEd').onclick = () => {
    $('menuScr').hidden = true;
    $('edScr').hidden = false;
    if (!ed.t.some(v => v)) edFrom(Game.genMapData());
    else edDraw();
  };
  new ResizeObserver(() => {
    if (!$('edScr').hidden) edDraw();
  }).observe(ecv);
  Game.onCampaign = (i, sd) => {
    Intro.idle();
    if (sd) setSide(sd);
    showCamp(i);
  };
  Game.onExit = () => {
    Intro.idle();
    toMenu();
  };
}
