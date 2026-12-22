/*
 * Yumşaq işıq və ləkələr: radial keçid bir dəfə çəkilib kiçik kanvasda saxlanılır, sonra drawImage ilə miqyaslanır.
 * Hər kadrda hər partlayış/fənər/bölmə üçün createRadialGradient çağırmaq telefonda baha başa gəlir; görünüş eynidir.
 */
const cache = new Map();

/** size × size kanvas; paint(ctx, mərkəz) yalnız ilk dəfə çağırılır. */
export function baked(key, size, paint) {
  let cv = cache.get(key);
  if (!cv) {
    cv = document.createElement('canvas');
    cv.width = cv.height = size;
    paint(cv.getContext('2d'), size / 2);
    cache.set(key, cv);
  }
  return cv;
}

/** Mərkəzdən kənara radial keçid: stops = [[yer 0..1, rəng], ...]. */
export const radial = (key, stops, size = 256) =>
  baked(key, size, (g, c) => {
    const gr = g.createRadialGradient(c, c, 0, c, c, c);
    for (const [p, col] of stops) gr.addColorStop(p, col);
    g.fillStyle = gr;
    g.fillRect(0, 0, size, size);
  });

/** Hazır ləkəni (x, y) mərkəzində r radiusu və a şəffaflığı ilə çəkir. */
export function stamp(c, img, x, y, r, a = 1) {
  c.globalAlpha = a;
  c.drawImage(img, x - r, y - r, r * 2, r * 2);
  c.globalAlpha = 1;
}
