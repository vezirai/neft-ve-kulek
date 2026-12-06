/*
 * Qələbə səhnəsi (Codex dizaynı, models/victory): fon, qalib tank, salam verən zabit, nəticə və mükafatlar.
 * Taxılmış nişanın (S.META.badge) kolleksiyası fonu, tankı, emblemi və mətnləri seçir; nişan yoxdursa
 * Xəzər sahilinin fonu və oyunçunun fraksiya rəngində adi Qaya-04 (tools/ui/victory_tank.py).
 * Statistika həqiqidir (S.stats), uydurma rəqəm yoxdur.
 */
import salute from '../assets/ui/officer/salute.webp';
import { SKINS } from './data/skins.js';

const IMG = import.meta.glob('../assets/ui/{victory,skins}/*.webp', {
  eager: true,
  query: '?url',
  import: 'default'
});
const img = n => IMG['../assets/ui/' + n + '.webp'];

const THEME = {
  'qizil-neft': {
    c: '#eacb83',
    rgb: '234,203,131',
    sub: 'Sahil bizimdir. Sabah da bizim olacaq.',
    q: 'Mövqelərimiz möhkəmdir, komandir. Bu qələbə sənin əmrindir.'
  },
  'odlar-yurdu': {
    c: '#f5a26a',
    rgb: '245,162,106',
    sub: 'Bu torpağın odu sönməz.',
    q: 'Müdafiə xətti dayandı. Heç kim bu torpağın iradəsini sındıra bilmədi.'
  },
  'xezer-firtinasi': {
    c: '#72dbf4',
    rgb: '114,219,244',
    sub: 'Küləyin istiqamətini biz dəyişdik.',
    q: 'Bütün bölmələrdən təsdiq gəldi. Xəzər cəbhəsində üstünlük bizdədir.'
  }
};
const RN = { epic: 'EPİK KOLLEKSİYA', leg: 'ƏFSANƏVİ KOLLEKSİYA' };

/**
 * @param {object} o { badge, fac: 'green'|'iron', eyebrow, lead, stats: [[ad, dəyər]], extra: mükafat HTML-i, btns }
 * @returns {string} #endScr-in içi
 */
export function victoryHTML(o) {
  const col = THEME[o.badge] && SKINS[o.badge] ? o.badge : null,
    th = col ? THEME[col] : THEME['qizil-neft'],
    bg = img(`victory/${col || 'qizil-neft'}-bg`),
    tank = img(col ? `victory/${col}-tank` : `victory/tank-${o.fac === 'iron' ? 'iron' : 'green'}`),
    seal = col
      ? `<div class="vseal"><span></span><img src="${img(`skins/${col}-emblem`)}" alt=""><span></span></div>`
      : '<div class="vseal"><span></span><i></i><span></span></div>',
    who = col
      ? `<div class="vcol"><small>${RN[SKINS[col].r]}</small><b>${SKINS[col].n}</b></div>`
      : '<div class="vcol"><small>QALİB BÖLMƏ</small><b>Qaya-04</b></div>';
  return `<div class="vic" style="--ac:${th.c};--rgb:${th.rgb}">
  <img class="vbg" src="${bg}" alt="">
  <div class="vatm"></div>
  <header class="vhead">${seal}<p class="vey">${o.eyebrow}</p><h1>QƏLƏBƏ</h1><p class="vsub">${th.sub}</p></header>
  <div class="vshadow"></div><img class="vtank" src="${tank}" alt="">
  <div class="vaura"></div><img class="vcmd" src="${salute}" alt="">
  <aside class="vq"><i></i><p>“${th.q}”</p><small>LEYTENANT AYSEL</small></aside>
  <div class="vfg"></div>
  <footer class="vbar">${who}<div class="vres"><p class="vlead"></p><dl class="stt">${o.stats
    .map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`)
    .join('')}</dl>${o.extra}</div><div class="vbtn">${o.btns}</div></footer>
</div>`;
}
