/* Təlim (tutorial) ssenarisi. */

import { B, DIFF } from './data/rules.js';
import { S } from './state.js';
import { $, I, T, dist, expl, inb } from './core.js';
import { hasB } from './entities.js';
import { canPlace } from './production.js';
import { computeVis } from './vision.js';
import { btnEls, tab } from './ui.js';
import { center } from './input.js';
import { sfx } from './audio.js';
import { begin, endGame, theme } from './loop.js';
import imgBrief from '../assets/ui/officer/brief.webp';
import imgExplain from '../assets/ui/officer/explain.webp';
import imgSalute from '../assets/ui/officer/salute.webp';

// Leytenant Aysel-in pozaları (models/officer-advisor-dən): salam — ilk addım, izah — əl ilə göstərilən addımlar.
const POSE = { brief: imgBrief, explain: imgExplain, salute: imgSalute };
let typing = 0;
/** Mətni hərf-hərf yazır; teqlər (<b>, <br>) bütöv qalır. */
function typeText(el, html) {
  cancelAnimationFrame(typing);
  const parts = html.split(/(<[^>]+>)/),
    t0 = performance.now();
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    el.innerHTML = html;
    return;
  }
  const frame = now => {
    let n = Math.floor((now - t0) / 14),
      out = '';
    for (const s of parts) {
      if (s.startsWith('<')) out += s;
      else {
        out += s.slice(0, Math.max(0, n));
        n -= s.length;
      }
    }
    el.innerHTML = out;
    if (n < 0) typing = requestAnimationFrame(frame);
  };
  typing = requestAnimationFrame(frame);
}
// Panelin hündürlüyü: aşağı HUD bu qədər yuxarı qalxır (coach.css → --coachH).
let coachRO = null;
function watchCoach(c) {
  if (coachRO || !window.ResizeObserver) return;
  coachRO = new ResizeObserver(() => {
    $('game').style.setProperty('--coachH', c.hidden ? '0px' : c.offsetHeight + 'px');
  });
  coachRO.observe(c);
}
import { toScreen } from './view.js';

S.TUT_OUT = null;
export let TUT = null;
function tutSpot(type) {
  const hq = S.ents.find(e => e.team === 0 && e.type === 'hq' && !e.dead);
  if (!hq) return null;
  const d = B[type];
  let best = null,
    bd = 1e9;
  for (let y = hq.ty - 8; y <= hq.ty + 10; y++)
    for (let x = hq.tx - 10; x <= hq.tx + 10; x++) {
      if (!canPlace(0, type, x, y, 1)) continue;
      const dd = Math.hypot(x + d.w / 2 - hq.tx - 1.5, y + d.h / 2 - hq.ty - 1.5) + (x > hq.tx ? 2 : 0);
      if (dd < bd) {
        bd = dd;
        best = { x: (x + d.w / 2) * T, y: (y + d.h / 2) * T };
      }
    }
  return best;
}
function tutBuildStep(type, txt) {
  return {
    txt,
    hand: () => {
      if (S.placing) {
        const s = tutSpot(S.placing);
        return s ? { w: s } : null;
      }
      if (tab !== 'b') return { el: document.querySelector('#side .tabs [data-tab="b"]') };
      // Karta iki dəfə basılıbsa, başqa bina növbəni tutur: əvvəlcə onu yerləşdirmək lazımdır.
      const bq = S.P[0].bq;
      return { el: btnEls[bq ? bq.type : type] };
    },
    check: () => hasB(0, type)
  };
}
const TUT_STEPS = [
  {
    txt: 'Salam, komandir! Mən Leytenant <b>Aysel</b>. Sənə 3 dəqiqəyə döyüşməyi öyrədəcəyəm.<br>Xəritəni <b>barmaqla sürüşdür</b>, iki barmaqla yaxınlaşdır və uzaqlaşdır.',
    btn: 'Başlayaq'
  },
  {
    txt: 'Bu, sənin <b>Qərargah maşınındır</b>. Sərbəst döyüş onunla başlayır və bazanın yerini <b>özün seçirsən</b>: yerə toxun, maşın ora getsin. <b>Yaşıl xətt</b> tikinti sərhədini göstərir. Hazır olanda <b>Yerləşdir</b> düyməsinə bas.',
    init: () => {
      S.sel = S.ents.filter(e => !e.dead && e.team === 0 && e.type === 'mcv');
    },
    hand: () => {
      const b = document.querySelector('#selBtns [data-sa="deploy"]');
      if (b && b.offsetParent) return { el: b };
      const m = S.ents.find(e => !e.dead && e.team === 0 && e.type === 'mcv');
      return m ? { w: { x: m.x, y: m.y } } : null;
    },
    check: () => hasB(0, 'hq')
  },
  {
    txt: 'Bunlar sənin əsgərlərindir. Seçmək üçün <b>əsgərə toxun</b>, barmağını <b>basılı saxlayıb sürüşdür</b> (qutu ilə seçim) və ya sağdakı <b>Hamısı</b> düyməsinə bas.',
    hand: () => ({ el: $('aAll') }),
    check: () => S.sel.some(e => e.cat === 'u' && e.team === 0)
  },
  {
    txt: 'Seçilmiş əsgərin ətrafındakı <b>yumşaq yaşıl dairə</b> onun atəş məsafəsidir: düşmən bu dairəyə girəndə onu vurur. Müdafiə binasını yerləşdirəndə də onun dairəsi görünür.',
    btn: 'Anladım',
    hand: () => {
      const u = S.sel.find(e => e.cat === 'u' && e.team === 0 && !e.dead);
      return u ? { w: { x: u.x, y: u.y } } : null;
    }
  },
  {
    txt: 'Əla! İndi bayraqlı <b>B nöqtəsinə</b> toxun. Seçilmiş əsgərlər ora gedəcək.',
    hand: () => {
      const p = S.PTS.find(q => q.L === 'B');
      return p ? { w: { x: p.x, y: p.y } } : null;
    },
    check: () => {
      const p = S.PTS.find(q => q.L === 'B');
      return (
        p &&
        S.ents.some(e => !e.dead && e.team === 0 && e.cat === 'u' && e.type !== 'harv' && dist(e, p) < p.r)
      );
    },
    onFail: () => {
      if (!S.sel.length) return 'Əvvəlcə əsgərləri seç: sağdakı Hamısı düyməsinə bas.';
    }
  },
  {
    txt: 'Nöqtəni tutmaq üçün əsgərlər dairənin içində <b>bir neçə saniyə</b> dayanmalıdır. Tutulan nöqtə hər saniyə əlavə pul gətirir.',
    hand: () => {
      const p = S.PTS.find(q => q.L === 'B');
      return p ? { w: { x: p.x, y: p.y - 30 } } : null;
    },
    check: () => {
      const p = S.PTS.find(q => q.L === 'B');
      return p && p.own === 0;
    }
  },
  tutBuildStep(
    'power',
    'Nöqtə bizimdir! İndi baza quraq. Aşağıdakı <b>Külək stansiyası</b> kartına bas. Tikinti hazır olanda <b>yenidən bas</b> və Qərargahın yanında yer seç.'
  ),
  tutBuildStep(
    'refinery',
    'Stansiya enerji verir. İndi <b>Emal zavodu</b> tik: o, nefti pula çevirir və yanında pulsuz toplayıcı gəlir.'
  ),
  tutBuildStep('barracks', 'Pul axır! İndi əsgər hazırlamaq üçün <b>Kazarma</b> tik.'),
  {
    txt: 'Kazarma hazırdır. Aşağı paneldə soldakı <b>Ordu</b> bölməsini aç və <b>3 Əsgər</b> hazırla.',
    init: () => {
      TUT.r0 =
        S.ents.filter(e => !e.dead && e.team === 0 && e.type === 'rifle').length + S.P[0].q.barracks.length;
    },
    hand: () =>
      tab !== 'u' ? { el: document.querySelector('#side .tabs [data-tab="u"]') } : { el: btnEls.rifle },
    check: () => S.ents.filter(e => !e.dead && e.team === 0 && e.type === 'rifle').length >= TUT.r0 + 3
  },
  {
    txt: 'Ordunu <b>qrupa</b> yığaq. Sağdakı <b>Hamısı</b> düyməsinə bas, sonra kiçik xəritənin yanında çıxan <b>+ Qrup</b> panelinə toxun. Qrupun paneli onun bölmələrini, sayını və ümumi canını göstərir.',
    hand: () => {
      const add = document.querySelector('#groups .grp.add');
      return add ? { el: add } : { el: $('aAll') };
    },
    check: () => S.groups && S.groups.some(g => g.length)
  },
  {
    txt: 'Qrup hazırdır! Düşmən postu şimal-qərbdədir. Yuxarıdakı <b>qrup panelinə</b> toxun (bütün qrup seçilir), sonra <b>düşmən kazarmasına</b> toxun. <b>İki dəfə</b> toxunsan kamera qrupa gedir, <b>basıb saxlasan</b> qrup indiki seçimlə yenilənir.',
    hand: () => {
      const g = document.querySelector('#groups .grp:not(.add)');
      if (g && !g.classList.contains('on')) return { el: g };
      const arm = S.ents.filter(q => !q.dead && q.team === 0 && q.cat === 'u' && q.type !== 'harv').length;
      if (!g && S.sel.filter(q => q.cat === 'u').length < arm) return { el: $('aAll') };
      const e = S.ents.find(q => !q.dead && q.team === 1 && q.cat === 'b');
      return e ? { w: { x: e.x, y: e.y } } : null;
    },
    check: () => !S.ents.some(q => !q.dead && q.team === 1 && q.cat === 'b')
  }
];
export function tutStart() {
  S.wasTut = false;
  S.MS = null;
  S.CUSTOM = null;
  S.cine = null;
  $('cine').hidden = true;
  S.fac = ['green', 'iron'];
  S.D = DIFF[0];
  theme(0);
  begin(null, null, 'tut');
  $('facSub').textContent = 'Təlim';
  TUT = { i: -1, t: 0 };
  $('game').classList.add('tut');
  if (S.TUT_OUT)
    for (let y = S.TUT_OUT[1] - 4; y < S.TUT_OUT[1] + 8; y++)
      for (let x = S.TUT_OUT[0] - 4; x < S.TUT_OUT[0] + 9; x++) if (inb(x, y)) expl[I(x, y)] = 1;
  computeVis();
  tutNext();
}
export function tutNext() {
  TUT.i++;
  TUT.t = 0;
  const s = TUT_STEPS[TUT.i];
  if (!s) {
    tutEnd(true);
    return;
  }
  if (s.init) s.init();
  const c = $('coach'),
    first = c.hidden;
  watchCoach(c);
  c.hidden = false;
  $('game').style.setProperty('--coachH', c.offsetHeight + 'px');
  const im = c.querySelector('.cp img'),
    pose = TUT.i === 0 ? 'salute' : s.hand ? 'explain' : 'brief';
  if (im.dataset.p !== pose) {
    im.dataset.p = pose;
    im.src = POSE[pose];
    im.classList.remove('in');
    void im.offsetWidth;
    im.classList.add('in');
  }
  typeText($('coachTxt'), s.txt);
  $('coachDots').innerHTML = TUT_STEPS.map(
    (_, k) => `<i class="${k < TUT.i ? 'done' : k === TUT.i ? 'on' : ''}"></i>`
  ).join('');
  const nb = $('coachNext');
  nb.hidden = !s.btn;
  nb.textContent = s.btn || '';
  $('coachWait').hidden = !!s.btn;
  if (first) {
    c.style.animation = 'none';
    void c.offsetWidth;
    c.style.animation = '';
  }
  if (TUT.i) sfx('ready');
}
export function tutEnd(done) {
  if (!TUT) return;
  TUT = null;
  cancelAnimationFrame(typing);
  $('coach').hidden = true;
  $('game').style.setProperty('--coachH', '0px');
  $('hand').hidden = true;
  $('game').classList.remove('tut');
  document.querySelectorAll('.tutHi').forEach(e => e.classList.remove('tutHi'));
  try {
    localStorage.setItem('neft-tut', '1');
  } catch (e) {}
  if (done) endGame(true, 'Təlim tamamlandı!');
}
export function tutTick(dt) {
  if (!TUT || S.over) return;
  const s = TUT_STEPS[TUT.i];
  if (!s) return;
  TUT.t += dt;
  if (s.check && s.check()) {
    tutNext();
    return;
  }
  const h = $('hand');
  document.querySelectorAll('.tutHi').forEach(e => e.classList.remove('tutHi'));
  const tg = s.hand && s.hand();
  if (!tg) {
    h.hidden = true;
    return;
  }
  let x, y;
  const vr = $('view').getBoundingClientRect();
  if (tg.el) {
    if (tg.el.offsetParent === null) {
      h.hidden = true;
      return;
    }
    const r = tg.el.getBoundingClientRect();
    x = r.left + r.width / 2 - vr.left;
    y = r.top + r.height * 0.55 - vr.top;
    tg.el.classList.add('tutHi');
  } else {
    ({ x, y } = toScreen(tg.w.x, tg.w.y));
    const sm = S.VH < 520,
      key = Math.round(tg.w.x / 64) + ',' + Math.round(tg.w.y / 64);
    if (
      (x < 90 ||
        x > S.VW - 90 ||
        y < (sm ? 120 : 170) ||
        y > S.VH - (sm ? 95 : 120) - $('coach').offsetHeight) &&
      TUT.cKey !== key
    ) {
      TUT.cKey = key;
      center(tg.w.x, tg.w.y + (sm ? 10 : 20));
      ({ x, y } = toScreen(tg.w.x, tg.w.y));
    }
  }
  h.hidden = false;
  h.style.left = x + 'px';
  h.style.top = y + 'px';
}
