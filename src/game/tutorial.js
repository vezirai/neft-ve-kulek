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
import officer from '../assets/ui/officer/brief.webp';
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
      const pl = S.P[0];
      if (S.placing === type) {
        const s = tutSpot(type);
        return s ? { w: s } : null;
      }
      if (tab !== 'b') return { el: document.querySelector('#side .tabs [data-tab="b"]') };
      return { el: btnEls[type] };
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
    txt: 'Bunlar sənin əsgərlərindir. Seçmək üçün <b>əsgərə toxun</b>, barmağını <b>basılı saxlayıb sürüşdür</b> (qutu ilə seçim) və ya sağdakı <b>Hamısı</b> düyməsinə bas.',
    hand: () => ({ el: $('aAll') }),
    check: () => S.sel.some(e => e.cat === 'u' && e.team === 0)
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
    txt: 'Düşmən postu şimal-qərbdədir. Sağdakı <b>Hamısı</b> düyməsinə bas, sonra <b>düşmən kazarmasına</b> toxun. Bütün ordu hücuma keçəcək!',
    hand: () => {
      const arm = S.ents.filter(q => !q.dead && q.team === 0 && q.cat === 'u' && q.type !== 'harv').length;
      if (S.sel.filter(q => q.cat === 'u').length < arm) return { el: $('aAll') };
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
  const c = $('coach');
  const im = c.querySelector('.cp img');
  if (!im.src) im.src = officer; // Leytenant Aysel (models/officer-advisor-dən)
  c.hidden = false;
  $('coachTxt').innerHTML = s.txt;
  $('coachStep').textContent = 'Addım ' + (TUT.i + 1) + ' / ' + TUT_STEPS.length;
  const nb = $('coachNext');
  nb.hidden = !s.btn;
  nb.textContent = s.btn || '';
  c.style.animation = 'none';
  void c.offsetWidth;
  c.style.animation = '';
  if (TUT.i) sfx('ready');
}
export function tutEnd(done) {
  if (!TUT) return;
  TUT = null;
  $('coach').hidden = true;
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
    if ((x < 90 || x > S.VW - 90 || y < (sm ? 120 : 170) || y > S.VH - (sm ? 95 : 120)) && TUT.cKey !== key) {
      TUT.cKey = key;
      center(tg.w.x, tg.w.y + (sm ? 10 : 20));
      ({ x, y } = toScreen(tg.w.x, tg.w.y));
    }
  }
  h.hidden = false;
  h.style.left = x + 'px';
  h.style.top = y + 'px';
}
