/* Oyun qaydaları: fraksiyalar, binalar, bölmələr, silah/zireh əmsalları, çətinlik. */

export const FAC = {
  green: { n: 'Yaşıl Cəbhə', m: '#2fd29a', d: '#146b4f', l: '#9cf3d2' },
  iron: { n: 'Dəmir Birlik', m: '#e4532f', d: '#7d2213', l: '#ffab8c' }
};
export const B = {
  hq: { n: 'Qərargah', w: 3, h: 3, hp: 1600, cost: 0, pow: 10, sight: 8, time: 0, req: [] },
  power: { n: 'Külək stansiyası', w: 2, h: 2, hp: 500, cost: 300, pow: 20, sight: 4, time: 7, req: ['hq'] },
  refinery: {
    n: 'Emal zavodu',
    w: 3,
    h: 2,
    hp: 900,
    cost: 1000,
    pow: -6,
    sight: 5,
    time: 13,
    req: ['hq', 'power']
  },
  barracks: {
    n: 'Kazarma',
    w: 2,
    h: 2,
    hp: 600,
    cost: 400,
    pow: -4,
    sight: 5,
    time: 8,
    req: ['hq', 'power']
  },
  factory: {
    n: 'Texnika zavodu',
    w: 3,
    h: 3,
    hp: 1100,
    cost: 1200,
    pow: -8,
    sight: 5,
    time: 16,
    req: ['hq', 'refinery']
  },
  turret: {
    n: 'Müdafiə qülləsi',
    w: 1,
    h: 1,
    hp: 550,
    cost: 500,
    pow: -4,
    sight: 7,
    time: 8,
    req: ['hq', 'barracks'],
    range: 6.5,
    dmg: 32,
    rof: 1.1,
    wpn: 'shell'
  },
  laser: {
    n: 'Günəş lazeri',
    w: 1,
    h: 1,
    hp: 450,
    cost: 800,
    pow: -8,
    sight: 8,
    time: 10,
    req: ['hq', 'factory'],
    range: 7,
    dmg: 20,
    rof: 0.45,
    wpn: 'laser',
    fac: 'green'
  },
  mine: {
    n: 'Neft minası',
    w: 1,
    h: 1,
    hp: 60,
    cost: 150,
    pow: 0,
    sight: 1,
    time: 3,
    req: ['hq', 'barracks'],
    fac: 'iron',
    mine: true
  },
  wturb: { n: 'Külək turbini', w: 1, h: 1, hp: 500, cost: 0, pow: 10, sight: 4, time: 0, req: ['__'] },
  shipyard: {
    n: 'Tərsanə',
    w: 3,
    h: 3,
    hp: 1000,
    cost: 1000,
    pow: -6,
    sight: 6,
    time: 14,
    req: ['hq', 'factory'],
    coast: true
  },
  super: {
    n: 'Super silah',
    w: 2,
    h: 2,
    hp: 900,
    cost: 2500,
    pow: -15,
    sight: 5,
    time: 25,
    req: ['hq', 'factory']
  }
};
export const U = {
  rifle: {
    n: 'Əsgər',
    hp: 60,
    cost: 100,
    spd: 36,
    range: 4,
    dmg: 9,
    rof: 0.75,
    arm: 'inf',
    wpn: 'bullet',
    from: 'barracks',
    time: 5,
    sight: 5,
    r: 6
  },
  rocket: {
    n: 'Raketçi',
    hp: 55,
    cost: 300,
    spd: 32,
    range: 5.5,
    dmg: 46,
    rof: 2.2,
    arm: 'inf',
    wpn: 'rocket',
    from: 'barracks',
    time: 7,
    sight: 6,
    r: 6
  },
  scout: {
    n: 'Patrul maşını',
    hp: 220,
    cost: 500,
    spd: 88,
    range: 4.5,
    dmg: 12,
    rof: 0.4,
    arm: 'veh',
    wpn: 'bullet',
    from: 'factory',
    time: 8,
    sight: 7,
    r: 10
  },
  tank: {
    n: 'Tank',
    hp: 440,
    cost: 800,
    spd: 48,
    range: 5,
    dmg: 46,
    rof: 1.5,
    arm: 'veh',
    wpn: 'shell',
    from: 'factory',
    time: 12,
    sight: 6,
    r: 12
  },
  heavy: {
    n: 'Ağır tank',
    hp: 760,
    cost: 1400,
    spd: 34,
    range: 5.5,
    dmg: 72,
    rof: 2.1,
    arm: 'veh',
    wpn: 'shell',
    from: 'factory',
    time: 18,
    sight: 6,
    r: 15
  },
  harv: {
    n: 'Toplayıcı',
    hp: 650,
    cost: 900,
    spd: 48,
    arm: 'veh',
    from: 'factory',
    time: 12,
    sight: 4,
    r: 13
  },
  drone: {
    n: 'Fırtına dronu',
    hp: 130,
    cost: 700,
    spd: 105,
    range: 4,
    dmg: 13,
    rof: 0.45,
    arm: 'air',
    wpn: 'laser',
    from: 'factory',
    time: 10,
    sight: 7,
    r: 9,
    fac: 'green',
    fly: true
  },
  gunboat: {
    n: 'Hücum katəri',
    hp: 260,
    cost: 600,
    spd: 80,
    range: 5,
    dmg: 14,
    rof: 0.4,
    arm: 'ship',
    wpn: 'bullet',
    from: 'shipyard',
    time: 9,
    sight: 7,
    r: 12,
    nav: true
  },
  frigate: {
    n: 'Freqat',
    hp: 700,
    cost: 1300,
    spd: 38,
    range: 8.5,
    dmg: 60,
    rof: 2.6,
    arm: 'ship',
    wpn: 'shell',
    from: 'shipyard',
    time: 16,
    sight: 8,
    r: 16,
    nav: true
  },
  mcv: {
    n: 'Səyyar qərargah',
    hp: 900,
    cost: 2500,
    spd: 30,
    arm: 'veh',
    from: 'factory',
    time: 20,
    sight: 5,
    r: 16
  },
  sniper: {
    n: 'Snayper',
    hp: 45,
    cost: 250,
    spd: 30,
    range: 7.5,
    dmg: 42,
    rof: 2.6,
    arm: 'inf',
    wpn: 'bullet',
    from: 'barracks',
    time: 7,
    sight: 8,
    r: 6
  },
  arty: {
    n: 'Artilleriya',
    hp: 300,
    cost: 1100,
    spd: 34,
    range: 10,
    dmg: 72,
    rof: 4.2,
    arm: 'veh',
    wpn: 'shell',
    from: 'factory',
    time: 16,
    sight: 5,
    r: 13
  },
  flame: {
    n: 'Alov tankı',
    hp: 520,
    cost: 900,
    spd: 40,
    range: 2.6,
    dmg: 16,
    rof: 0.18,
    arm: 'veh',
    wpn: 'fire',
    from: 'factory',
    time: 13,
    sight: 5,
    r: 12,
    fac: 'iron'
  }
};
export const MULT = {
  bullet: { inf: 1, veh: 0.25, bld: 0.2, air: 0.6, ship: 0.35 },
  rocket: { inf: 0.35, veh: 1.1, bld: 0.75, air: 1.3, ship: 1 },
  shell: { inf: 0.55, veh: 1, bld: 0.9, air: 0, ship: 1 },
  laser: { inf: 0.8, veh: 0.7, bld: 0.4, air: 1, ship: 0.7 },
  fire: { inf: 1.6, veh: 0.5, bld: 1.1, air: 0, ship: 0 }
};
export const LIST = {
  green: {
    b: ['power', 'refinery', 'barracks', 'factory', 'shipyard', 'turret', 'laser', 'super'],
    u: [
      'rifle',
      'rocket',
      'sniper',
      'scout',
      'tank',
      'heavy',
      'drone',
      'arty',
      'gunboat',
      'frigate',
      'harv',
      'mcv'
    ]
  },
  iron: {
    b: ['power', 'refinery', 'barracks', 'factory', 'shipyard', 'turret', 'mine', 'super'],
    u: [
      'rifle',
      'rocket',
      'sniper',
      'scout',
      'tank',
      'heavy',
      'flame',
      'arty',
      'gunboat',
      'frigate',
      'harv',
      'mcv'
    ]
  }
};
export const SUPT = 240;
/** Qülləsi gövdədən ayrı dönən bölmələr (u.ta ilə nişan alır). */
export const TURRET_U = new Set(['tank', 'heavy', 'arty', 'flame', 'frigate']);
export const UT = { sniper: 2, tank: 2, drone: 2, flame: 2, frigate: 2, arty: 3, heavy: 3 },
  POPU = { frigate: 3, arty: 3, heavy: 2, harv: 0, mcv: 0 },
  CAPS = [15, 30, 50],
  HQI = [3, 5, 8],
  TUPC = [0, 1000, 2000],
  TUPT = [0, 30, 45];
export const DIFF = [
  { inc: 0.7, spd: 0.75, first: 330, gap: 170, wave: 3 },
  { inc: 1, spd: 1, first: 230, gap: 140, wave: 4 },
  { inc: 1.35, spd: 1.3, first: 160, gap: 110, wave: 6 }
];

export const DEF_FIELDS = [
  [40, 42, 2.6, 300],
  [17, 15, 2.6, 300],
  [31, 23, 3.3, 420],
  [20, 37, 2.5, 320],
  [45, 14, 2.5, 320],
  [8, 30, 2.3, 300]
];
