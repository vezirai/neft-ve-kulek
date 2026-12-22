/*
 * Ordu qrupları: mini-xəritənin yanında kiçik panellər (nömrə, əsas bölmənin ikonu, say, ümumi can).
 *   Toxun — qrupu seç (sonra xəritəyə toxunmaq onu hərəkət etdirir), iki dəfə toxun — kamera qrupa.
 *   Boş "+" panel — seçilmiş bölmələrdən qrup yarat. Basıb saxla — qrupu indiki seçimlə yenilə (seçim yoxdursa sil).
 *   Klaviatura: 1..5 seç, Ctrl/Shift + 1..5 yarat/yenilə.
 * Yalnız interfeysdir: simulyasiyaya toxunmur (S.groups determinizm hash-inə düşmür).
 */
import { U } from './data/rules.js';
import { S } from './state.js';
import { byId } from './core.js';
import { centerOn } from './view.js';
import { drawIcon, toast } from './ui.js';
import { sfx } from './audio.js';

const N = 5,
  HOLD = 550;
const $ = id => document.getElementById(id);

/** Qrupun sağ (döyüşdə, nəqliyyatda olmayan) bölmələri. */
const members = g => g.map(id => byId.get(id)).filter(e => e && !e.dead && e.team === S.me);
const army = () => S.sel.filter(e => e && !e.dead && e.team === S.me && e.cat === 'u');

export function resetGroups() {
  S.groups = Array.from({ length: N }, () => []);
  sig = '';
  renderGroups();
}

export function assignGroup(i) {
  const us = army();
  if (!us.length) {
    if (S.groups[i].length) {
      S.groups[i] = [];
      toast(`${i + 1}-ci qrup silindi`);
    }
  } else {
    const ids = new Set(us.map(u => u.id));
    // Bölmə bir qrupda olur: başqa qruplardan çıxarılır.
    for (let j = 0; j < N; j++) if (j !== i) S.groups[j] = S.groups[j].filter(id => !ids.has(id));
    S.groups[i] = [...ids];
    toast(`${i + 1}-ci qrup: ${us.length} bölmə`);
  }
  sfx('click');
  renderGroups();
}

let lastTap = { i: -1, t: 0 };
export function selectGroup(i) {
  const us = members(S.groups[i]);
  if (!us.length) return;
  S.sel = us;
  S.placing = null;
  const now = performance.now();
  if (lastTap.i === i && now - lastTap.t < 380) {
    const x = us.reduce((s, u) => s + u.x, 0) / us.length,
      y = us.reduce((s, u) => s + u.y, 0) / us.length;
    centerOn(x, y);
  }
  lastTap = { i, t: now };
  sfx('click');
  renderGroups();
}

/** Mini-xəritənin sağında, yuxarı kənarı ilə bərabər (ölçüsü ekrana və gizlədilməsinə görə dəyişir). */
let pos = '';
function place(box) {
  const m = $('miniWrap');
  if (!m) return;
  const r = m.getBoundingClientRect();
  if (!r.height) return;
  const k = `${Math.round(r.right + 6)},${Math.round(r.top)}`;
  if (k === pos) return;
  pos = k;
  box.style.left = Math.round(r.right + 6) + 'px';
  box.style.top = Math.round(r.top) + 'px';
}

let sig = '';
/** Panelləri yeniləyir (yalnız nəsə dəyişəndə DOM-a toxunur). Döyüş dövründə ~10 dəfə/san çağırılır. */
export function renderGroups() {
  const box = $('groups');
  if (!box || !S.groups) return;
  place(box);
  const sel = army(),
    selKey = sel
      .map(u => u.id)
      .sort((a, b) => a - b)
      .join(',');
  const info = S.groups.map(g => {
    const us = members(g);
    if (!us.length) return null;
    // Ən çox olan növ ikon olur.
    const cnt = {};
    for (const u of us) cnt[u.type] = (cnt[u.type] || 0) + 1;
    const type = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
    const hp = us.reduce((s, u) => s + u.hp, 0) / us.reduce((s, u) => s + u.maxhp, 0);
    const key = us
      .map(u => u.id)
      .sort((a, b) => a - b)
      .join(',');
    return { n: us.length, type, hp, on: key === selKey };
  });
  // "+" yalnız seçim varsa və o, artıq bir qrup deyilsə.
  const free = info.findIndex(x => !x),
    plus = sel.length && free >= 0 && !info.some(x => x && x.on) ? free : -1;
  const s =
    info.map(x => (x ? `${x.n}${x.type}${Math.round(x.hp * 20)}${x.on ? '*' : ''}` : '-')).join('|') + '/' + plus;
  if (s === sig) return;
  sig = s;
  box.hidden = plus < 0 && !info.some(Boolean);
  box.innerHTML = info
    .map((x, i) =>
      x
        ? `<button class="grp${x.on ? ' on' : ''}" data-g="${i}" aria-label="${i + 1}-ci qrup: ${x.n} bölmə"><b>${i + 1}</b><canvas width="96" height="96"></canvas><span>${x.n}</span><i style="--hp:${(x.hp * 100).toFixed(0)}%;--hc:${x.hp > 0.6 ? '#3be3a4' : x.hp > 0.3 ? '#f2b84b' : '#ff5a43'}"></i></button>`
        : i === plus
          ? `<button class="grp add" data-g="${i}" aria-label="Seçilmişlərdən ${i + 1}-ci qrupu yarat"><b>${i + 1}</b><em>+</em><span>Qrup</span></button>`
          : ''
    )
    .join('');
  box.querySelectorAll('.grp canvas').forEach((c, k) => {
    const x = info.filter(Boolean)[k];
    if (x && U[x.type]) drawIcon(c, x.type);
  });
}

/** Panellərin toxunuşu: qısa — seç (boş "+" — yarat), uzun — yenilə/sil. */
export function initGroups() {
  const box = $('groups');
  if (!box) return;
  let hold = 0,
    held = false;
  box.addEventListener('pointerdown', e => {
    const b = e.target.closest('.grp');
    if (!b) return;
    held = false;
    clearTimeout(hold);
    hold = setTimeout(() => {
      held = true;
      if (!b.classList.contains('add')) assignGroup(+b.dataset.g);
    }, HOLD);
  });
  const cancel = () => clearTimeout(hold);
  box.addEventListener('pointerup', cancel);
  box.addEventListener('pointerleave', cancel);
  box.addEventListener('pointercancel', cancel);
  box.addEventListener('contextmenu', e => e.preventDefault());
  box.addEventListener('click', e => {
    const b = e.target.closest('.grp');
    if (!b || held) return;
    const i = +b.dataset.g;
    if (b.classList.contains('add')) assignGroup(i);
    else selectGroup(i);
  });
  addEventListener('keydown', e => {
    if (!S.running || !S.groups) return;
    const m = /^Digit([1-5])$/.exec(e.code);
    if (!m || e.target.closest?.('input, textarea')) return;
    const i = +m[1] - 1;
    if (e.ctrlKey || e.shiftKey) {
      e.preventDefault();
      assignGroup(i);
    } else selectGroup(i);
  });
}
