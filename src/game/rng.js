/*
 * Təsadüfi ədədlər.
 *
 * rand()  — simulyasiya üçün (AI, atəş, xəritə, dalğalar). Toxumludur: eyni toxum + eyni əmrlər = eyni oyun.
 *           Təkrar (replay) və onlayn PvP buna əsaslanır. Simulyasiyaya təsir edən HƏR şey bunu işlətməlidir.
 * frand() — yalnız görünüş və səs üçün (hissəciklər, tüstü, səs tembri). Neçə dəfə çağırıldığı
 *           kadr sürətindən, effekt keyfiyyətindən və real vaxtdan asılı ola bilər, ona görə simulyasiyada işlədilməz.
 */

let s = 1;

/** Yeni matç üçün toxum (32-bit tam ədəd). */
export function seed(n) {
  s = n >>> 0 || 1;
}

/** Generatorun cari vəziyyəti (onlayn döyüşdə müqayisə üçün). */
export const rngState = () => s;

/** Simulyasiya RNG-si (mulberry32): [0, 1). */
export function rand() {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

/** Kosmetik RNG: [0, 1). */
export const frand = () => Math.random();
