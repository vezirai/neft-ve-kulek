/*
 * Simulyasiyanın riyaziyyatı: hər telefonda son rəqəminə qədər eyni nəticə.
 *
 * Math.sin, cos, atan2, hypot və s. dəqiqliyi standartda sabit deyil: brauzerdən, onun versiyasından və prosessordan
 * asılı olaraq son bit fərqlənir. Onlayn döyüşdə belə bir fərq bir neçə dəqiqəyə iki telefonu tam ayırır. Buradakı
 * funksiyalar yalnız + − × ÷ və kök alma işlədir, onlar isə IEEE 754-də birmənalıdır. Polinomlar FreeBSD msun
 * (fdlibm) kitabxanasındandır. Simulyasiya fayllarında Math.sin və s. ESLint ilə qadağandır.
 *
 * fdlibm: Copyright (C) 1993 by Sun Microsystems, Inc. All rights reserved. Permission to use, copy, modify, and
 * distribute this software is freely granted, provided that this notice is preserved.
 */
const PIO2_1 = 1.57079632673412561417,
  PIO2_1T = 6.07710050650619224932e-11,
  INVPIO2 = 6.36619772367581382433e-1,
  TAU = Math.PI * 2;

const ksin = x => {
  const z = x * x;
  return (
    x +
    x *
      z *
      (-1.66666666666666324348e-1 +
        z *
          (8.33333333332248946124e-3 +
            z *
              (-1.98412698298579493134e-4 +
                z *
                  (2.75573137070700676789e-6 +
                    z * (-2.50507602534068634195e-8 + z * 1.58969099521155010221e-10)))))
  );
};
const kcos = x => {
  const z = x * x;
  return (
    1 -
    (0.5 * z -
      z *
        z *
        (4.16666666666666019037e-2 +
          z *
            (-1.38888888888741095749e-3 +
              z *
                (2.48015872894767294178e-5 +
                  z *
                    (-2.75573143513906633035e-7 +
                      z * (2.0875723212981748279e-9 + z * -1.13596475577881948265e-11))))))
  );
};
/** Bucaq ±100 000 radiandan böyük olmamalıdır. */
export function sin(x) {
  const n = Math.round(x * INVPIO2),
    r = x - n * PIO2_1 - n * PIO2_1T;
  switch (n & 3) {
    case 0:
      return ksin(r);
    case 1:
      return kcos(r);
    case 2:
      return -ksin(r);
    default:
      return -kcos(r);
  }
}
export function cos(x) {
  const n = Math.round(x * INVPIO2),
    r = x - n * PIO2_1 - n * PIO2_1T;
  switch (n & 3) {
    case 0:
      return kcos(r);
    case 1:
      return -ksin(r);
    case 2:
      return -kcos(r);
    default:
      return ksin(r);
  }
}
/** x ≥ 0 üçün arktangens. */
function atanP(x) {
  let hi = 0,
    lo = 0,
    red = true;
  if (x < 0.4375) red = false;
  else if (x < 0.6875) {
    x = (2 * x - 1) / (2 + x);
    hi = 4.63647609000806093515e-1;
    lo = 2.26987774529616870924e-17;
  } else if (x < 1.1875) {
    x = (x - 1) / (x + 1);
    hi = 7.85398163397448278999e-1;
    lo = 3.06161699786838301793e-17;
  } else if (x < 2.4375) {
    x = (x - 1.5) / (1 + 1.5 * x);
    hi = 9.82793723247329054082e-1;
    lo = 1.39033110312309984516e-17;
  } else {
    x = -1 / x;
    hi = 1.5707963267948966;
    lo = 6.12323399573676603587e-17;
  }
  const z = x * x,
    w = z * z,
    s1 =
      z *
      (3.33333333333329318027e-1 +
        w *
          (1.42857142725034663711e-1 +
            w *
              (9.09088713343650656196e-2 +
                w *
                  (6.66107313738753120669e-2 +
                    w * (4.97687799461593236017e-2 + w * 1.62858201153657823623e-2))))),
    s2 =
      w *
      (-1.99999999998764832476e-1 +
        w *
          (-1.1111110405462355788e-1 +
            w *
              (-7.69187620504482999495e-2 +
                w * (-5.83357013379057348645e-2 + w * -3.6531572744216915527e-2))));
  return red ? hi - (x * (s1 + s2) - lo - x) : x - x * (s1 + s2);
}
export function atan2(y, x) {
  if (x === 0) return y > 0 ? Math.PI / 2 : y < 0 ? -Math.PI / 2 : 0;
  const a = atanP(Math.abs(y / x)),
    r = x > 0 ? a : Math.PI - a;
  return y < 0 ? -r : r;
}
export const hypot = (x, y) => Math.sqrt(x * x + y * y);
/** a bucağından b-yə ən qısa dönüş: [−π, π]. */
export const adiff = (a, b) => {
  const d = b - a;
  return d - TAU * Math.round(d / TAU);
};
