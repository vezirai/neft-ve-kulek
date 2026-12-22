/* Xəritə kartları (Sərbəst döyüş və Dostla oyna ekranları). */

// Şəkillər oyunun öz renderi ilə çəkilib (tools/maps/previews.cjs → pack_previews.py).
const MAP_IMG = Object.fromEntries(
  Object.entries(import.meta.glob('./assets/maps/*.webp', { eager: true, import: 'default' })).map(
    ([f, u]) => [f.replace(/^.*\/(.*)\.webp$/, '$1'), u]
  )
);

/**
 * Kartları bir dəfə yaradır. onPick(id) — seçiləndə.
 * @returns {(id: string) => void} seçilmiş kartı göstərmək
 */
export function mapCards(box, onPick) {
  const mark = id => {
    for (const x of box.children) {
      x.classList.toggle('on', x.dataset.m === id);
      x.setAttribute('aria-checked', x.dataset.m === id);
    }
  };
  if (box.children.length) return mark;
  for (const m of [{ id: 'rand', n: 'Təsadüfi', d: 'Hər döyüşdə fərqli xəritə.' }, ...Game.MAPS]) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'mcard';
    b.dataset.m = m.id;
    b.setAttribute('role', 'radio');
    b.innerHTML =
      (m.id === 'rand'
        ? '<span class="rnd">?</span>'
        : '<img alt="" src="' + (MAP_IMG[m.id] || Game.mapPreview(m.id)) + '">') +
      '<b></b><small></small>' +
      (m.nav ? '<i>⚓ Dəniz döyüşü</i>' : '');
    b.querySelector('b').textContent = m.n;
    b.querySelector('small').textContent = m.d;
    b.onclick = () => onPick(m.id);
    box.appendChild(b);
  }
  return mark;
}
