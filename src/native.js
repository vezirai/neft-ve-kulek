/*
 * Android tətbiqi (Capacitor): telefonun "geri" düyməsi. Veb versiyada heç nə etmir.
 * Ardıcıllıq: açıq pəncərə → brifinq turu → döyüş (fasilə / davam) → alt ekran (anqara qayıt) → anqar (oyun arxa
 * plana keçir, bağlanmır: vəziyyət itmir).
 */
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';

const $ = id => document.getElementById(id);
const shown = id => {
  const e = $(id);
  return !!e && !e.hidden && e.getClientRects().length > 0;
};
const click = sel => {
  const b = typeof sel === 'string' ? document.querySelector(sel) : sel;
  if (!b) return false;
  b.click();
  return true;
};

function back() {
  // Pəncərə (mağaza, sandıq, görünüş baxışı...): fonuna toxunmaq kimi bağlanır.
  const dl = [...document.querySelectorAll('.mdlg')].pop();
  if (dl) {
    dl.click();
    return;
  }
  // Anqar brifinqi öz Esc-ini dinləyir.
  if ($('tour')) {
    dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    return;
  }
  if (shown('game')) {
    if (shown('endScr')) return; // nəticə ekranında düymələr var
    if (shown('pauseScr')) click('#pauseScr [data-a="resume"]');
    else click('#bMenu');
    return;
  }
  const subs = [
    ['shScr', '#shBack'],
    ['trScr', '#trBack'],
    ['campScr', '#cBack'],
    ['edScr', '#edBack'],
    ['skScr', '#skScr [data-back]'],
    ['frScr', '#frBack'],
    ['polScr', '#polBack'],
    ['setScr', '#setScr [data-back]']
  ];
  for (const [scr, btn] of subs) if (shown(scr) && click(btn)) return;
  App.minimizeApp();
}

if (Capacitor.isNativePlatform()) {
  document.documentElement.classList.add('native');
  App.addListener('backButton', back);
}
