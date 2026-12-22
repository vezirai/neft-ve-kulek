/* İnterfeys: panellər, düymələr, bildirişlər. */

import { B, LIST, SUPT, TUPC, TUPT, U, UT } from './data/rules.js';
import * as Voice from './voice.js';
import { S } from './state.js';
import { $, CAP, ROM, T, armOf, byId, col, fmt, hqInc, nameOf, popCap, popOf, popUsed } from './core.js';
import { moveGroup } from './pathfinding.js';
import { cargoText, disembark } from './units.js';
import { toScreen } from './view.js';
import { hasB, reqName, reqOk } from './entities.js';
import { deployMCV, sellB } from './ai.js';
import { drawBuilding, drawUnit } from './draw.js';
import { drawIconSprite, wantSprite, whenSprites } from './sprites.js';
import { SKIN_MODEL } from './data/skins.js';
import { audioInit, sfx } from './audio.js';
import { small } from './loop.js';

const BTN = () => {
  const L = LIST[S.fac[0]];
  if (!S.SKM || !S.META || !S.META.deck) return L;
  return { b: L.b, u: L.u.filter(k => k === 'harv' || k === 'mcv' || S.META.deck.includes(k)) };
};
/**
 * Yalnız bölmə hazırlamaq üçün olan bina (Helikopter meydançası, Tərsanə): hazırladığı bölmələrdən heç biri
 * dəstədə yoxdursa, tikmək pulu boşa xərcləmək olardı. Belə halda { n: bölmənin adı, own: anqarda açılıbmı }, yoxsa null.
 * Başqa binalar üçün lazım olanlara (Kazarma, Texnika zavodu) aid deyil.
 */
function deckLock(k) {
  if (!B[k] || !S.SKM || !S.META || !S.META.deck || Object.values(B).some(b => b.req.includes(k)))
    return null;
  const us = LIST[S.fac[0]].u.filter(u => U[u].from === k);
  if (!us.length || us.some(u => S.META.deck.includes(u))) return null;
  const have = us.find(u => S.META.lv && S.META.lv[u]);
  return { n: U[have || us[0]].n, own: !!have };
}
export let btnEls = {};
export let tab = 'b';
/**
 * Bölmə/bina ikonu. Render olunmuş sprite varsa o çəkilir; atlas hələ yüklənməyibsə əvvəlcə prosedur rəsm
 * göstərilir və atlaslar gələndə ikon yenidən çəkilir (kanvas o vaxta başqa ikona keçməyibsə).
 */
export function drawIcon(cn, k) {
  cn.dataset.icon = k;
  // Ekranda ən çox ~130 CSS pikseli; telefonların yüksək sıxlığı üçün daxili ölçü 2x.
  if (cn.width < 192) cn.width = cn.height = 192;
  if (drawIconSprite(cn, k)) return;
  // Görünüş modeli: atlas gələnə qədər adi bölmənin şəkli.
  const sk = SKIN_MODEL[k];
  drawIconFlat(cn, sk ? sk.unit : k);
  (sk ? wantSprite(k) : whenSprites(() => {})).then(() => {
    if (cn.dataset.icon === k) drawIconSprite(cn, k);
  });
}
function drawIconFlat(cn, k) {
  const c = cn.getContext('2d');
  c.setTransform(cn.width / 96, 0, 0, cn.height / 96, 0, 0);
  c.clearRect(0, 0, 96, 96);
  if (B[k]) {
    const d = B[k],
      s = 84 / (Math.max(d.w, d.h) * T);
    c.transform(s, 0, 0, s, 48 - (d.w * T * s) / 2, 48 - (d.h * T * s) / 2);
    drawBuilding(
      c,
      { tx: 0, ty: 0, w: d.w, h: d.h, team: 0, type: k, ta: -0.7, hp: 1, maxhp: 1, bt: 1 },
      0.6
    );
  } else {
    const s = {
      sniper: 4.2,
      arty: 2.5,
      rifle: 4.6,
      rocket: 4.2,
      scout: 3.4,
      tank: 2.9,
      heavy: 2.6,
      harv: 2.6,
      mcv: 2,
      flame: 2.9,
      drone: 3,
      gunboat: 2.7,
      frigate: 1.9
    }[k];
    c.transform(s, 0, 0, s, 48, 50);
    drawUnit(
      c,
      {
        x: 0,
        y: 0,
        a: -0.6,
        ta: -0.6,
        team: 0,
        type: k,
        moving: false,
        anim: 0,
        cargo: CAP * 0.6,
        r: 8,
        mining: false,
        id: 1
      },
      0
    );
  }
}
export const DESC = {
  sniper: 'Çox uzaqdan piyadanı bir-iki atəşlə vurur. Texnikaya qarşı zəifdir.',
  arty: 'Ən uzaq məsafəli quru topu. Mərmisi ətrafa da zərər verir. Yaxın döyüşdə zəifdir, qoru.',
  mcv: 'Qərargaha çevrilən maşın: istədiyin yerə sür və Yerləşdir düyməsinə bas. Qərargah dağılsa, bazanı bununla bərpa et.',
  shipyard: 'Sahildə tikilir: dənizə toxunmalıdır. Hərbi gəmilər hazırlayır.',
  gunboat: 'Sürətli katər. Piyadaya və digər gəmilərə qarşı yaxşıdır.',
  frigate: 'Uzaq məsafəli top. Sahildəki hədəfləri dənizdən bombalayır.',
  refinery: 'Nefti pula çevirir. Yanında pulsuz toplayıcı gəlir.',
  barracks: 'Piyada hazırlayır: əsgər və raketçi.',
  factory: 'Texnika hazırlayır: tank, maşın, toplayıcı.',
  turret: 'Yer hədəflərini uzaqdan vurur. Dronları vura bilmir.',
  laser: 'Uzaq məsafəli lazer. Dronlara və piyadaya qarşı əladır.',
  mine: 'Görünməz tələ. Üstünə gələn düşməni partladır.',
  rifle: 'Ucuz piyada. Piyadaya qarşı güclü, texnikaya qarşı zəif.',
  rocket: 'Texnikaya və dronlara qarşı güclü, piyadaya qarşı zəif.',
  scout: 'Sürətli kəşfiyyat maşını. Piyadanı tez təmizləyir.',
  tank: 'Əsas döyüş texnikası. Dronları vura bilmir.',
  heavy: 'Qalın zirehli ağır tank. Yavaşdır, amma texnikanı və binaları tez dağıdır.',
  drone: 'Uçur, qayalardan keçir. Tanklar və qüllələr onu vura bilmir.',
  flame: 'Yaxın məsafədə piyadanı və binaları yandırır.',
  harv: 'Neft toplayıb emal zavoduna daşıyır.',
  aa: 'Zenit topu: dronları və helikopterləri tez vurur. Yer hədəflərinə qarşı zəifdir.',
  mlrs: 'Çox uzaqdan 6 raketlik yaylım atır, ərazini örtür. Yaxın döyüşdə müdafiəsizdir.',
  apc: 'Sürətli zirehli maşın: 5 piyada daşıyır. Piyadanı seçib maşına toxun, sonra Düşür.',
  repair: 'Yaxındakı öz texnikanı döyüş meydanında təmir edir. Silahı yoxdur.',
  heli: 'Hücum helikopteri: texnikanı raketlə vurur. Tanklar onu vura bilmir.',
  mboat: 'Raketli katər: gəmiləri, sahil hədəflərini və hava hədəflərini vurur.',
  hover: 'Suda və quruda gedir: 8 yer (piyada 1, texnika 2). Sahilə çıxıb qoşun düşürür.',
  radar: 'Ətrafı çox uzağa qədər görür. Zenit-raket qurğusu və helikopter meydançası üçün lazımdır.',
  sam: 'Yalnız hava hədəflərini vurur, amma çox uzaqdan və güclü.',
  bunker: 'Qalın betonlu atəş nöqtəsi: piyadanı pulemyotla saxlayır.',
  helipad: 'Hücum helikopterləri hazırlayır.'
};
function descOf(k) {
  if (k === 'super')
    return S.fac[0] === 'green'
      ? 'Tornado: 10 saniyə ərazini süpürür, düşmənləri savurur. 4 dəqiqədən bir hazır olur.'
      : 'Raket: 3 saniyəlik xəbərdarlıqdan sonra nəhəng partlayış. 4 dəqiqədən bir hazır olur.';
  if (k === 'power')
    return S.fac[0] === 'iron'
      ? 'Neftdən enerji alır. Enerji çatmasa istehsal yarıya düşür.'
      : 'Küləkdən enerji alır, adi stansiyadan çox. Enerji çatmasa istehsal yarıya düşür.';
  return DESC[k];
}
function showTip(k) {
  const isB = !!B[k],
    d = isB ? B[k] : U[k];
  $('tipName').textContent = nameOf(k, 0);
  $('tipCost').textContent = '₼' + d.cost;
  $('tipText').textContent = descOf(k);
  const st = $('tipStats');
  st.innerHTML = '';
  const rows = [];
  if (!isB) {
    if (S.SKM) rows.push(['Ordu yeri', popOf(k), 3]);
    rows.push(['Can', S.fac[0] === 'iron' && d.arm === 'veh' ? Math.round(d.hp * 1.15) : d.hp, 700]);
    if (d.dmg) rows.push(['Zərər/san', Math.round(d.dmg / d.rof), 110]);
    if (d.range) rows.push(['Məsafə', d.range, 7]);
    rows.push(['Sürət', d.spd, 110]);
  } else {
    rows.push(['Can', d.hp, 1600]);
    if (d.range) rows.push(['Məsafə', d.range, 7]);
    if (d.pow)
      rows.push(['Enerji', (d.pow > 0 ? '+' : '') + (k === 'power' && S.fac[0] === 'green' ? 25 : d.pow), 0]);
  }
  for (const [l, v, mx] of rows) {
    const r = document.createElement('div');
    r.className = 'srow';
    r.innerHTML = '<span></span><i><b></b></i><em></em>';
    r.children[0].textContent = l;
    r.children[2].textContent = v;
    if (mx) r.querySelector('b').style.width = Math.min(100, (Math.abs(parseFloat(v)) / mx) * 100) + '%';
    else r.children[1].style.visibility = 'hidden';
    st.appendChild(r);
  }
}
/**
 * Xal paneli (bayraqlı nöqtələr): ekranın ortasındadır, amma dar ekranda soldakı göstəricilər (pul, ordu, enerji)
 * və ya sağdakı saatla üst-üstə düşməməsi üçün aradakı boş yerə sürüşür; heç sığmırsa, sol panelin altına düşür.
 */
function placeScore() {
  const sc = $('score'),
    view = $('view');
  if (sc.hidden) return;
  const vr = view.getBoundingClientRect(),
    L = document.querySelector('#hud .hbar').getBoundingClientRect(),
    R = $('hudR').getBoundingClientRect(),
    gap = 8,
    left = L.width ? L.right - vr.left : 0,
    right = R.width ? R.left - vr.left : vr.width;
  // Əvvəl tam, sığmırsa yığcam (nöqtə hərfləri gizli), o da sığmırsa sol panelin altına.
  for (const compact of [false, true]) {
    sc.classList.toggle('compact', compact);
    const w = sc.offsetWidth,
      lo = left + gap + w / 2,
      hi = right - gap - w / 2;
    if (lo <= hi) {
      sc.style.left = Math.min(Math.max(vr.width / 2, lo), hi) + 'px';
      sc.style.top = '';
      return;
    }
  }
  sc.style.left = Math.max(vr.width / 2, sc.offsetWidth / 2 + gap) + 'px';
  sc.style.top = L.bottom - vr.top + 6 + 'px';
}
let scoreObs = null;
export function buildUI() {
  if (!scoreObs && typeof ResizeObserver !== 'undefined') {
    // Ölçü dəyişəndə (ekran, panellərin gizlənməsi, xal panelinin görünməsi) yenidən yerləşdir.
    scoreObs = new ResizeObserver(placeScore);
    for (const el of [$('score'), $('hudR'), $('view'), document.querySelector('#hud .hbar')])
      scoreObs.observe(el);
  }
  const box = $('bb');
  box.innerHTML = '';
  btnEls = {};
  for (const k of [...BTN().b, ...BTN().u]) {
    const d = B[k] || U[k],
      el = document.createElement('button');
    el.className = 'bbtn';
    el.type = 'button';
    el.innerHTML =
      '<span class="ic"><canvas width="96" height="96"></canvas><i class="ring"></i><svg class="lk" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2 0h6V7a3 3 0 0 0-6 0z"/></svg><em class="q"></em></span><b class="cx" role="button" aria-label="Ləğv et">✕</b><span class="nm"></span><span class="pr"></span><span class="st"></span>';
    el.querySelector('.nm').textContent = nameOf(k, 0);
    el.querySelector('.pr').textContent = '₼' + d.cost;
    drawIcon(el.querySelector('canvas'), k);
    el.addEventListener('click', () => onBtn(k));
    // Toxunuşlu ekranda sağ klik yoxdur: gedən/növbədəki istehsalı ✕ ilə ləğv et.
    el.querySelector('.cx').addEventListener('click', e => {
      e.stopPropagation();
      onCancel(k);
      sfx('click');
      refreshUI();
    });
    el.addEventListener('contextmenu', e => {
      e.preventDefault();
      onCancel(k);
    });
    el.addEventListener('pointerenter', e => {
      if (e.pointerType === 'mouse') showTip(k);
    });
    box.appendChild(el);
    btnEls[k] = el;
  }
  showTab('b');
  $('tipName').textContent = 'Komandir, xoş gəldin';
  $('tipCost').textContent = '';
  $('tipText').textContent =
    'Düyməyə toxun və ya üzərinə gəl: burada izah və göstəricilər görünəcək. Gedən tikintini və ya növbədəki bölməni kartın küncündəki ✕ ilə ləğv et: pul qaytarılır.';
  $('tipStats').innerHTML = '';
}
/** Alt paneldə bölmə: 'b' (tikinti) və ya 'u' (ordu); from verilsə, yalnız o binanın bölmələri. */
export function showTab(t, from = null) {
  tab = t;
  for (const k in btnEls) btnEls[k].hidden = !BTN()[t].includes(k) || (from && U[k] && U[k].from !== from);
  document.querySelectorAll('#side .tabs button').forEach(b => b.classList.toggle('on', b.dataset.tab === t));
}
export function onBtn(k) {
  audioInit();
  showTip(k);
  const pl = S.P[0];
  if (S.over) return;
  if (B[k]) {
    if (pl.bq) {
      if (pl.bq.type === k && pl.bq.done) {
        S.placing = k;
        S.relocB = 0;
        S.amode = false;
        toast('Yeri seç: xəritəyə toxun.');
        sfx('click');
      } else if (pl.bq.type !== k) {
        toast('Başqa tikinti gedir: ' + nameOf(pl.bq.type, 0));
        sfx('err');
      }
      return;
    }
    const need = deckLock(k);
    if (need) {
      toast(
        need.own
          ? nameOf(k, 0) + ' üçün anqarda dəstəyə ' + need.n + ' əlavə et.'
          : nameOf(k, 0) + ' hələ bağlıdır: ' + need.n + ' anqarda açılandan sonra tikilir.'
      );
      sfx('err');
      return;
    }
    if (!reqOk(0, k)) {
      toast('Əvvəlcə lazımdır: ' + reqName(k));
      sfx('err');
      return;
    }
    if (pl.credits < B[k].cost) {
      toast('Vəsait çatışmır');
      Voice.say('insufficient_funds');
      sfx('err');
      return;
    }
    pl.credits -= B[k].cost;
    pl.bq = { type: k, p: 0, done: false };
    sfx('click');
    return;
  }
  const from = U[k].from;
  if (!hasB(0, from)) {
    toast('Əvvəlcə lazımdır: ' + nameOf(from, 0));
    sfx('err');
    return;
  }
  if (S.SKM && (UT[k] || 1) > pl.tier) {
    toast('Əvvəlcə Qərargahı ' + ROM[UT[k]] + ' səviyyəsinə yüksəlt');
    sfx('err');
    return;
  }
  if (S.SKM && popUsed(0) + popOf(k) > popCap(0)) {
    toast(
      pl.tier < 3
        ? 'Ordu limiti doludur (' + popCap(0) + '). Qərargahı yüksəlt.'
        : 'Ordu limiti doludur (' + popCap(0) + ').'
    );
    sfx('err');
    return;
  }
  if (pl.q[from].length >= 6) {
    toast('Növbə doludur');
    sfx('err');
    return;
  }
  if (pl.credits < U[k].cost) {
    toast('Vəsait çatışmır');
    Voice.say('insufficient_funds');
    sfx('err');
    return;
  }
  pl.credits -= U[k].cost;
  pl.q[from].push({ type: k, p: 0 });
  sfx('click');
}
function onCancel(k) {
  const pl = S.P[0];
  if (B[k]) {
    if (pl.bq && pl.bq.type === k) {
      pl.credits += B[k].cost;
      pl.bq = null;
      if (S.placing === k) S.placing = null;
      toast('Tikinti ləğv edildi');
      Voice.say('cancelled');
    }
    return;
  }
  const q = pl.q[U[k].from];
  for (let i = q.length - 1; i >= 0; i--)
    if (q[i].type === k) {
      q.splice(i, 1);
      pl.credits += U[k].cost;
      toast(U[k].n + ' ləğv edildi');
      Voice.say('cancelled');
      return;
    }
}
export function refreshUI() {
  const pl = S.P[0];
  pl.shown += (pl.credits - pl.shown) * 0.3;
  if (Math.abs(pl.credits - pl.shown) < 1) pl.shown = pl.credits;
  $('cred').textContent = Math.floor(pl.shown);
  {
    const inc = (hasB(0, 'hq') ? hqInc(0) : 0) + S.PTS.reduce((a, p) => a + (p.own === 0 ? p.inc : 0), 0),
      sm = $('credBox').querySelector('small');
    if (sm && sm.dataset.v != inc) {
      sm.dataset.v = inc;
      sm.textContent = '+' + inc + '/san';
    }
  }
  {
    const pb = $('popBox');
    pb.hidden = !S.SKM;
    if (S.SKM) {
      const u = popUsed(0),
        c = popCap(0),
        k = u + '/' + c + pl.tier + (pl.tup ? Math.round(pl.tup.p * 20) : '');
      if (pb.dataset.k !== k) {
        pb.dataset.k = k;
        $('popTxt').textContent = u + '/' + c;
        $('tierTxt').textContent = ROM[pl.tier] + (pl.tup ? ' ' + Math.round(pl.tup.p * 100) + '%' : '');
        pb.classList.toggle('full', u >= c);
        pb.classList.toggle('up', !!pl.tup);
      }
    }
  }
  const low = pl.use > pl.pow;
  $('powTxt').textContent = pl.use + ' / ' + pl.pow;
  $('powFill').style.width = Math.min(100, pl.pow ? (pl.use / pl.pow) * 100 : 100) + '%';
  $('powBox').classList.toggle('low', low);
  $('clock').textContent = fmt(S.time);
  {
    const sc = $('score');
    sc.hidden = !S.PTS.length;
    if (S.PTS.length) {
      const a = S.PTS.filter(q => q.own === 0).length,
        b = S.PTS.filter(q => q.own === 1).length;
      $('scA').textContent = a;
      $('scB').textContent = b;
      const f = $('scF');
      f.style.width = (a + b ? (a / (a + b)) * 100 : 50) + '%';
      f.style.background = col(0).m;
      f.parentNode.style.background = col(1).d;
      $('scA').style.color = col(0).m;
      $('scB').style.color = col(1).m;
      const h = S.PTS.map(
        q =>
          `<span style="background:${q.own >= 0 ? col(q.own).m : '#2b3440'};color:${q.own >= 0 ? '#0b0f14' : '#fff'}">${q.L}</span>`
      ).join('');
      if (sc.dataset.h !== h) {
        sc.dataset.h = h;
        $('scPts').innerHTML = h;
      }
    }
  }
  for (const k in btnEls) {
    const el = btnEls[k],
      isB = !!B[k];
    const need = isB ? deckLock(k) : null;
    let lock,
      prog = 0,
      q = 0,
      st = '';
    if (isB) {
      lock = !!need || !reqOk(0, k);
      if (pl.bq && pl.bq.type === k) {
        prog = pl.bq.p;
        st = pl.bq.done ? 'Yerləşdir' : Math.round(prog * 100) + '%';
      }
    } else {
      const from = U[k].from;
      lock = !hasB(0, from) || (S.SKM && (UT[k] || 1) > pl.tier);
      const qq = pl.q[from];
      q = qq.filter(i => i.type === k).length;
      if (qq[0] && qq[0].type === k) {
        prog = qq[0].p;
        st = Math.round(prog * 100) + '%';
      }
    }
    const ready = isB && !!pl.bq && pl.bq.type === k && pl.bq.done;
    el.classList.toggle('lock', lock);
    el.classList.toggle('ready', ready);
    el.classList.toggle('busy', prog > 0 && !ready);
    el.classList.toggle('hasq', q > 0 || (isB && !!pl.bq && pl.bq.type === k));
    el.classList.toggle(
      'poor',
      !lock && !ready && !(isB && pl.bq && pl.bq.type === k) && pl.credits < (isB ? B[k] : U[k]).cost
    );
    el.style.setProperty('--p', (ready ? 100 : prog * 100).toFixed(1));
    el.querySelector('.q').textContent = q > 0 ? q : '';
    el.querySelector('.st').textContent = lock
      ? need
        ? (need.own ? 'Dəstədə yoxdur: ' : 'Anqarda bağlıdır: ') + need.n
        : 'Tələb: ' + reqName(k)
      : st;
  }
  document.querySelector('#side .tabs [data-tab="b"]').classList.toggle('dot', !!pl.bq && pl.bq.done);
  $('sideTab').classList.toggle('ready', !!pl.bq && pl.bq.done);
  $('sideTab').querySelector('b').textContent =
    pl.bq && pl.bq.done ? 'Hazırdır' : pl.bq ? Math.round(pl.bq.p * 100) + '%' : 'Tikinti';
  $('aAtk').classList.toggle('on', S.amode);
  $('aBox').classList.toggle('on', S.boxMode);
  const card = $('selCard'),
    live = S.sel.filter(e => !e.dead);
  let key = '',
    name = '',
    sub = '',
    hp = -1,
    icon = null,
    btns = '',
    rank = 0;
  if (S.targeting) {
    key = 'tg';
    icon = 'super';
    name = nameOf('super', 0);
    sub = 'Hədəfi seç: xəritəyə toxun. Ləğv üçün ✕.';
  } else if (S.placing) {
    key = 'pl' + S.placing;
    icon = S.placing;
    name = nameOf(S.placing, 0);
    sub = S.relocB
      ? 'Yeni yeri seç: yaşıl xəttin içində boş sahə. Ləğv üçün ✕.'
      : 'Yeri seç: yaşıl xəttin içində boş sahə. Ləğv üçün ✕.';
  } else if (live.length === 1 && live[0].cat === 'b') {
    const b = live[0],
      pr = b.type === 'barracks' || b.type === 'factory' || b.type === 'helipad',
      arm = b.sellT && S.time - b.sellT < 3;
    icon = b.type;
    name = nameOf(b.type, 0);
    hp = b.hp / b.maxhp;
    sub =
      b.bt < 1 && b.rbT
        ? 'Köçürülür… ' + Math.round(b.bt * 100) + '%'
        : b.repair
          ? 'Təmir gedir…'
          : pr
            ? 'Toplanma nöqtəsi üçün xəritəyə toxun.'
            : '';
    key = 'b' + b.id + (b.repair ? 1 : 0) + (arm ? 1 : 0);
    const hqU = S.SKM && b.type === 'hq' && S.P[0].tier < 3;
    if (hqU) {
      key += 't' + S.P[0].tier + (S.P[0].tup ? 'u' : '');
      sub = S.P[0].tup
        ? 'Yüksəltmə gedir…'
        : 'Səviyyə ' + ROM[S.P[0].tier] + ' · gəlir +' + hqInc(0) + '/san · ordu ' + popCap(0);
    }
    // Binanın əmrləri kartda deyil, binanın üstündəki menyudadır (bCtx).
  } else if (live.length) {
    const c = {};
    for (const e of live) c[e.type] = (c[e.type] || 0) + 1;
    const main = Object.entries(c).sort((a, b) => b[1] - a[1])[0][0];
    icon = main;
    name = live.length === 1 ? U[main].n : live.length + ' birlik';
    hp = live.reduce((a, e) => a + e.hp / e.maxhp, 0) / live.length;
    rank = Math.max(...live.map(e => e.rank || 0));
    const fighters = live.filter(e => e.type !== 'harv' && e.type !== 'mcv'),
      low = fighters.some(e => e.hp < e.maxhp * 0.4);
    const loaded = live.filter(e => e.pass && e.pass.length);
    btns =
      live.length === 1 && main === 'mcv'
        ? '<button data-sa="deploy" class="on">Yerləşdir</button>'
        : fighters.length
          ? `<button data-sa="back" class="${low ? 'warn' : ''}">${IC.back}Geri çək</button>`
          : '';
    if (loaded.length) btns = `<button data-sa="unload" class="on">${IC.out}Düşür</button>` + btns;
    sub =
      live.length === 1
        ? main === 'mcv'
          ? 'İstədiyin yerə sür və yerləşdir. Yaşıl xətt tikinti sərhədidir.'
          : main === 'harv'
            ? 'Yük: ' + Math.round((live[0].cargo / CAP) * 100) + '%'
            : U[main].cargo
              ? 'Daxildə: ' + cargoText(live[0]) + ' · mindirmək üçün piyadanı seçib buna toxun'
              : live[0].kills
                ? live[0].kills + ' düşmən məhv edib'
                : ''
        : Object.entries(c)
            .map(([k, v]) => v + ' ' + U[k].n)
            .join(', ');
    if (S.amode) sub += (sub ? ' · ' : '') + 'hücum rejimi';
    key = 'u' + JSON.stringify(c) + (low ? 'l' : '') + loaded.length;
  }
  updCtx(live.length === 1 && live[0].cat === 'b' && live[0].team === 0 ? live[0] : null);
  card.hidden = !key;
  if (!key) card.dataset.k = '';
  if (key) {
    if (card.dataset.k !== key) {
      card.dataset.k = key;
      drawIcon($('selIcon'), icon);
      $('selBtns').innerHTML = btns;
    }
    $('selName').textContent = name;
    $('selSub').textContent = sub;
    $('selRank').textContent = rank === 2 ? '★★ Elit' : rank === 1 ? '★ Veteran' : '';
    $('selHpW').hidden = hp < 0;
    if (hp >= 0) {
      const h = $('selHp');
      h.style.width = hp * 100 + '%';
      h.className = hp > 0.5 ? '' : hp > 0.25 ? 'mid' : 'lowhp';
    }
  }
  const sb = $('supBtn'),
    has = hasB(0, 'super');
  sb.hidden = !has;
  if (has) {
    const r = pl.sup >= SUPT;
    sb.classList.toggle('ready', r);
    sb.classList.toggle('on', S.targeting);
    sb.style.setProperty('--p', Math.min(100, (pl.sup / SUPT) * 100).toFixed(1));
    $('supTxt').textContent =
      nameOf('super', 0) +
      (r ? (S.targeting ? ': hədəf seç' : ': HAZIR') : ' ' + Math.floor((pl.sup / SUPT) * 100) + '%');
  }
}
$('selBtns').addEventListener('click', e => {
  const a = e.target.closest('button')?.dataset.sa;
  const b = S.sel[0];
  if (a === 'deploy' && b && b.type === 'mcv' && !b.dead) {
    if (!deployMCV(b)) {
      toast('Bura yerləşmək olmaz: boş, düz sahə lazımdır (neft yox).');
      Voice.say('cannot_deploy');
      sfx('err');
    }
    refreshUI();
    return;
  }
  if (a === 'back') retreat(S.sel.filter(u => u.cat === 'u' && !u.dead && u.team === 0));
  if (a === 'unload') {
    const trs = S.sel.filter(u => u.cat === 'u' && !u.dead && u.pass && u.pass.length);
    let n = 0;
    for (const t of trs) n += disembark(t);
    if (!n) {
      toast('Burada düşmək olmaz: sahilə yaxınlaş');
      sfx('err');
    }
  }
  refreshUI();
});

/** Seçilmiş bölmələri Qərargaha qaytarır: orada (son 3 san zərbə almayıbsa) canları dolur. */
function retreat(units) {
  const hq = S.ents.find(e => !e.dead && e.team === 0 && e.type === 'hq' && e.bt >= 1);
  if (!hq) {
    toast('Qərargah yoxdur: geri çəkiləcək yer yoxdur');
    sfx('err');
    return;
  }
  const land = units.filter(u => !U[u.type].nav && u.type !== 'harv' && u.type !== 'mcv'),
    sea = units.filter(u => U[u.type].nav);
  // Qərargahın önünə (ekranda aşağı), binanın içinə yox.
  moveGroup(land, hq.x, hq.y + (hq.h * T) / 2 + T, 'move');
  const yard = S.ents.find(e => !e.dead && e.team === 0 && e.type === 'shipyard' && e.bt >= 1);
  if (sea.length && yard) moveGroup(sea, yard.x, yard.y, 'move');
  for (const u of [...land, ...sea]) u.raid = false;
  S.fx.push({ k: 'mk', x: hq.x, y: hq.y + (hq.h * T) / 2 + T, l: 0.6, m: 0.6, c: '#6dffa8' });
  toast('Geri çəkilirlər: Qərargahın yanında canları dolacaq');
  sfx('ack');
  Voice.ack('move', land.length ? land : sea, armOf);
}

/* ---------- Bina menyusu: binaya toxunanda üstündə həmin binanın öz əmrləri ---------- */
const IC = {
  army: '<svg viewBox="0 0 24 24"><circle cx="8" cy="7" r="3"/><circle cx="16" cy="7" r="3"/><path d="M2 20c0-3.3 2.7-6 6-6s6 2.7 6 6M12 15.5c1-.9 2.4-1.5 4-1.5 3.3 0 6 2.7 6 6"/></svg>',
  tank: '<svg viewBox="0 0 24 24"><path d="M3 15h18l-2 4H5zM6 15v-3h9v3M15 12.5h6"/><circle cx="7" cy="17" r="1"/><circle cx="17" cy="17" r="1"/></svg>',
  ship: '<svg viewBox="0 0 24 24"><path d="M3 15h18l-3 5H6zM7 15V9h8v6M11 9V5"/></svg>',
  harv: '<svg viewBox="0 0 24 24"><path d="M3 16V9h9v7M12 11h5l3 3v2H12"/><circle cx="7" cy="17.5" r="1.6"/><circle cx="16.5" cy="17.5" r="1.6"/></svg>',
  move: '<svg viewBox="0 0 24 24"><path d="M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3"/></svg>',
  rep: '<svg viewBox="0 0 24 24"><path d="M14.5 5.5a4 4 0 0 0-5 5L4 16l4 4 5.5-5.5a4 4 0 0 0 5-5l-2.5 2.5-3-1-1-3z"/></svg>',
  sell: '<svg viewBox="0 0 24 24"><path d="M12 3v18M16.5 7.5C16 5.8 14.2 5 12 5c-2.6 0-4.5 1.3-4.5 3.3 0 4.6 9 2.6 9 7.4 0 2-1.9 3.3-4.5 3.3-2.3 0-4.1-.9-4.6-2.7"/></svg>',
  up: '<svg viewBox="0 0 24 24"><path d="M12 4l7 7h-4v8H9v-8H5z"/></svg>',
  fire: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/></svg>',
  heli: '<svg viewBox="0 0 24 24"><path d="M3 6h18M12 6v3M5 13c0-2.2 2.5-4 6-4h3c2.8 0 5 1.8 5 4s-2.2 3-5 3H9M19 13h3M9 19h8M11 16v3"/></svg>',
  out: '<svg viewBox="0 0 24 24"><path d="M4 4h10v16H4zM14 12h7M18 8.5l3.5 3.5-3.5 3.5"/></svg>',
  back: '<svg viewBox="0 0 24 24"><path d="M3 11l9-7 9 7M6 9.5V20h12V9.5"/><path d="M12 20v-6"/></svg>'
};
const PROD = {
  barracks: ['Ordu', 'army'],
  factory: ['Texnika', 'tank'],
  shipyard: ['Gəmilər', 'ship'],
  helipad: ['Helikopter', 'heli']
};

function ctxItems(b) {
  if (b.bt < 1) return []; // tikilir və ya köçürülür
  const pl = S.P[0],
    arm = b.sellT && S.time - b.sellT < 3,
    it = [];
  if (PROD[b.type]) it.push({ a: 'prod', n: PROD[b.type][0], i: PROD[b.type][1] });
  if (b.type === 'refinery' && BTN().u.includes('harv')) it.push({ a: 'harv', n: 'Toplayıcı', i: 'harv' });
  if (b.type === 'super') {
    const r = pl.sup >= SUPT;
    it.push({
      a: 'fire',
      n: r ? 'Atəş' : Math.floor((pl.sup / SUPT) * 100) + '%',
      i: 'fire',
      c: r ? 'gold' : '',
      off: !r
    });
  }
  if (b.type === 'hq' && S.SKM && pl.tier < 3)
    it.push(
      pl.tup
        ? { a: 'up', n: 'Dayandır', i: 'up', c: 'on' }
        : { a: 'up', n: 'Yüksəlt ₼' + TUPC[pl.tier], i: 'up', c: 'gold' }
    );
  if (!b.vip && b.type !== 'mine') it.push({ a: 'move', n: 'Yer dəyiş', i: 'move' });
  it.push({
    a: 'rep',
    n: b.repair ? 'Dayandır' : 'Təmir et',
    i: 'rep',
    c: b.repair ? 'on' : '',
    off: b.hp >= b.maxhp && !b.repair
  });
  if (b.type !== 'hq' && !b.vip)
    it.push({ a: 'sell', n: arm ? 'Əminsən?' : 'Sat', i: 'sell', c: arm ? 'warn' : '' });
  return it;
}
function updCtx(b) {
  const m = $('bCtx');
  const it = b && !S.placing && !S.targeting ? ctxItems(b) : [];
  if (!it.length) {
    m.hidden = true;
    m.dataset.k = '';
    return;
  }
  const k = b.id + JSON.stringify(it);
  if (m.dataset.k !== k) {
    m.dataset.k = k;
    m.dataset.id = b.id;
    m.innerHTML = it
      .map(
        o =>
          `<button type="button" data-a="${o.a}" class="${o.c || ''}" ${o.off ? 'disabled' : ''}>${IC[o.i]}<span>${o.n}</span></button>`
      )
      .join('');
  }
  if (m.hidden) {
    m.hidden = false;
    placeCtx();
  }
}
/** Menyunu binanın üstünə qoyur (hər kadr: kamera hərəkət edəndə də binanın üstündə qalsın). */
export function placeCtx() {
  const m = $('bCtx');
  if (m.hidden) return;
  const b = byId.get(+m.dataset.id);
  if (!b || b.dead) {
    m.hidden = true;
    return;
  }
  // Binanın şimal küncü (ekranda ən yuxarı nöqtə) + təxmini hündürlük.
  const top = toScreen(b.tx * T, b.ty * T),
    mid = toScreen(b.x, b.y),
    w = m.offsetWidth,
    h = m.offsetHeight,
    x = Math.max(w / 2 + 6, Math.min(S.VW - w / 2 - 6, mid.x)),
    y = Math.max(h + 52, Math.min(S.VH - 120, top.y - 26));
  m.style.transform = `translate(${Math.round(x - w / 2)}px,${Math.round(y - h)}px)`;
}
$('bCtx').addEventListener('click', e => {
  const btn = e.target.closest('button');
  const b = byId.get(+$('bCtx').dataset.id);
  if (!btn || !b || b.dead || b.team !== 0) return;
  audioInit();
  bAct(btn.dataset.a, b);
  $('bCtx').dataset.k = '';
  refreshUI();
});
function bAct(a, b) {
  const p = S.P[0];
  if (a === 'prod') {
    showTab('u', b.type);
    if ($('sideTab').offsetParent) $('sideTab').click();
    sfx('click');
  } else if (a === 'harv') onBtn('harv');
  else if (a === 'fire') $('supBtn').click();
  else if (a === 'move') {
    S.placing = b.type;
    S.relocB = b.id;
    S.amode = false;
    toast('Yeni yeri seç: xəritəyə toxun');
    sfx('click');
  } else if (a === 'up' && b.type === 'hq' && S.SKM) {
    if (p.tup) {
      p.credits += p.tup.c;
      p.tup = null;
      toast('Yüksəltmə ləğv edildi');
      Voice.say('cancelled');
    } else if (p.tier < 3) {
      const c = TUPC[p.tier];
      if (p.credits < c) {
        toast('Vəsait çatışmır: ₼' + c);
        Voice.say('insufficient_funds');
        sfx('err');
      } else {
        p.credits -= c;
        p.tup = { p: 0, c };
        sfx('click');
        toast('Qərargah yüksəlir: ' + TUPT[p.tier] + ' saniyə');
        Voice.say('upgrade_started');
      }
    }
    $('selCard').dataset.k = '';
  } else if (a === 'rep') {
    if (b.hp >= b.maxhp && !b.repair) {
      toast('Bina tamdır');
      return;
    }
    b.repair = !b.repair;
    sfx('click');
  } else if (a === 'sell') {
    if (b.sellT && S.time - b.sellT < 3) sellB(b);
    else {
      b.sellT = S.time;
      sfx('click');
    }
  }
}
$('supBtn').addEventListener('click', () => {
  audioInit();
  if (S.P[0].sup >= SUPT) {
    S.targeting = !S.targeting;
    S.placing = null;
    if (S.targeting) toast('Hədəfi seç: xəritəyə toxun.');
    Voice.say('select_target');
    sfx('click');
  } else {
    toast('Super silah hələ hazır deyil');
    sfx('err');
  }
});
export function toast(m, k = '') {
  const box = $('toasts'),
    el = document.createElement('div');
  el.className = 'toast ' + k;
  el.innerHTML = '<i></i><span></span>';
  el.lastChild.textContent = m;
  box.prepend(el);
  while (box.children.length > (small() ? 2 : 3)) box.lastChild.remove();
  setTimeout(() => el.classList.add('out'), 3000);
  setTimeout(() => el.remove(), 3500);
}
