/*
 * Kamera və izometrik proyeksiya.
 *
 * Simulyasiya kvadrat dünyada işləyir (x, y — piksel, xana = T). Ekranda dünya 2:1 romb kimi görünür:
 *   proyeksiya:  px = x − y,   py = (x + y) / 2
 * Kamera (cam.x, cam.y) proyeksiya koordinatlarında görünən sahənin sol-yuxarı küncüdür, cam.z — zoom.
 * Yer müstəvisində olanlar (relyef, duman, izlər) worldMatrix ilə, şaquli qalmalı olanlar
 * (can zolaqları, mətnlər, sprite-lar) screenMatrix ilə proyeksiya nöqtəsinə çəkilir.
 */
import { S } from './state.js';
import { WH, WW, cam } from './core.js';

export const projX = (x, y) => x - y;
export const projY = (x, y) => (x + y) / 2;

/** Dünya → ekran (CSS piksel, kanvasın sol-yuxarı küncündən). */
export const toScreen = (x, y) => ({ x: (x - y - cam.x) * cam.z, y: ((x + y) / 2 - cam.y) * cam.z });

/** Ekran → dünya (yer müstəvisi). */
export function toWorld(sx, sy) {
  const px = sx / cam.z + cam.x,
    py = sy / cam.z + cam.y;
  return { x: py + px / 2, y: py - px / 2 };
}

/** Kanvası dünya koordinatlarında çəkmək üçün: (x, y) → izometrik ekran. */
export function worldMatrix(c) {
  const k = S.dpr * cam.z;
  c.setTransform(k, k / 2, -k, k / 2, -cam.x * k, -cam.y * k);
}

/** Kanvası proyeksiya koordinatlarında (px, py) şaquli çəkmək üçün. */
export function screenMatrix(c) {
  const k = S.dpr * cam.z;
  c.setTransform(k, 0, 0, k, -cam.x * k, -cam.y * k);
}

/** Dünya nöqtəsi ekranda (m proyeksiya pikseli ehtiyatla) görünürmü? */
export function inView(x, y, m = 0) {
  const px = x - y,
    py = (x + y) / 2;
  return px > cam.x - m && px < cam.x + S.VW / cam.z + m && py > cam.y - m && py < cam.y + S.VH / cam.z + m;
}

/** Ekranın dörd küncünün dünyadakı yeri (saat əqrəbi istiqamətində, sol-yuxarıdan). */
export const viewCorners = () => [toWorld(0, 0), toWorld(S.VW, 0), toWorld(S.VW, S.VH), toWorld(0, S.VH)];

/** Görünən sahəni əhatə edən dünya düzbucaqlısı (xəritəyə kəsilmiş). */
export function viewWorldRect() {
  const c = viewCorners();
  return {
    x0: Math.max(0, Math.min(...c.map(p => p.x))),
    y0: Math.max(0, Math.min(...c.map(p => p.y))),
    x1: Math.min(WW, Math.max(...c.map(p => p.x))),
    y1: Math.min(WH, Math.max(...c.map(p => p.y)))
  };
}

/** Kameranı xəritənin proyeksiyası daxilində saxla (bir az kənara çıxmağa icazə var). */
export function clampCam() {
  const vw = S.VW / cam.z,
    vh = S.VH / cam.z,
    mx = Math.max(140, vw * 0.25),
    my = Math.max(100, vh * 0.25);
  // Xəritənin proyeksiyası: px ∈ [−WH, WW], py ∈ [0, (WW + WH) / 2]
  let lo = -WH - mx,
    hi = WW - vw + mx;
  cam.x = hi < lo ? (WW - WH - vw) / 2 : Math.max(lo, Math.min(hi, cam.x));
  lo = -my;
  hi = (WW + WH) / 2 - vh + my;
  cam.y = hi < lo ? ((WW + WH) / 2 - vh) / 2 : Math.max(lo, Math.min(hi, cam.y));
}

/** Kameranı dünya nöqtəsinə mərkəzlə. */
export function centerOn(x, y) {
  cam.x = x - y - S.VW / cam.z / 2;
  cam.y = (x + y) / 2 - S.VH / cam.z / 2;
  clampCam();
}

/** Ekran nöqtəsi yerində qalmaqla zoom. */
export function zoomAt(sx, sy, nz) {
  nz = Math.max(0.35, Math.min(1.8, nz));
  const px = sx / cam.z + cam.x,
    py = sy / cam.z + cam.y;
  cam.z = nz;
  cam.x = px - sx / nz;
  cam.y = py - sy / nz;
  clampCam();
}

/* Mini xəritə: romb, 192×144 kanvasda. */
const MINI_W = 192,
  MINI_H = 144;
export const miniScale = () => MINI_W / (WW + WH);
/** Dünya → mini xəritə pikseli. */
export function toMini(x, y) {
  const s = miniScale(),
    oy = (MINI_H - ((WW + WH) / 2) * s) / 2;
  return { x: (x - y + WH) * s, y: ((x + y) / 2) * s + oy };
}
/** Mini xəritə pikseli → dünya. */
export function fromMini(mx, my) {
  const s = miniScale(),
    oy = (MINI_H - ((WW + WH) / 2) * s) / 2,
    px = mx / s - WH,
    py = (my - oy) / s;
  return { x: py + px / 2, y: py - px / 2 };
}
/** Mini xəritə kanvasını dünya koordinatlarında çəkmək üçün matris. */
export function miniMatrix(c) {
  const s = miniScale(),
    oy = (MINI_H - ((WW + WH) / 2) * s) / 2;
  c.setTransform(s, s / 2, -s, s / 2, WH * s, oy);
}
