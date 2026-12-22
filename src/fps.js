/*
 * Bəzək animasiyaları üçün kadr həddi. 90/120 Hz ekranda requestAnimationFrame saniyədə 90–120 dəfə gəlir;
 * yavaş hərəkət edən fonlarda 60-dan artığı gözə görünmür, amma telefonu qızdırır.
 * İşlətmə: const due = fpsGate(); rAF içində `if (!due(now)) return;`. Döyüşün öz qaydası var (loop.js).
 */
export function fpsGate(fps = 60) {
  const step = 1000 / fps;
  let next = 0;
  return now => {
    if (now < next - 4) return false;
    next = Math.max(next + step, now);
    return true;
  };
}
