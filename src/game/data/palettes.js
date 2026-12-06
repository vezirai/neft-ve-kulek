/* Xəritə palitraları (relyef rəngləri). */

export const PALS = {
  // Liman: beton meydanlar, tünd asfalt, ağ zolaq xətləri (Codex-in gecə Bakı limanı).
  port: {
    h: 205,
    s: 7,
    l: 43,
    dust: ['rgba(30,34,38,', 'rgba(96,102,108,'],
    speck: ['rgba(20,22,26,.25)', 'rgba(150,155,160,.1)'],
    road: 'rgba(44,46,50,.96)',
    lane: 'rgba(235,235,225,.45)',
    tex: 'concrete',
    texA: 0.3,
    bush: [90, 20]
  },
  sand: {
    h: 42,
    s: 16,
    l: 46,
    dust: ['rgba(110,88,52,', 'rgba(200,176,124,'],
    speck: ['rgba(60,45,25,.25)', 'rgba(235,215,165,.18)'],
    road: 'rgba(150,140,116,.85)',
    bush: [70, 30]
  },
  grass: {
    h: 84,
    s: 27,
    l: 35,
    dust: ['rgba(30,50,20,', 'rgba(170,180,100,'],
    speck: ['rgba(20,35,10,.25)', 'rgba(200,220,150,.14)'],
    road: 'rgba(176,152,108,.78)',
    bush: [95, 38]
  },
  isle: {
    h: 62,
    s: 30,
    l: 42,
    dust: ['rgba(60,70,30,', 'rgba(220,200,130,'],
    speck: ['rgba(40,40,15,.25)', 'rgba(240,225,170,.16)'],
    road: 'rgba(205,185,140,.7)',
    bush: [100, 40]
  },
  mount: {
    h: 95,
    s: 14,
    l: 31,
    dust: ['rgba(30,35,30,', 'rgba(170,175,160,'],
    speck: ['rgba(15,20,15,.25)', 'rgba(220,225,215,.14)'],
    road: 'rgba(150,135,110,.75)',
    bush: [120, 30],
    snow: true
  },
  city: {
    h: 35,
    s: 8,
    l: 38,
    dust: ['rgba(35,33,30,', 'rgba(160,155,140,'],
    speck: ['rgba(25,25,25,.25)', 'rgba(200,195,185,.12)'],
    road: 'rgba(64,64,66,.9)',
    bush: [90, 25],
    city: true
  }
};
