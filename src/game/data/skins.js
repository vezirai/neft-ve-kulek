/*
 * Görünüş kolleksiyaları (kosmetik): bölmənin gücü dəyişmir, yalnız modeli və atəşinin rəngi.
 * Model açarı = sprite atlası (tools/render/models.py → SKINS, Codex modelləri models/skins/).
 * r: nadirlik ('epic' | 'leg'), fx: atəş izi, mərmi və partlayış rəngi. units: bölmə və ya bina növü → model.
 * Kolleksiyanın nişanı (profil çərçivəsi + Qərargahın yanındakı bayraq, model '<kolleksiya>-flag') onun
 * istənilən görünüşünü alana açılır (S.badge).
 */
export const SKINS = {
  'qizil-neft': {
    n: 'Qızıl Neft',
    r: 'leg',
    fx: '#ffd24a',
    d: 'Neft maqnatının ordusu: qara-qızılı zireh, buruq və klapan bəzəkləri, qızılı atəş.',
    units: {
      tank: 'qizil-neft-tank',
      heavy: 'qizil-neft-qaya-04',
      heli: 'qizil-neft-qartal',
      hq: 'qizil-neft-hq'
    }
  },
  'odlar-yurdu': {
    n: 'Odlar Yurdu',
    r: 'leg',
    fx: '#ff7a2a',
    d: 'Atəşgah ruhu: bazalt lövhələr, zirehin çatlarından parlayan qor, alovlu mərmilər.',
    units: {
      tank: 'odlar-yurdu-tank',
      heavy: 'odlar-yurdu-qaya-04',
      heli: 'odlar-yurdu-qartal',
      bunker: 'odlar-yurdu-bunker'
    }
  },
  'xezer-firtinasi': {
    n: 'Xəzər Fırtınası',
    r: 'epic',
    fx: '#5fd8ff',
    d: 'Gələcəyin texnikası: hava yastığı, bucaqlı gövdə, mavi enerji xətləri və atəş.',
    units: {
      tank: 'xezer-firtinasi-tank',
      heavy: 'xezer-firtinasi-qaya-04',
      heli: 'xezer-firtinasi-qartal',
      helipad: 'xezer-firtinasi-helipad'
    }
  }
};
/** Qiymət (Almaz) nadirliyə görə: bir bölmənin görünüşü. */
export const SKIN_PRICE = { epic: 180, leg: 350 };
/** Model açarı → { col, unit } (unit bina növü də ola bilər). */
export const SKIN_MODEL = {};
for (const [col, s] of Object.entries(SKINS))
  for (const [unit, model] of Object.entries(s.units)) SKIN_MODEL[model] = { col, unit };
/** Oyunçunun bu növ üçün seçdiyi görünüş modeli (yoxdursa null). meta: S.META. */
export const skinOf = (meta, type) => {
  const sk = meta && meta.skin ? SKINS[meta.skin[type]] : null;
  return (sk && sk.units[type]) || null;
};
