window.Game = (() => {
  const T = 32,
    MW = 64,
    MH = 48,
    WW = MW * T,
    WH = MH * T,
    N = MW * MH,
    STEP = 1 / 60,
    CAP = 500;
  const $ = id => document.getElementById(id);
  const cv = $('gameCv'),
    ctx = cv.getContext('2d'),
    mini = $('mini'),
    mctx = mini.getContext('2d');
  const FAC = {
    green: { n: 'Yaşıl Cəbhə', m: '#2fd29a', d: '#146b4f', l: '#9cf3d2' },
    iron: { n: 'Dəmir Birlik', m: '#e4532f', d: '#7d2213', l: '#ffab8c' }
  };
  let fac = ['green', 'iron'];
  const col = t => FAC[fac[t]];
  const B = {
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
  const U = {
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
  const MULT = {
    bullet: { inf: 1, veh: 0.25, bld: 0.2, air: 0.6, ship: 0.35 },
    rocket: { inf: 0.35, veh: 1.1, bld: 0.75, air: 1.3, ship: 1 },
    shell: { inf: 0.55, veh: 1, bld: 0.9, air: 0, ship: 1 },
    laser: { inf: 0.8, veh: 0.7, bld: 0.4, air: 1, ship: 0.7 },
    fire: { inf: 1.6, veh: 0.5, bld: 1.1, air: 0, ship: 0 }
  };
  const LIST = {
    green: {
      b: ['power', 'refinery', 'barracks', 'factory', 'shipyard', 'turret', 'laser', 'super'],
      u: ['rifle', 'rocket', 'sniper', 'scout', 'tank', 'drone', 'arty', 'gunboat', 'frigate', 'harv', 'mcv']
    },
    iron: {
      b: ['power', 'refinery', 'barracks', 'factory', 'shipyard', 'turret', 'mine', 'super'],
      u: ['rifle', 'rocket', 'sniper', 'scout', 'tank', 'flame', 'arty', 'gunboat', 'frigate', 'harv', 'mcv']
    }
  };
  const SUPT = 240;
  const UT = { sniper: 2, tank: 2, drone: 2, flame: 2, frigate: 2, arty: 3 },
    POPU = { frigate: 3, arty: 3, harv: 0, mcv: 0 },
    CAPS = [15, 30, 50],
    HQI = [3, 5, 8],
    TUPC = [0, 1000, 2000],
    TUPT = [0, 30, 45];
  let META = null,
    SKM = false;
  const popOf = k => POPU[k] ?? (U[k].arm === 'inf' ? 1 : 2);
  function popUsed(t) {
    let n = 0;
    for (const e of ents) if (!e.dead && e.team === t && e.cat === 'u') n += popOf(e.type);
    for (const k in P[t].q) for (const q of P[t].q[k]) n += popOf(q.type);
    return n;
  }
  const popCap = t => CAPS[(P[t].tier || 1) - 1],
    hqInc = t => (SKM ? HQI[(P[t].tier || 1) - 1] : 3),
    ROM = ['', 'I', 'II', 'III'];
  function nameOf(k, team) {
    const f = fac[team];
    if (k === 'power') return f === 'iron' ? 'Neft generatoru' : 'Külək stansiyası';
    if (k === 'super') return f === 'iron' ? 'Raket silosu' : 'Tornado generatoru';
    return (B[k] || U[k]).n;
  }
  const armOf = e => (e.cat === 'b' ? 'bld' : U[e.type].arm),
    wpnOf = s => (s.cat === 'u' ? U[s.type] : B[s.type]).wpn,
    canHit = (s, e) => !!wpnOf(s) && MULT[wpnOf(s)][armOf(e)] > 0;
  const DIFF = [
    { inc: 0.7, spd: 0.75, first: 330, gap: 170, wave: 3 },
    { inc: 1, spd: 1, first: 230, gap: 140, wave: 4 },
    { inc: 1.35, spd: 1.3, first: 160, gap: 110, wave: 6 }
  ];
  let PB = [48, 36],
    EB = [9, 7];
  const DEF_FIELDS = [
    [40, 42, 2.6, 300],
    [17, 15, 2.6, 300],
    [31, 23, 3.3, 420],
    [20, 37, 2.5, 320],
    [45, 14, 2.5, 320],
    [8, 30, 2.3, 300]
  ];

  let FIELDS = DEF_FIELDS;
  const MISSIONS = [
    {
      name: 'Abşeron',
      tag: 'Şimal sahili, səhər',
      pos: [0.84, 0.45],
      diff: 0,
      seed: 4101,
      rock: 0.7,
      pb: [46, 34],
      eb: [16, 12],
      credits: 3000,
      ecredits: 0,
      seq: true,
      pbld: [['hq', 0, 0]],
      punits: [['rifle', 3]],
      ebld: [
        ['barracks', 0, 0],
        ['power', 3, 0],
        ['turret', 2, 4],
        ['turret', 5, 2]
      ],
      eunits: [['rifle', 4]],
      ai: { noBuild: true, noAttack: true, noTrain: true },
      brief:
        'Yaşıl Cəbhənin ilk bazası Abşeronun şimal sahilində qurulur. Yaxınlıqda Dəmir Birliyin kiçik postu var. Bazanı qur, ordu topla və postu təmizlə.',
      obj: [
        {
          t: 'build',
          type: 'power',
          txt: 'Külək stansiyası tik',
          hint: 'Sağdakı paneldən Külək stansiyasına bas. Hazır olanda yenidən bas və Qərargahın yanında yer seç.'
        },
        {
          t: 'build',
          type: 'refinery',
          txt: 'Emal zavodu tik',
          hint: 'Emal zavodunu neft yatağına yaxın qoy: yanında pulsuz toplayıcı gələcək.'
        },
        { t: 'build', type: 'barracks', txt: 'Kazarma tik', hint: 'Kazarma piyada hazırlayır.' },
        { t: 'army', n: 6, txt: '6 döyüşçü topla', hint: 'Ordu bölməsindən Əsgər və Raketçi hazırla.' },
        {
          t: 'destroy',
          txt: 'Düşmən postunu dağıt',
          hint: '"Ordu" düyməsi ilə hamını seç, sonra şimal-qərbdəki düşmən binalarına toxun.'
        }
      ],
      win: 'Abşeron azad olundu. Yaşıl Cəbhənin ilk bazası möhkəmdir.'
    },
    {
      name: 'Neft Daşları sahili',
      tag: 'Dənizə baxan neft yataqları',
      pos: [0.95, 0.64],
      diff: 1,
      seed: 5202,
      rock: 0.68,
      pb: [47, 36],
      eb: [10, 8],
      credits: 3000,
      limit: 720,
      pbld: [
        ['hq', 0, 0],
        ['power', 4, 0],
        ['refinery', 0, 4],
        ['barracks', 4, 3]
      ],
      punits: [
        ['rifle', 4],
        ['rocket', 2],
        ['tank', 1]
      ],
      ebld: [
        ['hq', 0, 0],
        ['power', 4, 0],
        ['refinery', 0, 4],
        ['barracks', 4, 3],
        ['refinery', 8, 7],
        ['turret', 6, 6],
        ['power', 8, 1]
      ],
      eunits: [
        ['rifle', 4],
        ['rocket', 2]
      ],
      ai: { next: 300 },
      brief:
        'Dəmir Birlik ordusunu sahildəki neft emal zavodları ilə maliyyələşdirir. 12 dəqiqə ərzində onların bütün emal zavodlarını dağıt: pulsuz qalan düşmən zəifləyəcək.',
      obj: [{ t: 'destroyType', type: 'refinery', txt: 'Düşmənin bütün emal zavodlarını dağıt' }],
      win: 'Düşmənin neft gəliri kəsildi. Dəmir Birlik zəiflədi.'
    },
    {
      name: 'Qobustan qayaları',
      tag: 'Qum fırtınası',
      pos: [0.46, 0.8],
      diff: 1,
      seed: 6303,
      rock: 0.56,
      pb: [50, 38],
      eb: [12, 10],
      credits: 0,
      ecredits: 1200,
      build: false,
      weather: { sand: true, sight: 2 },
      pbld: [],
      punits: [
        ['tank', 3],
        ['rocket', 3],
        ['rifle', 6],
        ['scout', 1]
      ],
      ebld: [
        ['hq', 0, 0],
        ['barracks', 4, 0],
        ['turret', 4, 4],
        ['turret', 14, 8],
        ['turret', 8, 18],
        ['turret', 22, 14]
      ],
      eunits: [
        ['rifle', 5],
        ['rocket', 2],
        ['flame', 1]
      ],
      ai: { noBuild: true, noAttack: true },
      reinf: [
        {
          t: 150,
          u: [
            ['tank', 2],
            ['rifle', 4]
          ]
        },
        {
          t: 330,
          u: [
            ['rocket', 3],
            ['tank', 1],
            ['scout', 1]
          ]
        }
      ],
      brief:
        'Qobustanın qədim qayaları arasında düşmənin müdafiə xətti var. Burada baza qurmaq olmur, qum fırtınası görüşü azaldır. Dəstənlə 4 müdafiə qülləsini və komandanlıq məntəqəsini məhv et. Kömək yoldadır.',
      obj: [
        { t: 'destroyType', type: 'turret', txt: '4 müdafiə qülləsini məhv et' },
        { t: 'destroyType', type: 'hq', txt: 'Komandanlıq məntəqəsini dağıt' }
      ],
      win: 'Qobustan keçidi açıldı. Qədim qayalar yenə sakitdir.'
    },
    {
      name: 'Sumqayıt gecəsi',
      tag: 'Gecə müdafiəsi',
      pos: [0.56, 0.22],
      diff: 1,
      seed: 7404,
      rock: 0.7,
      pb: [44, 32],
      eb: [8, 6],
      credits: 3500,
      weather: { night: true, sight: 1 },
      pbld: [
        ['hq', 0, 0],
        ['power', 4, 0],
        ['refinery', 0, 4],
        ['barracks', 4, 3],
        ['turret', -2, -2],
        ['power', -4, 1]
      ],
      punits: [
        ['rifle', 5],
        ['rocket', 2],
        ['tank', 2]
      ],
      ebld: [],
      eunits: [],
      ai: { noBuild: true, noAttack: true },
      waves: {
        start: 40,
        every: 45,
        base: 3,
        grow: 1.4,
        from: [
          [2, 4],
          [24, 1],
          [2, 24],
          [40, 1]
        ],
        types: ['rifle', 'rifle', 'rocket', 'scout', 'tank', 'flame']
      },
      brief:
        'Gecədir. Dəmir Birlik Sumqayıt sənaye zonasına dalğa-dalğa hücum edəcək. Qərargahı 8 dəqiqə qoru və səhərə qədər dayan.',
      obj: [
        { t: 'survive', s: 480, txt: 'Səhərə qədər dayan' },
        { t: 'protect', type: 'hq', txt: 'Qərargahı qoru', failTxt: 'Qərargah dağıldı.' }
      ],
      win: 'Səhər açıldı. Sumqayıt dayandı.'
    },
    {
      name: 'Şamaxı küləkləri',
      tag: 'Yağış altında',
      pos: [0.18, 0.3],
      diff: 1,
      seed: 8505,
      rock: 0.66,
      pb: [47, 37],
      eb: [10, 8],
      credits: 3000,
      weather: { rain: true },
      pbld: [
        ['hq', 0, 0],
        ['power', 4, 0],
        ['refinery', 0, 4]
      ],
      punits: [
        ['rifle', 4],
        ['tank', 2]
      ],
      vip: [
        [36, 28],
        [30, 34],
        [40, 22]
      ],
      ebld: [
        ['hq', 0, 0],
        ['power', 4, 0],
        ['refinery', 0, 4],
        ['barracks', 4, 3],
        ['factory', -1, 8],
        ['turret', 6, 6]
      ],
      eunits: [
        ['rifle', 4],
        ['tank', 1]
      ],
      ai: { next: 200, vipFirst: true },
      brief:
        'Şamaxı yaylasındakı külək turbinləri bütün regionu enerji ilə təmin edir. Yağış altında düşmən onları dağıtmağa gəlir. Ən azı 2 turbini qoru və düşmən bazasını məhv et.',
      obj: [
        {
          t: 'protect',
          type: 'vip',
          min: 2,
          txt: 'Ən azı 2 külək turbinini qoru',
          failTxt: 'Turbinlər dağıdıldı. Region enerjisiz qaldı.'
        },
        { t: 'destroy', txt: 'Düşmən bazasını məhv et' }
      ],
      win: 'Turbinlər fırlanır, Şamaxı işıqlıdır.'
    },
    {
      name: 'Bakı: son döyüş',
      tag: 'Alov Qüllələri altında',
      pos: [0.66, 0.58],
      diff: 2,
      seed: 9606,
      rock: 0.66,
      pb: [47, 36],
      eb: [9, 7],
      credits: 5000,
      weather: { tint: 'rgba(255,90,40,.07)' },
      pbld: [
        ['hq', 0, 0],
        ['power', 4, 0],
        ['refinery', 0, 4],
        ['barracks', 4, 3],
        ['power', -3, 0]
      ],
      punits: [
        ['rifle', 6],
        ['rocket', 3],
        ['tank', 3]
      ],
      ebld: [
        ['hq', 0, 0],
        ['power', 4, 0],
        ['refinery', 0, 4],
        ['barracks', 4, 3],
        ['factory', 8, 4],
        ['super', 8, 0],
        ['turret', 6, 8],
        ['turret', 10, 8],
        ['power', 12, 1],
        ['turret', 12, 5]
      ],
      eunits: [
        ['rifle', 6],
        ['rocket', 3],
        ['tank', 3],
        ['flame', 2]
      ],
      ai: { next: 180 },
      brief:
        'Hər şey Bakıda həll olunur. Dəmir Birlik Raket silosu ilə şəhəri hədəf alıb. Əvvəlcə silosu dağıt, sonra düşmənin bütün bazasını yerlə-yeksan et.',
      obj: [
        { t: 'destroyType', type: 'super', txt: 'Raket silosunu dağıt' },
        { t: 'destroy', txt: 'Dəmir Birliyin bazasını tam məhv et' }
      ],
      win: 'Bakı azaddır! Xəzər sahilində sülh bərqərar oldu.'
    }
  ];
  const IRON = [
    {
      name: 'Qaradağ çölləri',
      tag: 'Neft maqnatlarının yüksəlişi',
      pos: [0.55, 0.74],
      diff: 0,
      seed: 3111,
      rock: 0.68,
      pb: [46, 34],
      eb: [16, 12],
      credits: 3500,
      ecredits: 0,
      seq: true,
      pbld: [
        ['hq', 0, 0],
        ['power', 4, 0]
      ],
      punits: [['rifle', 3]],
      ebld: [
        ['barracks', 0, 0],
        ['power', 3, 0],
        ['turret', 2, 4],
        ['laser', 5, 2]
      ],
      eunits: [
        ['rifle', 3],
        ['drone', 1]
      ],
      ai: { noBuild: true, noAttack: true, noTrain: true },
      brief:
        'Qaradağın neft çölləri Dəmir Birliyə məxsusdur, amma Yaşıl Cəbhə burada post qurub. Emal zavodu və texnika zavodu tik, alov tankları hazırla və postu yandır.',
      obj: [
        {
          t: 'build',
          type: 'refinery',
          txt: 'Emal zavodu tik',
          hint: 'Emal zavodu neftdən pul qazandırır. Neft yatağına yaxın qoy.'
        },
        {
          t: 'build',
          type: 'barracks',
          txt: 'Kazarma tik',
          hint: 'Kazarma piyada hazırlayır və texnika zavodu üçün lazımdır.'
        },
        {
          t: 'build',
          type: 'factory',
          txt: 'Texnika zavodu tik',
          hint: 'Texnika zavodu Alov tankı hazırlayır.'
        },
        {
          t: 'have',
          type: 'flame',
          n: 2,
          txt: '2 Alov tankı hazırla',
          hint: 'Ordu bölməsində Alov tankını seç.'
        },
        {
          t: 'destroy',
          txt: 'Yaşıl Cəbhənin postunu dağıt',
          hint: 'Alov tankları binaları tez yandırır. Lazer qülləsindən ehtiyatlı ol.'
        }
      ],
      win: 'Qaradağ yenidən Dəmir Birliyindir. Neft axır.'
    },
    {
      name: 'Xəzər donanması',
      tag: 'Dənizdən zərbə',
      pos: [0.9, 0.28],
      diff: 1,
      seed: 3222,
      rock: 0.68,
      pb: [47, 36],
      eb: [40, 5],
      credits: 4000,
      pbld: [
        ['hq', 0, 0],
        ['power', 4, 0],
        ['refinery', 0, 4],
        ['barracks', 4, 3],
        ['factory', -4, 0],
        ['power', -4, 4]
      ],
      punits: [
        ['rifle', 4],
        ['tank', 2]
      ],
      ebld: [
        ['hq', 0, 0],
        ['power', 4, 0],
        ['refinery', -4, 0],
        ['barracks', 0, 4],
        ['laser', 6, 4],
        ['turret', 8, 2],
        ['laser', 2, 8]
      ],
      eunits: [
        ['rifle', 4],
        ['rocket', 2],
        ['drone', 2]
      ],
      ai: { next: 320 },
      brief:
        'Yaşıl Cəbhə şimal sahilində möhkəmlənib. Quru yolu qüllələrlə bağlıdır, amma dəniz açıqdır. Tərsanə tik, freqatlar hazırla və bazanı dənizdən bombala.',
      obj: [
        { t: 'build', type: 'shipyard', txt: 'Sahildə Tərsanə tik' },
        { t: 'have', type: 'frigate', n: 2, txt: '2 Freqat hazırla' },
        { t: 'destroy', txt: 'Şimal bazasını məhv et' }
      ],
      win: 'Donanmamız Xəzərə hakimdir.'
    },
    {
      name: 'Şirvan gecəsi',
      tag: 'Gecə basqını',
      pos: [0.3, 0.6],
      diff: 1,
      seed: 3333,
      rock: 0.62,
      pb: [50, 38],
      eb: [12, 10],
      credits: 0,
      ecredits: 1000,
      build: false,
      weather: { night: true, sight: 1 },
      pbld: [],
      punits: [
        ['flame', 3],
        ['tank', 3],
        ['rifle', 4],
        ['scout', 2]
      ],
      ebld: [
        ['hq', 0, 0],
        ['power', 4, 0],
        ['power', 8, 6],
        ['power', 16, 12],
        ['laser', 4, 4],
        ['laser', 12, 9],
        ['turret', 20, 16],
        ['barracks', 0, 5]
      ],
      eunits: [
        ['rifle', 4],
        ['rocket', 2],
        ['drone', 2]
      ],
      ai: { noBuild: true, noAttack: true },
      reinf: [
        {
          t: 180,
          u: [
            ['flame', 2],
            ['tank', 2]
          ]
        }
      ],
      brief:
        'Gecədir və Yaşıl Cəbhənin külək stansiyaları Şirvan düzündə tək qalıb. Baza qurmadan, dəstə ilə basqın et: bütün külək stansiyalarını və komandanlıq məntəqəsini dağıt.',
      obj: [
        { t: 'destroyType', type: 'power', txt: 'Bütün külək stansiyalarını dağıt' },
        { t: 'destroyType', type: 'hq', txt: 'Komandanlıq məntəqəsini dağıt' }
      ],
      win: 'Şirvan qaranlığa qərq oldu. Düşmən enerjisiz qaldı.'
    },
    {
      name: 'Sumqayıt səddi',
      tag: 'Dron dalğaları',
      pos: [0.5, 0.13],
      diff: 1,
      seed: 3444,
      rock: 0.7,
      pb: [44, 32],
      eb: [8, 6],
      credits: 3500,
      weather: { rain: true },
      pbld: [
        ['hq', 0, 0],
        ['power', 4, 0],
        ['refinery', 0, 4],
        ['barracks', 4, 3],
        ['turret', -2, -2],
        ['power', -4, 1],
        ['turret', 7, 7]
      ],
      punits: [
        ['rifle', 5],
        ['rocket', 3],
        ['tank', 2]
      ],
      ebld: [],
      eunits: [],
      ai: { noBuild: true, noAttack: true },
      waves: {
        start: 40,
        every: 45,
        base: 3,
        grow: 1.5,
        from: [
          [2, 4],
          [24, 1],
          [2, 24],
          [40, 1]
        ],
        types: ['rifle', 'drone', 'rocket', 'scout', 'drone', 'tank']
      },
      brief:
        'Yaşıl Cəbhə Sumqayıt zavodlarını geri almaq üçün dron dalğaları göndərir. Raketçilər və qüllələr dronlara qarşı ən yaxşı silahdır. 7 dəqiqə dayan.',
      obj: [
        { t: 'survive', s: 420, txt: '7 dəqiqə dayan' },
        { t: 'protect', type: 'hq', txt: 'Qərargahı qoru', failTxt: 'Qərargah dağıldı.' }
      ],
      win: 'Sədd dayandı. Zavodlar bizimdir.'
    },
    {
      name: 'Bakı: Dəmir yumruq',
      tag: 'Son hesablaşma',
      pos: [0.66, 0.58],
      diff: 2,
      seed: 3555,
      rock: 0.66,
      pb: [47, 36],
      eb: [9, 7],
      credits: 5000,
      weather: { tint: 'rgba(255,90,40,.07)' },
      pbld: [
        ['hq', 0, 0],
        ['power', 4, 0],
        ['refinery', 0, 4],
        ['barracks', 4, 3],
        ['power', -3, 0]
      ],
      punits: [
        ['rifle', 6],
        ['rocket', 3],
        ['tank', 3],
        ['flame', 2]
      ],
      ebld: [
        ['hq', 0, 0],
        ['power', 4, 0],
        ['refinery', 0, 4],
        ['barracks', 4, 3],
        ['factory', 8, 4],
        ['super', 8, 0],
        ['laser', 6, 8],
        ['laser', 10, 8],
        ['power', 12, 1],
        ['turret', 12, 5]
      ],
      eunits: [
        ['rifle', 6],
        ['rocket', 3],
        ['tank', 3],
        ['drone', 3]
      ],
      ai: { next: 180 },
      brief:
        'Yaşıl Cəbhənin son qalası Bakıdadır və Tornado generatoru şəhəri süpürməyə hazırdır. Generatoru dağıt, sonra bazanı yerlə-yeksan et.',
      obj: [
        { t: 'destroyType', type: 'super', txt: 'Tornado generatorunu dağıt' },
        { t: 'destroy', txt: 'Yaşıl Cəbhənin bazasını tam məhv et' }
      ],
      win: 'Bakı Dəmir Birliyin əlindədir. Xəzərin nefti bizimdir.'
    }
  ];
  let CUSTOM = null,
    MS = null,
    cine = null,
    WX = {},
    nightC = null,
    wxNode = null;
  const ter = new Uint8Array(N),
    res = new Uint16Array(N),
    res0 = new Uint16Array(N),
    occ = new Int32Array(N),
    vis = new Uint8Array(N),
    expl = new Uint8Array(N);
  let resTiles = [],
    terrC = null,
    miniT = null;
  const fogC = document.createElement('canvas');
  fogC.width = MW;
  fogC.height = MH;
  const fctx = fogC.getContext('2d'),
    fimg = fctx.createImageData(MW, MH);
  let ents = [],
    byId = new Map(),
    nid = 1,
    P = [],
    sel = [],
    cam = { x: 0, y: 0, z: 1 },
    time = 0,
    running = false,
    paused = false,
    over = false,
    D = DIFF[1],
    AI = {},
    dirty = false;
  let fx = [],
    proj = [],
    scorch = [],
    pings = [],
    specials = [],
    targeting = false,
    vetT = -99;
  let placing = null,
    amode = false,
    boxMode = false,
    hover = { x: 0, y: 0 },
    dragBox = null,
    keys = {},
    mouseAt = null,
    lastClick = { t: 0, type: '' };
  let ecoT = 0,
    VW = 0,
    VH = 0,
    dpr = 1,
    last = 0,
    acc = 0,
    visT = 0,
    aiT = 0,
    endT = 0,
    uiT = 0,
    miniTT = 0,
    smT = 0,
    alertT = -99,
    harvAlertT = -99,
    readyT = -99,
    stats = { built: 0, lost: 0, killed: 0 };
  const inb = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH,
    I = (x, y) => y * MW + x;
  let NAV = false;
  const pass = (x, y) => {
    if (!inb(x, y)) return false;
    const t = ter[I(x, y)];
    return NAV ? t === 2 || t === 4 : (t < 2 || t === 4) && !occ[I(x, y)];
  };
  const passW = (x, y) => x >= 0 && y >= 0 && x < WW && y < WH && pass((x / T) | 0, (y / T) | 0);
  const collide = (a, b) =>
    !!U[a.type].fly === !!U[b.type].fly &&
    !!U[a.type].nav === !!U[b.type].nav &&
    !(a.ghost > 0 || b.ghost > 0) &&
    !(a.team === b.team && (a.type === 'harv' || b.type === 'harv'));
  const adiff = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
  const turn = (a, b, m) => {
    const d = adiff(a, b);
    return Math.abs(d) <= m ? b : a + Math.sign(d) * m;
  };
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  const fmt = s => {
    s = Math.floor(s);
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  };
  function rng(s) {
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  }
  function vnoise(seed) {
    const r = rng(seed),
      G = new Float32Array(20 * 16);
    for (let i = 0; i < G.length; i++) G[i] = r();
    const g = (a, b) => G[Math.min(15, Math.max(0, b)) * 20 + Math.min(19, Math.max(0, a))],
      s = t => t * t * (3 - 2 * t);
    return (x, y) => {
      const xi = Math.floor(x),
        yi = Math.floor(y),
        xf = s(x - xi),
        yf = s(y - yi),
        a = g(xi, yi),
        b = g(xi + 1, yi),
        c = g(xi, yi + 1),
        d = g(xi + 1, yi + 1);
      return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf;
    };
  }

  /* ---------- map ---------- */
  function genMap(seed, rock = 0.66) {
    const n1 = vnoise(seed),
      n2 = vnoise(seed + 77);
    res.fill(0);
    res0.fill(0);
    for (let y = 0; y < MH; y++)
      for (let x = 0; x < MW; x++) {
        const i = I(x, y),
          coast = 55.5 + n2(y / 4, 2) * 4.5 - (y > 40 ? (y - 40) * 0.5 : 0);
        let t = x > coast ? 2 : x > coast - 1.8 ? 1 : 0;
        const dB = Math.min(
          Math.hypot(x - PB[0] - 1, y - PB[1] - 1),
          Math.hypot(x - EB[0] - 1, y - EB[1] - 1)
        );
        let dF = 99;
        for (const f of FIELDS) dF = Math.min(dF, Math.hypot(x - f[0], y - f[1]) - f[2]);
        if (t === 0 && n1(x / 3.6, y / 3.6) > rock && dB > 7.5 && dF > 2) t = 3;
        ter[i] = t;
      }
    for (const f of FIELDS)
      for (let y = f[1] - 4; y <= f[1] + 4; y++)
        for (let x = f[0] - 4; x <= f[0] + 4; x++) {
          if (!inb(x, y)) continue;
          const i = I(x, y),
            d = Math.hypot(x - f[0], y - f[1]) + n1(x / 2, y / 2) * 1.2 - 0.6;
          if (d < f[2] && ter[i] < 2) {
            ter[i] = 0;
            res[i] = res0[i] = Math.round(f[3] * 1.7 * (1 - (d / f[2]) * 0.4));
          }
        }
    let s = reach(PB);
    if (!s[I(EB[0], EB[1])]) {
      carve(PB, EB);
      s = reach(PB);
    }
    for (const f of FIELDS)
      if (!s[I(f[0], f[1])]) {
        carve([f[0], f[1]], [31, 23]);
        carve([31, 23], PB);
        s = reach(PB);
      }
    resTiles = [];
    for (let i = 0; i < N; i++) if (res[i]) resTiles.push(i);
  }
  function reach(from) {
    const seen = new Uint8Array(N),
      q = [I(from[0], from[1])];
    seen[q[0]] = 1;
    while (q.length) {
      const c = q.pop(),
        x = c % MW,
        y = (c / MW) | 0;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1]
      ]) {
        const nx = x + dx,
          ny = y + dy;
        if (!inb(nx, ny)) continue;
        const n = I(nx, ny);
        if (!seen[n] && (ter[n] < 2 || ter[n] === 4)) {
          seen[n] = 1;
          q.push(n);
        }
      }
    }
    return seen;
  }
  function carve(a, b) {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let s = 0; s <= d; s += 0.5) {
      const x = Math.round(a[0] + ((b[0] - a[0]) * s) / d),
        y = Math.round(a[1] + ((b[1] - a[1]) * s) / d);
      for (let oy = -1; oy <= 1; oy++)
        for (let ox = -1; ox <= 1; ox++)
          if (inb(x + ox, y + oy) && ter[I(x + ox, y + oy)] === 3) ter[I(x + ox, y + oy)] = 0;
    }
  }
  function renderTerrain(seed) {
    terrC = document.createElement('canvas');
    terrC.width = WW;
    terrC.height = WH;
    const g = terrC.getContext('2d'),
      r = rng(seed + 11),
      n = vnoise(seed + 33),
      p = PAL || PALS.sand;
    for (let y = 0; y < MH; y++)
      for (let x = 0; x < MW; x++) {
        const v = n(x / 2.5, y / 2.5);
        g.fillStyle = `hsl(${p.h + v * 12},${p.s + v * 12}%,${p.l + v * 9}%)`;
        g.fillRect(x * T, y * T, T, T);
      }
    for (let i = 0; i < 520; i++) {
      const x = r() * WW,
        y = r() * WH,
        rad = 24 + r() * 70,
        gr = g.createRadialGradient(x, y, 0, x, y, rad),
        c = r() < 0.5 ? p.dust[0] : p.dust[1];
      gr.addColorStop(0, c + '.2)');
      gr.addColorStop(1, c + '0)');
      g.fillStyle = gr;
      g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    for (let i = 0; i < 9000; i++) {
      g.fillStyle = r() < 0.5 ? p.speck[0] : p.speck[1];
      g.fillRect(r() * WW, r() * WH, 1 + r() * 2, 1 + r() * 2);
    }
    if (p.city)
      for (let i = 0; i < N; i++)
        if (deco[i] === 9 && ter[i] === 0) {
          const x = (i % MW) * T,
            y = ((i / MW) | 0) * T;
          g.fillStyle = '#4b4b4e';
          g.fillRect(x, y, T, T);
          g.fillStyle = 'rgba(255,255,255,.05)';
          g.fillRect(x + r() * 28, y + r() * 28, 4, 3);
        }
    if (p.city) {
      g.strokeStyle = 'rgba(235,225,190,.35)';
      g.lineWidth = 2;
      g.setLineDash([12, 12]);
      for (let k = 1; k < MW; k += 10) {
        g.beginPath();
        g.moveTo(k * T + T, 0);
        g.lineTo(k * T + T, WH);
        g.stroke();
      }
      for (let k = 1; k < MH; k += 10) {
        g.beginPath();
        g.moveTo(0, k * T + T);
        g.lineTo(WW, k * T + T);
        g.stroke();
      }
      g.setLineDash([]);
    }
    if (p.h > 60 && p.h < 100 && !p.city)
      for (let k = 0, tries = 0; k < 9 && tries < 200; tries++) {
        const tx = 2 + ((r() * (MW - 8)) | 0),
          ty = 2 + ((r() * (MH - 7)) | 0);
        let ok = true;
        for (let y = ty; y < ty + 4 && ok; y++)
          for (let x = tx; x < tx + 5; x++)
            if (
              ter[I(x, y)] !== 0 ||
              res[I(x, y)] ||
              Math.hypot(x - PB[0] - 2, y - PB[1] - 2) < 8 ||
              Math.hypot(x - EB[0] - 2, y - EB[1] - 2) < 8
            ) {
              ok = false;
              break;
            }
        if (!ok) continue;
        k++;
        g.save();
        g.translate(tx * T + 80, ty * T + 64);
        g.rotate((r() - 0.5) * 0.5);
        g.fillStyle = r() < 0.5 ? 'rgba(150,130,60,.35)' : 'rgba(90,110,40,.35)';
        g.fillRect(-76, -58, 152, 116);
        g.strokeStyle = 'rgba(60,50,20,.25)';
        g.lineWidth = 2;
        for (let yy = -54; yy < 58; yy += 8) {
          g.beginPath();
          g.moveTo(-76, yy);
          g.lineTo(76, yy);
          g.stroke();
        }
        g.strokeStyle = 'rgba(90,70,40,.6)';
        g.lineWidth = 2;
        g.strokeRect(-78, -60, 156, 120);
        g.restore();
      }
    if (ROADS.length) {
      for (const pass of [
        [26, 'rgba(0,0,0,.12)'],
        [22, p.road]
      ]) {
        g.strokeStyle = pass[1];
        g.lineWidth = pass[0];
        g.lineCap = 'round';
        g.lineJoin = 'round';
        for (const rd of ROADS) {
          g.beginPath();
          g.moveTo(rd[0][0] * T, rd[0][1] * T);
          for (let k = 1; k < rd.length - 1; k++) {
            const mx = (rd[k][0] + rd[k + 1][0]) / 2,
              my = (rd[k][1] + rd[k + 1][1]) / 2;
            g.quadraticCurveTo(rd[k][0] * T, rd[k][1] * T, mx * T, my * T);
          }
          const L = rd[rd.length - 1];
          g.lineTo(L[0] * T, L[1] * T);
          g.stroke();
        }
      }
      g.strokeStyle = 'rgba(110,86,52,.3)';
      g.lineWidth = 2;
      g.setLineDash([10, 14]);
      for (const rd of ROADS) {
        g.beginPath();
        g.moveTo(rd[0][0] * T, rd[0][1] * T);
        for (let k = 1; k < rd.length - 1; k++) {
          const mx = (rd[k][0] + rd[k + 1][0]) / 2,
            my = (rd[k][1] + rd[k + 1][1]) / 2;
          g.quadraticCurveTo(rd[k][0] * T, rd[k][1] * T, mx * T, my * T);
        }
        const L = rd[rd.length - 1];
        g.lineTo(L[0] * T, L[1] * T);
        g.stroke();
      }
      g.setLineDash([]);
    } else if (!p.city) {
      g.strokeStyle = 'rgba(212,188,138,.55)';
      g.lineWidth = 24;
      g.lineCap = 'round';
      g.beginPath();
      g.moveTo((PB[0] + 1.5) * T, (PB[1] + 1.5) * T);
      g.bezierCurveTo(36 * T, 42 * T, 28 * T, 18 * T, (EB[0] + 1.5) * T, (EB[1] + 1.5) * T);
      g.stroke();
      g.strokeStyle = 'rgba(110,86,52,.3)';
      g.lineWidth = 2;
      g.setLineDash([10, 14]);
      g.stroke();
      g.setLineDash([]);
    }
    for (let k = 0; k < 14; k++) {
      const x = r() * WW,
        y = r() * WH,
        i = I((x / T) | 0, (y / T) | 0);
      if (ter[i] !== 0 || res[i]) continue;
      const rad = 10 + r() * 16,
        gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, 'rgba(30,22,14,.5)');
      gr.addColorStop(0.7, 'rgba(50,38,24,.25)');
      gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr;
      g.beginPath();
      g.arc(x, y, rad, 0, 7);
      g.fill();
    }
    for (let k = 0, tries = 0; k < 5 && tries < 200; tries++) {
      const tx = 1 + ((r() * (MW - 2)) | 0),
        ty = 1 + ((r() * (MH - 2)) | 0),
        i = I(tx, ty);
      if (
        ter[i] !== 0 ||
        res[i] ||
        deco[i] === 9 ||
        Math.hypot(tx - PB[0], ty - PB[1]) < 8 ||
        Math.hypot(tx - EB[0], ty - EB[1]) < 8
      )
        continue;
      k++;
      g.save();
      g.translate(tx * T + 16, ty * T + 16);
      g.rotate(r() * 6.28);
      g.fillStyle = 'rgba(0,0,0,.3)';
      g.fillRect(-11, -7, 24, 16);
      g.fillStyle = '#3b3631';
      g.fillRect(-12, -8, 24, 16);
      g.fillStyle = '#2a2622';
      g.fillRect(-12, -9, 24, 3);
      g.fillRect(-12, 6, 24, 3);
      g.fillStyle = '#4a433b';
      g.beginPath();
      g.arc(0, 0, 6, 0, 7);
      g.fill();
      g.strokeStyle = '#2a2622';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(0, 0);
      g.lineTo(15, -3);
      g.stroke();
      g.restore();
    }
    // sea depth
    const depth = new Int16Array(N).fill(-1),
      q = [];
    for (let i = 0; i < N; i++)
      if (!isW(i)) {
        depth[i] = 0;
        q.push(i);
      }
    for (let qi = 0; qi < q.length; qi++) {
      const c = q[qi],
        x = c % MW,
        y = (c / MW) | 0;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1]
      ]) {
        const nx = x + dx,
          ny = y + dy;
        if (!inb(nx, ny)) continue;
        const k = I(nx, ny);
        if (depth[k] < 0) {
          depth[k] = depth[c] + 1;
          q.push(k);
        }
      }
    }
    const circ = (i, rad, col) => {
      g.fillStyle = col;
      g.beginPath();
      g.arc((i % MW) * T + 16, ((i / MW) | 0) * T + 16, rad, 0, 7);
      g.fill();
    };
    for (let i = 0; i < N; i++) if (ter[i] === 1 || isW(i)) circ(i, T * 0.95, '#d8c38c');
    for (let i = 0; i < N; i++) if (ter[i] === 1) circ(i, T * 0.6, '#e2cf9a');
    for (let i = 0; i < N; i++) if (isW(i)) circ(i, T * 0.82, '#2f7aa3');
    for (let i = 0; i < N; i++) if (isW(i) && depth[i] >= 2) circ(i, T * 0.8, '#286b92');
    for (let i = 0; i < N; i++) if (isW(i) && depth[i] >= 4) circ(i, T * 0.8, '#1f5a7e');
    for (let i = 0; i < N; i++) if (isW(i) && depth[i] >= 7) circ(i, T * 0.8, '#194c6c');
    g.strokeStyle = 'rgba(255,255,255,.35)';
    g.lineWidth = 2;
    for (let i = 0; i < N; i++)
      if (isW(i) && depth[i] === 1) {
        const x = (i % MW) * T + 16,
          y = ((i / MW) | 0) * T + 16;
        g.beginPath();
        g.arc(x - 6, y, 10 + r() * 4, -1, 1);
        g.stroke();
      }
    // bridges
    for (let i = 0; i < N; i++)
      if (ter[i] === 4) {
        const x = (i % MW) * T,
          y = ((i / MW) | 0) * T,
          w = (dx, dy) => {
            const xx = (i % MW) + dx,
              yy = ((i / MW) | 0) + dy;
            return inb(xx, yy) && ter[I(xx, yy)] !== 4;
          };
        g.fillStyle = 'rgba(0,0,0,.3)';
        g.fillRect(x + 3, y + 5, T, T);
        g.fillStyle = '#7d5e3c';
        g.fillRect(x, y, T, T);
        g.strokeStyle = 'rgba(60,40,20,.55)';
        g.lineWidth = 1.2;
        for (let k = 4; k < T; k += 6) {
          g.beginPath();
          if (w(1, 0) || w(-1, 0)) {
            g.moveTo(x, y + k);
            g.lineTo(x + T, y + k);
          } else {
            g.moveTo(x + k, y);
            g.lineTo(x + k, y + T);
          }
          g.stroke();
        }
        g.fillStyle = '#4e3a26';
        if (w(0, -1) && ter[i - MW] === 2) g.fillRect(x, y, T, 4);
        if (w(0, 1) && ter[i + MW] === 2) g.fillRect(x, y + T - 4, T, 4);
        if (w(-1, 0) && ter[i - 1] === 2) g.fillRect(x, y, 4, T);
        if (w(1, 0) && ter[i + 1] === 2) g.fillRect(x + T - 4, y, 4, T);
      }
    // rocks
    const rk = i => T * (0.62 + ((((i * 2654435761) >>> 0) % 1000) / 1000) * 0.38),
      ro = i => (((i * 40503) >>> 0) % 9) - 4;
    for (let i = 0; i < N; i++)
      if (ter[i] === 3 && !deco[i]) {
        const x = (i % MW) * T + 16 + ro(i),
          y = ((i / MW) | 0) * T + 16 + ro(i * 7);
        g.fillStyle = 'rgba(40,28,15,.35)';
        g.beginPath();
        g.arc(x + 7, y + 9, rk(i), 0, 7);
        g.fill();
      }
    for (let i = 0; i < N; i++)
      if (ter[i] === 3 && !deco[i]) {
        const x = (i % MW) * T + 16 + ro(i),
          y = ((i / MW) | 0) * T + 16 + ro(i * 7);
        g.fillStyle = '#7f7262';
        g.beginPath();
        g.arc(x, y, rk(i), 0, 7);
        g.fill();
      }
    for (let i = 0; i < N; i++)
      if (ter[i] === 3 && !deco[i]) {
        const x = (i % MW) * T + 16 + ro(i),
          y = ((i / MW) | 0) * T + 16 + ro(i * 7);
        g.fillStyle = '#9c8f7c';
        g.beginPath();
        g.arc(x - 4, y - 5, rk(i) * 0.68, 0, 7);
        g.fill();
      }
    for (let i = 0; i < N; i++)
      if (ter[i] === 3 && !deco[i]) {
        const x = (i % MW) * T + 16,
          y = ((i / MW) | 0) * T + 16;
        g.fillStyle = '#aaa092';
        g.beginPath();
        g.arc(x - 7 + r() * 4, y - 9 + r() * 3, 5 + r() * 4, 0, 7);
        g.fill();
        g.fillStyle = 'rgba(50,40,30,.4)';
        for (let k = 0; k < 4; k++) g.fillRect(x - 10 + r() * 20, y - 8 + r() * 18, 2, 2);
      }

    // trees
    for (let i = 0; i < N; i++)
      if (ter[i] === 3 && deco[i] === 1) {
        const x = (i % MW) * T + 16 + ((i * 37) % 7) - 3,
          y = ((i / MW) | 0) * T + 16 + ((i * 53) % 7) - 3;
        g.fillStyle = 'rgba(10,20,5,.35)';
        g.beginPath();
        g.ellipse(x + 6, y + 8, 15, 10, 0, 0, 7);
        g.fill();
      }
    for (let i = 0; i < N; i++)
      if (ter[i] === 3 && deco[i] === 1) {
        const x = (i % MW) * T + 16 + ((i * 37) % 7) - 3,
          y = ((i / MW) | 0) * T + 16 + ((i * 53) % 7) - 3;
        if (p.snow) {
          for (let k = 0; k < 2; k++) {
            const ox = k ? 9 : -5,
              oy = k ? 6 : -3,
              s = k ? 11 : 14;
            g.fillStyle = '#1d3a26';
            g.beginPath();
            g.moveTo(x + ox, y + oy - s);
            g.lineTo(x + ox + s * 0.75, y + oy + s * 0.6);
            g.lineTo(x + ox - s * 0.75, y + oy + s * 0.6);
            g.fill();
            g.fillStyle = '#2c5236';
            g.beginPath();
            g.moveTo(x + ox, y + oy - s);
            g.lineTo(x + ox + s * 0.2, y + oy + s * 0.6);
            g.lineTo(x + ox - s * 0.75, y + oy + s * 0.6);
            g.fill();
          }
        } else {
          for (let k = 0; k < 3; k++) {
            const ox = [-6, 6, 0][k],
              oy = [2, 4, -6][k],
              s = [10, 9, 11][k];
            g.fillStyle = `hsl(${p.bush[0] + k * 6},${p.bush[1] + 8}%,${20 + k * 3}%)`;
            g.beginPath();
            g.arc(x + ox, y + oy, s, 0, 7);
            g.fill();
          }
          g.fillStyle = 'rgba(255,255,200,.12)';
          g.beginPath();
          g.arc(x - 3, y - 8, 6, 0, 7);
          g.fill();
        }
      }
    // houses
    for (let i = 0; i < N; i++)
      if (ter[i] === 3 && deco[i] === 2) {
        const x = (i % MW) * T,
          y = ((i / MW) | 0) * T;
        g.fillStyle = 'rgba(0,0,0,.35)';
        g.fillRect(x + 5, y + 6, T, T);
      }
    for (let i = 0; i < N; i++)
      if (ter[i] === 3 && deco[i] === 2) {
        const x = (i % MW) * T,
          y = ((i / MW) | 0) * T,
          gid = ((i % MW) >> 1) * 977 + (((i / MW) | 0) >> 1) * 131,
          h = ((gid * 2654435761) >>> 0) % 100,
          hd = j =>
            ter[j] === 3 && deco[j] === 2 && ((j % MW) >> 1) * 977 + (((j / MW) | 0) >> 1) * 131 === gid,
          l = hd(i - 1) ? 0 : 2,
          r2 = hd(i + 1) ? 0 : 2,
          u = hd(i - MW) ? 0 : 2,
          d = hd(i + MW) ? 0 : 2;
        g.fillStyle = h < 50 ? '#8d7f70' : '#9c8a72';
        g.fillRect(x + l, y + u, T - l - r2, T - u - d);
        const L = l + 1,
          U2 = u + 1,
          Rr = r2 + 1,
          D2 = d + 1;
        if (h < 30) {
          g.fillStyle = '#3a332d';
          g.fillRect(x + L, y + U2, T - L - Rr, T - U2 - D2);
          g.fillStyle = '#6d5f52';
          for (let k = 0; k < 5; k++)
            g.fillRect(x + 4 + ((i + k * 7) % 20), y + 4 + ((i * 3 + k * 11) % 20), 5, 4);
        } else {
          g.fillStyle = h < 65 ? '#8e4a34' : h < 85 ? '#5f6a72' : '#7a6450';
          g.fillRect(x + L, y + U2, T - L - Rr, T - U2 - D2);
          g.fillStyle = 'rgba(255,255,255,.1)';
          if (((i / MW) | 0) % 2 === 0) g.fillRect(x + L, y + U2, T - L - Rr, T - U2 - D2);
          if (h % 4 === 0 && i % 3 === 0) {
            g.fillStyle = '#262220';
            g.beginPath();
            g.arc(x + 12 + (i % 9), y + 12 + (i % 8), 6, 0, 7);
            g.fill();
          }
        }
      }
    // bushes
    for (let k = 0; k < 160; k++) {
      const x = r() * WW,
        y = r() * WH,
        i = I((x / T) | 0, (y / T) | 0);
      if (ter[i] !== 0 || res[i]) continue;
      g.fillStyle = 'rgba(40,30,15,.3)';
      g.beginPath();
      g.arc(x + 2, y + 3, 5, 0, 7);
      g.fill();
      for (let j = 0; j < 4; j++) {
        g.fillStyle = `hsl(${70 + r() * 30},${30 + r() * 20}%,${28 + r() * 12}%)`;
        g.beginPath();
        g.arc(x + (r() - 0.5) * 7, y + (r() - 0.5) * 6, 2.5 + r() * 2.5, 0, 7);
        g.fill();
      }
    }
    // abandoned pump jacks
    for (let k = 0, tries = 0; k < 22 && tries < 500; tries++) {
      const tx = 1 + ((r() * (MW - 2)) | 0),
        ty = 1 + ((r() * (MH - 2)) | 0),
        i = I(tx, ty);
      if (ter[i] !== 0 || res[i]) continue;
      if (Math.hypot(tx - PB[0], ty - PB[1]) < 7 || Math.hypot(tx - EB[0], ty - EB[1]) < 7) continue;
      const x = tx * T + 16,
        y = ty * T + 16,
        a = r() * 0.6 - 0.3;
      k++;
      g.save();
      g.translate(x, y);
      g.fillStyle = 'rgba(0,0,0,.25)';
      g.fillRect(-12, 4, 26, 5);
      g.fillStyle = '#4a4743';
      g.fillRect(-12, 2, 24, 4);
      g.strokeStyle = '#3a3734';
      g.lineWidth = 2.4;
      g.beginPath();
      g.moveTo(-6, 3);
      g.lineTo(0, -10);
      g.lineTo(6, 3);
      g.stroke();
      g.rotate(a);
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(-13, -10);
      g.lineTo(12, -10);
      g.stroke();
      g.fillStyle = '#5b3a2a';
      g.beginPath();
      g.arc(13, -8, 4, -1.6, 1.6);
      g.fill();
      g.restore();
    }
    miniT = document.createElement('canvas');
    miniT.width = 192;
    miniT.height = 144;
    miniT.getContext('2d').drawImage(terrC, 0, 0, 192, 144);
  }

  /* ---------- named maps ---------- */
  const deco = new Uint8Array(N);
  let PAL = null,
    ROADS = [],
    PTS = [],
    MAPID = null,
    MAPNAV = true;
  const PALS = {
    sand: {
      h: 36,
      s: 24,
      l: 45,
      dust: ['rgba(110,88,52,', 'rgba(200,176,124,'],
      speck: ['rgba(60,45,25,.25)', 'rgba(235,215,165,.18)'],
      road: 'rgba(212,188,138,.55)',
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
  const MAPS = [
    {
      id: 'abseron',
      n: 'Abşeron sahili',
      d: 'Şərqdə dəniz, mərkəzdə zəngin neft. 2 dəniz platforması.',
      pal: 'sand',
      gen: genAbs
    },
    {
      id: 'kur',
      n: 'Kür çayı',
      d: 'Çay xəritəni ikiyə bölür. 3 körpü əsas keçiddir, çayda gəmilər üzür.',
      pal: 'grass',
      gen: genKur
    },
    {
      id: 'korfez',
      n: 'Xəzər körfəzi',
      d: 'Bazalar arasında körfəz. Quru yolu uzun, dəniz yolu qısadır.',
      pal: 'sand',
      gen: genKorfez
    },
    {
      id: 'adalar',
      n: 'Adalar',
      d: 'Üç ada, iki körpü. Dənizə kim hakimdirsə, o qalib gəlir.',
      pal: 'isle',
      gen: genAdalar
    },
    {
      id: 'qafqaz',
      n: 'Qafqaz keçidi',
      d: 'Dağlar, meşələr və 3 dar keçid. Dəniz yoxdur.',
      pal: 'mount',
      gen: genQafqaz,
      nonav: true
    },
    {
      id: 'seher',
      n: 'Şəhər xarabalıqları',
      d: 'Küçə döyüşləri, dağılmış binalar, cənubda liman.',
      pal: 'city',
      gen: genSeher
    }
  ];
  const isW = i => ter[i] === 2 || ter[i] === 4;
  function setT(x, y, t, d = 0) {
    if (inb(x, y)) {
      ter[I(x, y)] = t;
      deco[I(x, y)] = d;
    }
  }
  function clearLand(x0, y0, w, h) {
    for (let y = y0; y < y0 + h; y++)
      for (let x = x0; x < x0 + w; x++)
        if (inb(x, y) && !isW(I(x, y))) {
          ter[I(x, y)] = 0;
          deco[I(x, y)] = deco[I(x, y)] === 9 ? 9 : 0;
        }
  }
  function nearWater(x, y) {
    let best = null,
      bd = 1e9;
    for (let yy = 0; yy < MH; yy++)
      for (let xx = 0; xx < MW; xx++) {
        if (ter[I(xx, yy)] !== 2) continue;
        let deep = 1;
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1]
        ])
          if (!inb(xx + dx, yy + dy) || ter[I(xx + dx, yy + dy)] !== 2) deep = 0;
        const d = (xx - x) ** 2 + (yy - y) ** 2 + (deep ? 0 : 20);
        if (d < bd) {
          bd = d;
          best = [xx, yy];
        }
      }
    return best;
  }
  function addPt(n, x, y, sea) {
    if (sea) {
      const w = nearWater(x, y);
      if (!w) return;
      x = w[0];
      y = w[1];
    } else clearLand(x - 1, y - 1, 3, 3);
    PTS.push({
      n,
      tx: x,
      ty: y,
      x: x * T + 16,
      y: y * T + 16,
      sea,
      r: sea ? 3 * T : 2.6 * T,
      inc: sea ? 5 : 3,
      own: -1,
      prog: 0,
      c: [0, 0],
      L: String.fromCharCode(65 + PTS.length)
    });
  }
  function finishMap() {
    clearLand(PB[0] - 2, PB[1] - 2, 12, 11);
    clearLand(EB[0] - 2, EB[1] - 2, 12, 11);
    for (const f of FIELDS)
      for (let y = f[1] - 4; y <= f[1] + 4; y++)
        for (let x = f[0] - 4; x <= f[0] + 4; x++) {
          if (!inb(x, y)) continue;
          const i = I(x, y),
            d = Math.hypot(x - f[0], y - f[1]);
          if (d < f[2] && ter[i] < 2) {
            ter[i] = 0;
            deco[i] = 0;
            res[i] = res0[i] = Math.round(f[3] * 1.7 * (1 - (d / f[2]) * 0.4));
          }
        }
    let s = reach(PB);
    if (!s[I(EB[0], EB[1])]) {
      carve(PB, EB);
      s = reach(PB);
    }
    for (const f of FIELDS)
      if (!isW(I(f[0], f[1])) && !s[I(f[0], f[1])]) {
        carve([f[0], f[1]], PB);
        s = reach(PB);
      }
    for (const p of PTS)
      if (!p.sea && !s[I(p.tx, p.ty)]) {
        carve([p.tx, p.ty], PB);
        s = reach(PB);
      }
    resTiles = [];
    for (let i = 0; i < N; i++) if (res[i]) resTiles.push(i);
  }
  function forest(n, th, dens) {
    for (let y = 0; y < MH; y++)
      for (let x = 0; x < MW; x++) {
        const i = I(x, y);
        if (ter[i] === 0 && !deco[i] && n(x / 3, y / 3) > th && ((x * 7 + y * 13) % 10) / 10 < dens) {
          ter[i] = 3;
          deco[i] = 1;
        }
      }
  }
  function genAbs(seed) {
    PB = [48, 36];
    EB = [9, 7];
    FIELDS = DEF_FIELDS;
    genMap(seed, 0.66);
    const n = vnoise(seed + 9);
    forest(n, 0.72, 0.55);
    ROADS = [
      [
        [PB[0] + 1.5, PB[1] + 1.5],
        [36, 42],
        [28, 18],
        [EB[0] + 1.5, EB[1] + 1.5]
      ]
    ];
    addPt('Neft buruğu', 30, 6, false);
    addPt('Neft buruğu', 34, 40, false);
    addPt('Dəniz platforması', 62, 12, true);
    addPt('Dəniz platforması', 62, 28, true);
    finishMap();
  }
  function genKur(seed) {
    PB = [50, 36];
    EB = [6, 5];
    const n1 = vnoise(seed),
      n2 = vnoise(seed + 5),
      n3 = vnoise(seed + 19),
      ph = seed % 7;
    const cx = y => 31 + 5 * Math.sin(y / 7.5 + ph) + (n2(y / 4, 3) - 0.5) * 3;
    for (let y = 0; y < MH; y++)
      for (let x = 0; x < MW; x++) {
        const d = Math.abs(x - cx(y));
        let t = d < 2.2 ? 2 : d < 3.2 ? 1 : 0;
        if (t === 0 && n1(x / 3.4, y / 3.4) > 0.78) t = 3;
        setT(x, y, t);
      }
    forest(n3, 0.6, 0.75);
    const br = [];
    for (const by of [8, 24, 40]) {
      let xs = [];
      for (let y = by; y < by + 2; y++)
        for (let x = 0; x < MW; x++)
          if (ter[I(x, y)] === 2) {
            ter[I(x, y)] = 4;
            xs.push(x);
          }
      br.push([(Math.min(...xs) + Math.max(...xs)) / 2, by + 1]);
      for (let y = by - 1; y < by + 3; y++)
        for (let x = Math.min(...xs) - 4; x <= Math.max(...xs) + 4; x++)
          if (inb(x, y) && ter[I(x, y)] === 3) {
            ter[I(x, y)] = 0;
            deco[I(x, y)] = 0;
          }
    }
    FIELDS = [
      [42, 45, 2.5, 320],
      [20, 3, 2.5, 320],
      [18, 24, 3, 400],
      [45, 24, 3, 400],
      [46, 10, 2.5, 300],
      [14, 40, 2.5, 300]
    ];
    ROADS = [
      [[EB[0] + 4, EB[1] + 4], [14, 10], br[0], [44, 14], [PB[0] + 1, PB[1] + 1]],
      [[EB[0] + 4, EB[1] + 4], [18, 22], br[1], [44, 28], [PB[0] + 1, PB[1] + 1]],
      [[12, 30], br[2], [PB[0] + 1, PB[1] + 3]]
    ];
    addPt('Neft buruğu', 16, 28, false);
    addPt('Neft buruğu', 47, 20, false);
    addPt('Çay platforması', Math.round(cx(16)), 16, true);
    addPt('Çay platforması', Math.round(cx(32)), 32, true);
    finishMap();
  }
  function genKorfez(seed) {
    PB = [50, 6];
    EB = [6, 6];
    const n1 = vnoise(seed),
      n2 = vnoise(seed + 3),
      n3 = vnoise(seed + 21);
    for (let y = 0; y < MH; y++)
      for (let x = 0; x < MW; x++) {
        const w = 13 + (n2(y / 4, 1) - 0.5) * 4 - Math.max(0, y - 17) * 0.95,
          bot = 30 + (n2(x / 4, 5) - 0.5) * 3;
        const d = Math.abs(x - 32) - w;
        let t = d < 0 && y < bot ? 2 : d < 1.2 && y < bot + 1.2 ? 1 : 0;
        if (t === 0 && n1(x / 3.4, y / 3.4) > 0.73) t = 3;
        setT(x, y, t);
      }
    forest(n3, 0.66, 0.6);
    FIELDS = [
      [8, 22, 2.6, 320],
      [56, 22, 2.6, 320],
      [20, 40, 2.6, 320],
      [44, 40, 2.6, 320],
      [32, 43, 3, 440],
      [3, 40, 2.3, 300]
    ];
    ROADS = [
      [
        [PB[0] + 1.5, PB[1] + 5],
        [54, 30],
        [32, 39],
        [10, 30],
        [EB[0] + 1.5, EB[1] + 5]
      ]
    ];
    addPt('Neft buruğu', 32, 37, false);
    addPt('Neft buruğu', 13, 32, false);
    addPt('Neft buruğu', 51, 32, false);
    addPt('Dəniz platforması', 32, 4, true);
    addPt('Dəniz platforması', 26, 17, true);
    addPt('Dəniz platforması', 38, 17, true);
    finishMap();
  }
  function genAdalar(seed) {
    EB = [7, 19];
    PB = [49, 19];
    const n1 = vnoise(seed),
      n2 = vnoise(seed + 3),
      n3 = vnoise(seed + 17);
    const IS = [
      [14, 24, 11.5],
      [50, 24, 11.5],
      [32, 24, 5.8]
    ];
    for (let y = 0; y < MH; y++)
      for (let x = 0; x < MW; x++) {
        let m = 9;
        for (const [a, b, r] of IS)
          m = Math.min(m, Math.hypot(x - a, (y - b) * 1.05) / (r * (0.82 + n2(x / 3, y / 3) * 0.36)));
        let t = m < 0.9 ? 0 : m < 1 ? 1 : 2;
        if (t === 0 && n1(x / 3.4, y / 3.4) > 0.74) t = 3;
        setT(x, y, t);
      }
    forest(n3, 0.62, 0.6);
    for (let y = 23; y < 25; y++)
      for (let x = 18; x < 46; x++) if (ter[I(x, y)] === 2 && (x < 30 || x > 34)) ter[I(x, y)] = 4;
    for (let y = 22; y < 26; y++)
      for (let x = 18; x < 46; x++)
        if (ter[I(x, y)] === 3) {
          ter[I(x, y)] = 0;
          deco[I(x, y)] = 0;
        }
    FIELDS = [
      [13, 13, 2.4, 320],
      [16, 34, 2.4, 320],
      [51, 13, 2.4, 320],
      [49, 34, 2.4, 320],
      [32, 25, 3, 460]
    ];
    ROADS = [
      [
        [EB[0] + 1.5, EB[1] + 1.5],
        [24, 24],
        [32, 24],
        [40, 24],
        [PB[0] + 1.5, PB[1] + 1.5]
      ]
    ];
    addPt('Neft buruğu', 32, 21, false);
    addPt('Dəniz platforması', 32, 6, true);
    addPt('Dəniz platforması', 32, 42, true);
    addPt('Dəniz platforması', 3, 44, true);
    addPt('Dəniz platforması', 60, 3, true);
    finishMap();
  }
  function genQafqaz(seed) {
    PB = [50, 36];
    EB = [6, 4];
    const n1 = vnoise(seed),
      n2 = vnoise(seed + 3),
      n3 = vnoise(seed + 29);
    for (let y = 0; y < MH; y++)
      for (let x = 0; x < MW; x++) {
        let t = 0;
        const r = Math.abs(n1(x / 4, y / 4) - 0.5);
        if (r < 0.055 || n2(x / 3.2, y / 3.2) > 0.68) t = 3;
        if (Math.hypot(x - 15, (y - 40) * 1.3) < 3.6 + n3(x, y)) t = 2;
        else if (Math.hypot(x - 15, (y - 40) * 1.3) < 4.6) t = 1;
        setT(x, y, t);
      }
    forest(n3, 0.55, 0.8);
    const passes = [
      [
        [EB[0] + 4, EB[1] + 4],
        [18, 30],
        [PB[0] + 2, PB[1] + 2]
      ],
      [
        [EB[0] + 4, EB[1] + 4],
        [32, 22],
        [PB[0] + 2, PB[1] + 2]
      ],
      [
        [EB[0] + 4, EB[1] + 4],
        [46, 10],
        [PB[0] + 2, PB[1] + 2]
      ]
    ];
    for (const p of passes)
      for (let k = 0; k < p.length - 1; k++) {
        carve(p[k], p[k + 1]);
        carve([p[k][0] + 1, p[k][1]], [p[k + 1][0] + 1, p[k + 1][1]]);
      }
    for (let i = 0; i < N; i++) if (ter[i] !== 3 && deco[i] === 1) deco[i] = 0;
    FIELDS = [
      [16, 16, 2.5, 320],
      [46, 25, 2.5, 320],
      [30, 8, 2.5, 350],
      [34, 40, 2.5, 350],
      [8, 28, 2.4, 300],
      [57, 14, 2.4, 300]
    ];
    ROADS = passes;
    addPt('Neft buruğu', 18, 30, false);
    addPt('Neft buruğu', 32, 22, false);
    addPt('Neft buruğu', 46, 10, false);
    finishMap();
  }
  function genSeher(seed) {
    PB = [50, 29];
    EB = [5, 4];
    const n1 = vnoise(seed),
      n2 = vnoise(seed + 3);
    for (let y = 0; y < MH; y++)
      for (let x = 0; x < MW; x++) {
        const sea = 42.5 + (n2(x / 4, 2) - 0.5) * 2;
        let t = y > sea ? 2 : y > sea - 1.3 ? 1 : 0,
          d = 0;
        if (t === 0) {
          const st = x % 10 < 2 || y % 10 < 2;
          if (st) d = 9;
          else {
            const bx = (x / 10) | 0,
              by = (y / 10) | 0,
              kind = (bx * 7 + by * 13 + seed) % 5;
            const v = n1(x / 2.2, y / 2.2);
            if (kind <= 2 && v > 0.32 && x % 10 > 2 && x % 10 < 9 && y % 10 > 2 && y % 10 < 9)
              ((t = 3), (d = 2));
            else if (kind === 3 && v > 0.45) ((t = 3), (d = 1));
          }
        }
        setT(x, y, t, d);
      }
    for (const px of [18, 40])
      for (let y = 40; y < 47; y++)
        if (inb(px, y) && ter[I(px, y)] === 2) {
          ter[I(px, y)] = 4;
          if (ter[I(px + 1, y)] === 2) ter[I(px + 1, y)] = 4;
        }
    FIELDS = [
      [13, 25, 2.4, 320],
      [35, 15, 2.6, 350],
      [45, 25, 2.4, 320],
      [25, 35, 2.4, 320],
      [56, 15, 2.4, 300],
      [35, 35, 2.2, 300]
    ];
    ROADS = [];
    addPt('Neft buruğu', 21, 21, false);
    addPt('Neft buruğu', 41, 11, false);
    addPt('Neft buruğu', 31, 31, false);
    addPt('Liman platforması', 12, 46, true);
    addPt('Liman platforması', 52, 46, true);
    finishMap();
  }
  function genNamed(id, seed) {
    const m = MAPS.find(q => q.id === id) || MAPS[0];
    MAPID = m.id;
    MAPNAV = !m.nonav;
    PAL = PALS[m.pal];
    deco.fill(0);
    res.fill(0);
    res0.fill(0);
    ROADS = [];
    PTS = [];
    m.gen(seed);
    return m;
  }
  function mapPreview(id) {
    const sv = [PB, EB, FIELDS, MAPID, PAL, PTS, ROADS];
    genNamed(id, 4242);
    const c = document.createElement('canvas');
    c.width = MW * 4;
    c.height = MH * 4;
    const g = c.getContext('2d'),
      p = PAL;
    for (let y = 0; y < MH; y++)
      for (let x = 0; x < MW; x++) {
        const i = I(x, y),
          t = ter[i];
        g.fillStyle =
          t === 2
            ? '#2a6a90'
            : t === 4
              ? '#8a6a44'
              : t === 1
                ? '#d8c38c'
                : t === 3
                  ? deco[i] === 1
                    ? '#2f5a2a'
                    : deco[i] === 2
                      ? '#6b5a4c'
                      : p.snow
                        ? '#8f9088'
                        : '#7f7262'
                  : deco[i] === 9
                    ? '#4a4a4c'
                    : res[i]
                      ? '#2a1a30'
                      : `hsl(${p.h},${p.s}%,${p.l}%)`;
        g.fillRect(x * 4, y * 4, 4, 4);
      }
    g.strokeStyle = p.road;
    g.lineWidth = 2;
    for (const r of ROADS) {
      g.beginPath();
      g.moveTo(r[0][0] * 4, r[0][1] * 4);
      for (const q of r.slice(1)) g.lineTo(q[0] * 4, q[1] * 4);
      g.stroke();
    }
    g.fillStyle = '#2fd29a';
    g.fillRect(PB[0] * 4, PB[1] * 4, 12, 12);
    g.fillStyle = '#e4532f';
    g.fillRect(EB[0] * 4, EB[1] * 4, 12, 12);
    for (const q of PTS) {
      g.fillStyle = '#fff';
      g.beginPath();
      g.moveTo(q.tx * 4 + 2, q.ty * 4 - 3);
      g.lineTo(q.tx * 4 + 7, q.ty * 4 + 2);
      g.lineTo(q.tx * 4 + 2, q.ty * 4 + 7);
      g.lineTo(q.tx * 4 - 3, q.ty * 4 + 2);
      g.fill();
    }
    const url = c.toDataURL();
    [PB, EB, FIELDS, MAPID, PAL, PTS, ROADS] = sv;
    return url;
  }
  /* ---------- strategic points ---------- */
  function updPts(dt) {
    for (const p of PTS) {
      const c = [0, 0];
      for (const e of ents) {
        if (
          e.dead ||
          e.cat !== 'u' ||
          e.type === 'harv' ||
          e.type === 'mcv' ||
          U[e.type].fly ||
          !!U[e.type].nav !== p.sea
        )
          continue;
        if (Math.abs(e.x - p.x) < p.r && Math.abs(e.y - p.y) < p.r && Math.hypot(e.x - p.x, e.y - p.y) < p.r)
          c[e.team]++;
      }
      p.c = c;
      const dir = c[0] && !c[1] ? -1 : c[1] && !c[0] ? 1 : 0;
      if (dir)
        p.prog = Math.max(
          -1,
          Math.min(1, p.prog + ((dir * dt) / 7) * Math.min(2, 1 + 0.25 * (Math.max(c[0], c[1]) - 1)))
        );
      else if (!c[0] && !c[1] && p.own < 0) p.prog *= 1 - dt * 0.15;
      const pv = p.own;
      if (p.prog <= -1) p.own = 0;
      else if (p.prog >= 1) p.own = 1;
      else if ((p.own === 0 && p.prog > 0) || (p.own === 1 && p.prog < 0)) p.own = -1;
      if (p.own !== pv) {
        if (p.own === 0) {
          toast(p.n + ' ' + p.L + ' ələ keçirildi: +' + p.inc + '/san');
          sfx('ready');
        } else if (pv === 0) {
          toast(p.n + ' ' + p.L + ' itirildi!', 'bad');
          sfx('alarm');
          ping(p.x, p.y);
        } else if (p.own === 1) {
          toast('Düşmən ' + p.n + ' ' + p.L + ' nöqtəsini tutdu', 'bad');
          ping(p.x, p.y);
        }
      }
      if (p.own >= 0 && P[p.own]) P[p.own].credits += p.inc * dt * (p.own === 1 ? AI.inc : 1);
    }
  }
  function drawPts(c, t) {
    for (const p of PTS) {
      if (!expl[I(p.tx, p.ty)]) continue;
      const x = p.x,
        y = p.y,
        oc = p.own >= 0 ? col(p.own).m : '#e8e8e8';
      c.save();
      c.globalAlpha = 0.9;
      c.strokeStyle = oc;
      c.lineWidth = 2;
      c.setLineDash([6, 6]);
      c.lineDashOffset = -t * 8;
      c.beginPath();
      c.arc(x, y, p.r, 0, 7);
      c.stroke();
      c.setLineDash([]);
      c.globalAlpha = 0.1;
      c.fillStyle = oc;
      c.beginPath();
      c.arc(x, y, p.r, 0, 7);
      c.fill();
      c.restore();
      if (p.sea) {
        c.fillStyle = 'rgba(0,0,0,.3)';
        c.fillRect(x - 17, y - 11, 38, 30);
        c.strokeStyle = '#3d4247';
        c.lineWidth = 3;
        for (const [a, b] of [
          [-14, -10],
          [14, -10],
          [-14, 14],
          [14, 14]
        ]) {
          c.beginPath();
          c.moveTo(x + a, y + b);
          c.lineTo(x + a * 1.1, y + b + 6);
          c.stroke();
        }
        c.fillStyle = '#6c737a';
        c.fillRect(x - 18, y - 14, 36, 28);
        c.fillStyle = '#8a9198';
        c.fillRect(x - 16, y - 12, 32, 24);
        c.fillStyle = '#e0a22b';
        c.fillRect(x + 6, y + 4, 8, 6);
        c.strokeStyle = '#c7ccd1';
        c.lineWidth = 1.6;
        c.beginPath();
        c.moveTo(x - 10, y + 8);
        c.lineTo(x - 4, y - 24);
        c.lineTo(x + 2, y + 8);
        c.moveTo(x - 8, y);
        c.lineTo(x, y);
        c.moveTo(x - 6, y - 8);
        c.lineTo(x - 2, y - 8);
        c.stroke();
        c.fillStyle = 'rgba(255,140,40,' + (0.6 + 0.4 * Math.sin(t * 9)) + ')';
        c.beginPath();
        c.arc(x + 15, y - 14, 3, 0, 7);
        c.fill();
      } else {
        c.fillStyle = '#a08a62';
        for (let k = 0; k < 10; k++) {
          const a = (k / 10) * 6.28;
          c.beginPath();
          c.ellipse(x + Math.cos(a) * 15, y + Math.sin(a) * 12, 5, 3.4, a, 0, 7);
          c.fill();
        }
        c.fillStyle = '#4a4743';
        c.fillRect(x - 10, y + 2, 20, 4);
        c.strokeStyle = '#3a3734';
        c.lineWidth = 2.2;
        c.beginPath();
        c.moveTo(x - 5, y + 3);
        c.lineTo(x, y - 9);
        c.lineTo(x + 5, y + 3);
        c.stroke();
        const a = Math.sin(t * 2.2 + p.tx) * 0.3;
        c.save();
        c.translate(x, y - 9);
        c.rotate(a);
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(-11, 0);
        c.lineTo(10, 0);
        c.stroke();
        c.fillStyle = '#5b3a2a';
        c.beginPath();
        c.arc(11, 2, 4, -1.6, 1.6);
        c.fill();
        c.restore();
      }
      const fx0 = x + (p.sea ? -16 : -14),
        fy = y - (p.sea ? 30 : 24);
      c.strokeStyle = '#ddd';
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(fx0, fy + 20);
      c.lineTo(fx0, fy);
      c.stroke();
      c.fillStyle = oc;
      c.beginPath();
      c.moveTo(fx0, fy);
      c.lineTo(fx0 + 12 + Math.sin(t * 6) * 1.5, fy + 3);
      c.lineTo(fx0, fy + 7);
      c.fill();
      if (Math.abs(p.prog) > 0.01 && Math.abs(p.prog) < 1) {
        c.strokeStyle = 'rgba(0,0,0,.5)';
        c.lineWidth = 5;
        c.beginPath();
        c.arc(x, y, p.r - 6, 0, 7);
        c.stroke();
        c.strokeStyle = col(p.prog < 0 ? 0 : 1).m;
        c.lineWidth = 3;
        c.beginPath();
        c.arc(x, y, p.r - 6, -Math.PI / 2, -Math.PI / 2 + Math.abs(p.prog) * 6.283);
        c.stroke();
      }
      c.fillStyle = 'rgba(0,0,0,.65)';
      c.beginPath();
      c.arc(x + (p.sea ? 20 : 17), y - (p.sea ? 20 : 16), 8, 0, 7);
      c.fill();
      c.fillStyle = oc;
      c.font = '800 11px Nunito Sans,sans-serif';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(p.L, x + (p.sea ? 20 : 17), y - (p.sea ? 20 : 16) + 0.5);
    }
  }
  function aiPts(my, home) {
    if (!PTS.length) return;
    for (const p of PTS) {
      if (p.own === 1 && !p.c[0]) continue;
      const land = !p.sea,
        pool = home.filter(
          u =>
            !u.cap &&
            (u.order.t === 'idle' || u.order.t === 'move') &&
            !!U[u.type].nav === p.sea &&
            !U[u.type].fly
        );
      const sent = my.filter(u => u.cap === p.L && !u.dead).length;
      if (sent >= (p.c[0] ? 4 : 2)) continue;
      pool.sort((a, b) => dist(a, p) - dist(b, p));
      for (const u of pool.slice(0, (p.c[0] ? 4 : 2) - sent)) {
        u.cap = p.L;
        u.order = { t: 'amove', x: p.x + (Math.random() - 0.5) * 30, y: p.y + (Math.random() - 0.5) * 30 };
        pathTo(u, u.order.x, u.order.y);
      }
    }
    for (const u of my)
      if (u.cap) {
        const p = PTS.find(q => q.L === u.cap);
        if (p && p.own === 1 && !p.c[0] && u.order.t === 'idle' && Math.random() < 0.03) u.cap = null;
      }
    const idleS = my.filter(u => u.cat === 'u' && U[u.type].nav && !u.cap && u.order.t === 'idle');
    if (idleS.length >= 3 && Math.random() < 0.2) {
      let best = null,
        bd = 1e9;
      for (const e of ents) {
        if (e.dead || e.team !== 0 || e.type === 'mine') continue;
        const tx = e.cat === 'b' ? e.tx + 1 : (e.x / T) | 0,
          ty = e.cat === 'b' ? e.ty + 1 : (e.y / T) | 0;
        let w = null,
          wd = 99;
        for (let y = ty - 7; y <= ty + 7; y++)
          for (let x = tx - 7; x <= tx + 7; x++)
            if (inb(x, y) && ter[I(x, y)] === 2) {
              const d = Math.hypot(x - tx, y - ty);
              if (d < wd) {
                wd = d;
                w = [x, y];
              }
            }
        if (!w) continue;
        const d = Math.hypot(w[0] * T - idleS[0].x, w[1] * T - idleS[0].y) + (e.cat === 'b' ? 0 : 200);
        if (d < bd) {
          bd = d;
          best = w;
        }
      }
      if (best) {
        for (const u of idleS) {
          u.order = {
            t: 'amove',
            x: best[0] * T + 16 + (Math.random() - 0.5) * 40,
            y: best[1] * T + 16 + (Math.random() - 0.5) * 40
          };
          pathTo(u, u.order.x, u.order.y);
        }
        toast('Düşmən gəmiləri sahilə hücum edir!', 'bad');
        ping(best[0] * T, best[1] * T);
      }
    }
  }

  /* ---------- tutorial ---------- */
  let TUT = null,
    TUT_OUT = null;
  function tutSpot(type) {
    const hq = ents.find(e => e.team === 0 && e.type === 'hq' && !e.dead);
    if (!hq) return null;
    const d = B[type];
    let best = null,
      bd = 1e9;
    for (let y = hq.ty - 8; y <= hq.ty + 10; y++)
      for (let x = hq.tx - 10; x <= hq.tx + 10; x++) {
        if (!canPlace(0, type, x, y, 1)) continue;
        const dd = Math.hypot(x + d.w / 2 - hq.tx - 1.5, y + d.h / 2 - hq.ty - 1.5) + (x > hq.tx ? 2 : 0);
        if (dd < bd) {
          bd = dd;
          best = { x: (x + d.w / 2) * T, y: (y + d.h / 2) * T };
        }
      }
    return best;
  }
  function tutBuildStep(type, txt) {
    return {
      txt,
      hand: () => {
        const pl = P[0];
        if (placing === type) {
          const s = tutSpot(type);
          return s ? { w: s } : null;
        }
        if (tab !== 'b') return { el: document.querySelector('#side .tabs [data-tab="b"]') };
        return { el: btnEls[type] };
      },
      check: () => hasB(0, type)
    };
  }
  const TUT_STEPS = [
    {
      txt: 'Salam, komandir! Mən Leytenant <b>Aysel</b>. Sənə 3 dəqiqəyə döyüşməyi öyrədəcəyəm.<br>Xəritəni <b>barmaqla sürüşdür</b>, iki barmaqla yaxınlaşdır və uzaqlaşdır.',
      btn: 'Başlayaq'
    },
    {
      txt: 'Bunlar sənin əsgərlərindir. Onları seçmək üçün <b>əsgərlərə toxun</b> və ya sağdakı <b>Ordu</b> düyməsinə bas.',
      hand: () => ({ el: $('aAll') }),
      check: () => sel.some(e => e.cat === 'u' && e.team === 0)
    },
    {
      txt: 'Əla! İndi bayraqlı <b>B nöqtəsinə</b> toxun. Seçilmiş əsgərlər ora gedəcək.',
      hand: () => {
        const p = PTS.find(q => q.L === 'B');
        return p ? { w: { x: p.x, y: p.y } } : null;
      },
      check: () => {
        const p = PTS.find(q => q.L === 'B');
        return (
          p &&
          ents.some(e => !e.dead && e.team === 0 && e.cat === 'u' && e.type !== 'harv' && dist(e, p) < p.r)
        );
      },
      onFail: () => {
        if (!sel.length) return 'Əvvəlcə əsgərləri seç: Ordu düyməsinə bas.';
      }
    },
    {
      txt: 'Nöqtəni tutmaq üçün əsgərlər dairənin içində <b>bir neçə saniyə</b> dayanmalıdır. Tutulan nöqtə hər saniyə əlavə pul gətirir.',
      hand: () => {
        const p = PTS.find(q => q.L === 'B');
        return p ? { w: { x: p.x, y: p.y - 30 } } : null;
      },
      check: () => {
        const p = PTS.find(q => q.L === 'B');
        return p && p.own === 0;
      }
    },
    tutBuildStep(
      'power',
      'Nöqtə bizimdir! İndi baza quraq. Aşağıdakı <b>Külək stansiyası</b> kartına bas. Tikinti hazır olanda <b>yenidən bas</b> və Qərargahın yanında yer seç.'
    ),
    tutBuildStep(
      'refinery',
      'Stansiya enerji verir. İndi <b>Emal zavodu</b> tik: o, nefti pula çevirir və yanında pulsuz toplayıcı gəlir.'
    ),
    tutBuildStep('barracks', 'Pul axır! İndi əsgər hazırlamaq üçün <b>Kazarma</b> tik.'),
    {
      txt: 'Kazarma hazırdır. Aşağıda <b>Ordu</b> bölməsini aç və <b>3 Əsgər</b> hazırla.',
      init: () => {
        TUT.r0 =
          ents.filter(e => !e.dead && e.team === 0 && e.type === 'rifle').length + P[0].q.barracks.length;
      },
      hand: () =>
        tab !== 'u' ? { el: document.querySelector('#side .tabs [data-tab="u"]') } : { el: btnEls.rifle },
      check: () => ents.filter(e => !e.dead && e.team === 0 && e.type === 'rifle').length >= TUT.r0 + 3
    },
    {
      txt: 'Düşmən postu şimal-qərbdədir. <b>Ordu</b> düyməsinə bas, sonra <b>düşmən kazarmasına</b> toxun. Hamısı hücuma keçəcək!',
      hand: () => {
        const arm = ents.filter(q => !q.dead && q.team === 0 && q.cat === 'u' && q.type !== 'harv').length;
        if (sel.filter(q => q.cat === 'u').length < arm) return { el: $('aAll') };
        const e = ents.find(q => !q.dead && q.team === 1 && q.cat === 'b');
        return e ? { w: { x: e.x, y: e.y } } : null;
      },
      check: () => !ents.some(q => !q.dead && q.team === 1 && q.cat === 'b')
    }
  ];
  function tutStart() {
    wasTut = false;
    MS = null;
    CUSTOM = null;
    cine = null;
    $('cine').hidden = true;
    fac = ['green', 'iron'];
    D = DIFF[0];
    theme(0);
    begin(null, null, 'tut');
    $('facSub').textContent = 'Təlim';
    TUT = { i: -1, t: 0 };
    $('game').classList.add('tut');
    if (TUT_OUT)
      for (let y = TUT_OUT[1] - 4; y < TUT_OUT[1] + 8; y++)
        for (let x = TUT_OUT[0] - 4; x < TUT_OUT[0] + 9; x++) if (inb(x, y)) expl[I(x, y)] = 1;
    computeVis();
    tutNext();
  }
  function tutNext() {
    TUT.i++;
    TUT.t = 0;
    const s = TUT_STEPS[TUT.i];
    if (!s) {
      tutEnd(true);
      return;
    }
    if (s.init) s.init();
    const c = $('coach');
    c.hidden = false;
    $('coachTxt').innerHTML = s.txt;
    $('coachStep').textContent = 'Addım ' + (TUT.i + 1) + ' / ' + TUT_STEPS.length;
    const nb = $('coachNext');
    nb.hidden = !s.btn;
    nb.textContent = s.btn || '';
    c.style.animation = 'none';
    void c.offsetWidth;
    c.style.animation = '';
    if (TUT.i) sfx('ready');
  }
  function tutEnd(done) {
    if (!TUT) return;
    TUT = null;
    $('coach').hidden = true;
    $('hand').hidden = true;
    $('game').classList.remove('tut');
    document.querySelectorAll('.tutHi').forEach(e => e.classList.remove('tutHi'));
    try {
      localStorage.setItem('neft-tut', '1');
    } catch (e) {}
    if (done) endGame(true, 'Təlim tamamlandı!');
  }
  function tutTick(dt) {
    if (!TUT || over) return;
    const s = TUT_STEPS[TUT.i];
    if (!s) return;
    TUT.t += dt;
    if (s.check && s.check()) {
      tutNext();
      return;
    }
    const h = $('hand');
    document.querySelectorAll('.tutHi').forEach(e => e.classList.remove('tutHi'));
    const tg = s.hand && s.hand();
    if (!tg) {
      h.hidden = true;
      return;
    }
    let x, y;
    const vr = $('view').getBoundingClientRect();
    if (tg.el) {
      if (tg.el.offsetParent === null) {
        h.hidden = true;
        return;
      }
      const r = tg.el.getBoundingClientRect();
      x = r.left + r.width / 2 - vr.left;
      y = r.top + r.height * 0.55 - vr.top;
      tg.el.classList.add('tutHi');
    } else {
      x = (tg.w.x - cam.x) * cam.z;
      y = (tg.w.y - cam.y) * cam.z;
      const sm = VH < 520,
        key = Math.round(tg.w.x / 64) + ',' + Math.round(tg.w.y / 64);
      if ((x < 90 || x > VW - 90 || y < (sm ? 120 : 170) || y > VH - (sm ? 95 : 120)) && TUT.cKey !== key) {
        TUT.cKey = key;
        center(tg.w.x, tg.w.y + (sm ? 10 : 20));
        x = (tg.w.x - cam.x) * cam.z;
        y = (tg.w.y - cam.y) * cam.z;
      }
    }
    h.hidden = false;
    h.style.left = x + 'px';
    h.style.top = y + 'px';
  }

  /* ---------- entities ---------- */
  function mkPlayer(team, c) {
    return {
      team,
      tier: 1,
      tup: null,
      sup: 0,
      noH: 0,
      credits: c,
      pow: 0,
      use: 0,
      bq: null,
      q: { barracks: [], factory: [], shipyard: [] },
      shown: c
    };
  }
  function recalcPower() {
    for (const p of P) {
      p.pow = 0;
      p.use = 0;
    }
    for (const e of ents)
      if (e.cat === 'b' && !e.dead) {
        const v = e.type === 'power' && fac[e.team] === 'green' ? 25 : B[e.type].pow;
        if (v > 0) P[e.team].pow += v;
        else P[e.team].use -= v;
      }
  }
  function addB(team, type, tx, ty, anim) {
    const d = B[type],
      e = {
        id: nid++,
        cat: 'b',
        team,
        type,
        tx,
        ty,
        w: d.w,
        h: d.h,
        x: (tx + d.w / 2) * T,
        y: (ty + d.h / 2) * T,
        hp: d.hp,
        maxhp: d.hp,
        cool: 0,
        ta: Math.PI * 0.75,
        scan: 0,
        bt: anim ? 0 : 1,
        r: (Math.max(d.w, d.h) * T) / 2,
        tg: 0
      };
    ents.push(e);
    byId.set(e.id, e);
    if (!d.mine) for (let y = 0; y < d.h; y++) for (let x = 0; x < d.w; x++) occ[I(tx + x, ty + y)] = e.id;
    if (!d.mine)
      for (const u of ents)
        if (
          u.cat === 'u' &&
          !u.dead &&
          u.x > tx * T - 4 &&
          u.x < (tx + d.w) * T + 4 &&
          u.y > ty * T - 4 &&
          u.y < (ty + d.h) * T + 4
        ) {
          const f = nearestFree((u.x / T) | 0, (u.y / T) | 0, (u.x / T) | 0, (u.y / T) | 0);
          if (f) {
            u.x = f[0] * T + 16;
            u.y = f[1] * T + 16;
            u.path = [];
          }
        }
    if (type === 'refinery') {
      const dk = dock(e),
        h = addU(team, 'harv', dk[0], dk[1]);
      h.order = { t: 'harvest' };
      h.hs = 'seek';
    }
    recalcPower();
    if (type === 'super') {
      P[team].sup = 0;
      if (team === 1 && running) toast('Düşmən super silah tikdi! Onu dağıtmağa çalış.', 'bad');
    }
    return e;
  }
  function addU(team, type, x, y) {
    const d = U[type],
      e = {
        id: nid++,
        cat: 'u',
        team,
        type,
        x,
        y,
        a: -Math.PI / 2,
        ta: -Math.PI / 2,
        hp: d.hp,
        maxhp: d.hp,
        r: d.r,
        path: [],
        order: { t: type === 'harv' ? 'harvest' : 'idle' },
        hs: 'seek',
        cargo: 0,
        cool: Math.random() * 0.5,
        scanT: Math.random() * 0.5,
        repath: 0,
        guard: { x, y },
        stuck: 0,
        prog: 0,
        lx: x,
        ly: y,
        anim: Math.random() * 9,
        moving: false,
        mining: false,
        kills: 0,
        rank: 0,
        base: d.hp
      };
    if (fac[team] === 'iron' && d.arm === 'veh') e.hp = e.maxhp = e.base = Math.round(d.hp * 1.15);
    if (team === 0 && SKM && META && META.lv && META.lv[type] > 1) {
      e.lvm = 1 + 0.08 * (META.lv[type] - 1);
      e.hp = e.maxhp = e.base = Math.round(e.hp * e.lvm);
    }
    ents.push(e);
    byId.set(e.id, e);
    return e;
  }
  const hasB = (team, type) =>
    ents.some(e => !e.dead && e.team === team && e.cat === 'b' && e.type === type && e.bt >= 1);
  const reqOk = (team, type) =>
    !(team === 0 && MS && MS.cfg.build === false) &&
    (!B[type].fac || B[type].fac === fac[team]) &&
    B[type].req.every(r => hasB(team, r));
  function reqName(k) {
    if (MS && MS.cfg.build === false) return 'bu missiyada yoxdur';
    if (B[k]) {
      const m = B[k].req.find(r => !hasB(0, r));
      return m ? nameOf(m, 0) : '';
    }
    return SKM && (UT[k] || 1) > P[0].tier ? 'Qərargah ' + ROM[UT[k]] : nameOf(U[k].from, 0);
  }
  function dock(r) {
    let tx = r.tx + 1,
      ty = r.ty + r.h;
    if (!pass(tx, ty)) {
      const f = nearestFree(tx, ty, tx, ty);
      if (f) {
        tx = f[0];
        ty = f[1];
      }
    }
    return [tx * T + 16, ty * T + 16];
  }
  function nearestFree(gx, gy, sx, sy) {
    for (let r = 1; r < 9; r++) {
      let best = null,
        bd = 1e9;
      for (let y = gy - r; y <= gy + r; y++)
        for (let x = gx - r; x <= gx + r; x++) {
          if (Math.max(Math.abs(x - gx), Math.abs(y - gy)) !== r || !pass(x, y)) continue;
          const d = (x - sx) ** 2 + (y - sy) ** 2;
          if (d < bd) {
            bd = d;
            best = [x, y];
          }
        }
      if (best) return best;
    }
    return null;
  }

  /* ---------- pathfinding ---------- */
  const gS = new Float32Array(N),
    came = new Int32Array(N),
    stp = new Uint32Array(N),
    cls = new Uint32Array(N);
  let gen = 0;
  const hI = [],
    hF = [];
  function hpush(i, f) {
    hI.push(i);
    hF.push(f);
    let k = hI.length - 1;
    while (k > 0) {
      const p = (k - 1) >> 1;
      if (hF[p] <= hF[k]) break;
      [hI[p], hI[k]] = [hI[k], hI[p]];
      [hF[p], hF[k]] = [hF[k], hF[p]];
      k = p;
    }
  }
  function hpop() {
    const top = hI[0],
      li = hI.pop(),
      lf = hF.pop();
    if (hI.length) {
      hI[0] = li;
      hF[0] = lf;
      let k = 0;
      for (;;) {
        const l = 2 * k + 1,
          r = l + 1;
        let m = k;
        if (l < hI.length && hF[l] < hF[m]) m = l;
        if (r < hI.length && hF[r] < hF[m]) m = r;
        if (m === k) break;
        [hI[m], hI[k]] = [hI[k], hI[m]];
        [hF[m], hF[k]] = [hF[k], hF[m]];
        k = m;
      }
    }
    return top;
  }
  const DIRS = [
    [1, 0, 1],
    [-1, 0, 1],
    [0, 1, 1],
    [0, -1, 1],
    [1, 1, 1.414],
    [1, -1, 1.414],
    [-1, 1, 1.414],
    [-1, -1, 1.414]
  ];
  function astar(sx, sy, gx, gy) {
    sx = Math.max(0, Math.min(MW - 1, sx));
    sy = Math.max(0, Math.min(MH - 1, sy));
    gx = Math.max(0, Math.min(MW - 1, gx));
    gy = Math.max(0, Math.min(MH - 1, gy));
    if (!pass(gx, gy)) {
      const f = nearestFree(gx, gy, sx, sy);
      if (!f) return null;
      gx = f[0];
      gy = f[1];
    }
    const s = I(sx, sy),
      goal = I(gx, gy);
    if (s === goal) return [];
    gen++;
    hI.length = 0;
    hF.length = 0;
    const h = (x, y) => {
      const dx = Math.abs(x - gx),
        dy = Math.abs(y - gy);
      return Math.max(dx, dy) + 0.414 * Math.min(dx, dy);
    };
    stp[s] = gen;
    gS[s] = 0;
    came[s] = -1;
    hpush(s, h(sx, sy));
    let best = s,
      bh = h(sx, sy),
      it = 0,
      found = false;
    while (hI.length && it++ < 6000) {
      const c = hpop();
      if (c === goal) {
        found = true;
        break;
      }
      if (cls[c] === gen) continue;
      cls[c] = gen;
      const cx = c % MW,
        cy = (c / MW) | 0,
        hc = h(cx, cy);
      if (hc < bh) {
        bh = hc;
        best = c;
      }
      for (const [dx, dy, cost] of DIRS) {
        const nx = cx + dx,
          ny = cy + dy;
        if (!pass(nx, ny)) continue;
        if (dx && dy && (!pass(cx + dx, cy) || !pass(cx, cy + dy))) continue;
        const n = I(nx, ny);
        if (cls[n] === gen) continue;
        const ng = gS[c] + cost;
        if (stp[n] !== gen || ng < gS[n]) {
          stp[n] = gen;
          gS[n] = ng;
          came[n] = c;
          hpush(n, ng + h(nx, ny));
        }
      }
    }
    const end = found ? goal : best;
    if (end === s) return [];
    const out = [];
    for (let c = end; c !== s && c !== -1; c = came[c]) out.push([c % MW, (c / MW) | 0]);
    return out.reverse();
  }
  function los(ax, ay, bx, by) {
    const d = Math.hypot(bx - ax, by - ay),
      n = Math.ceil(d / 8);
    for (let i = 1; i <= n; i++) {
      const x = ax + ((bx - ax) * i) / n,
        y = ay + ((by - ay) * i) / n;
      if (!passW(x - 7, y - 7) || !passW(x + 7, y - 7) || !passW(x - 7, y + 7) || !passW(x + 7, y + 7))
        return false;
    }
    return true;
  }
  function pathTo(u, x, y, tgt) {
    NAV = !!(U[u.type] && U[u.type].nav);
    try {
      return pathTo0(u, x, y, tgt);
    } finally {
      NAV = false;
    }
  }
  function pathTo0(u, x, y, tgt) {
    if (U[u.type] && U[u.type].fly) {
      u.path = [[Math.max(8, Math.min(WW - 8, x)), Math.max(8, Math.min(WH - 8, y))]];
      u.stuck = 0;
      return true;
    }
    const p = astar((u.x / T) | 0, (u.y / T) | 0, (x / T) | 0, (y / T) | 0);
    u.stuck = 0;
    u.prog = 0;
    u.lx = u.x;
    u.ly = u.y;
    if (!p) {
      u.path = [];
      return false;
    }
    const pts = p.map(([tx, ty]) => [tx * T + 16, ty * T + 16]);
    if (!tgt && passW(x, y)) {
      if (pts.length) pts[pts.length - 1] = [x, y];
      else pts.push([x, y]);
    }
    const out = [];
    let cx = u.x,
      cy = u.y,
      i = 0;
    while (i < pts.length) {
      let j = pts.length - 1;
      while (j > i && !los(cx, cy, pts[j][0], pts[j][1])) j--;
      out.push(pts[j]);
      cx = pts[j][0];
      cy = pts[j][1];
      i = j + 1;
    }
    u.path = out;
    return true;
  }
  function moveAlong(u, dt) {
    NAV = !!U[u.type].nav;
    try {
      const r = moveAlong0(u, dt);
      if (NAV && u.moving && Math.random() < 0.25)
        fx.push({
          k: 'wk',
          x: u.x - Math.cos(u.a) * u.r,
          y: u.y - Math.sin(u.a) * u.r,
          l: 1.2,
          m: 1.2,
          s: u.r * 0.5
        });
      return r;
    } finally {
      NAV = false;
    }
  }
  function moveAlong0(u, dt) {
    if (!u.path.length) return true;
    const [px, py] = u.path[0],
      dx = px - u.x,
      dy = py - u.y,
      dd = Math.hypot(dx, dy),
      lastP = u.path.length === 1;
    if (dd < (lastP ? 3 : 10)) {
      u.path.shift();
      return !u.path.length;
    }
    const d = U[u.type],
      veh = d.arm === 'veh';
    let ang = Math.atan2(dy, dx);
    if (!d.fly) {
      const o = blocker(u, ang);
      if (o) {
        const ox = o.x - u.x,
          oy = o.y - u.y,
          cr = Math.cos(ang) * oy - Math.sin(ang) * ox;
        ang -= (cr >= 0 ? 1 : -1) * 1.1;
      }
    }
    u.a = veh ? turn(u.a, ang, 4.5 * dt) : ang;
    const sp = d.spd * dt * (Math.abs(adiff(u.a, ang)) > 1 ? 0.25 : 1),
      nx = u.x + Math.cos(u.a) * sp,
      ny = u.y + Math.sin(u.a) * sp;
    if (d.fly || passW(nx, ny)) {
      u.x = nx;
      u.y = ny;
    } else if (passW(nx, u.y)) u.x = nx;
    else if (passW(u.x, ny)) u.y = ny;
    u.moving = true;
    u.anim += dt;
    u.prog += dt;
    if (u.prog > 1) {
      const m = Math.hypot(u.x - u.lx, u.y - u.ly);
      u.lx = u.x;
      u.ly = u.y;
      u.prog = 0;
      if (m < 6) {
        u.ghost = 2.5;
        if (++u.stuck >= 2) {
          const L = u.path[u.path.length - 1];
          u.stuck = 0;
          if (!pathTo(u, L[0], L[1]) || !u.path.length) {
            u.path = [];
            return true;
          }
        }
      } else u.stuck = 0;
    }
    return false;
  }
  function blocker(u, ang) {
    const c = Math.cos(ang),
      s = Math.sin(ang);
    let best = null,
      bd = 1e9;
    for (const o of ents) {
      if (o === u || o.dead || o.cat !== 'u' || !collide(u, o)) continue;
      const ox = o.x - u.x,
        oy = o.y - u.y;
      if (Math.abs(ox) > 50 || Math.abs(oy) > 50) continue;
      const dd = Math.hypot(ox, oy),
        look = u.r + o.r + 10;
      if (dd > look || dd < 0.01) continue;
      if ((ox * c + oy * s) / dd < 0.55) continue;
      if (o.moving && Math.abs(adiff(o.a, ang)) < 0.7) continue;
      if (dd < bd) {
        bd = dd;
        best = o;
      }
    }
    return best;
  }
  function moveGroup(us, wx, wy, kind) {
    if (!us.length) return;
    NAV = !!U[us[0].type].nav;
    try {
      moveGroup0(us, wx, wy, kind);
    } finally {
      NAV = false;
    }
  }
  function moveGroup0(us, wx, wy, kind) {
    let gx = Math.max(0, Math.min(MW - 1, (wx / T) | 0)),
      gy = Math.max(0, Math.min(MH - 1, (wy / T) | 0));
    if (!pass(gx, gy)) {
      const f = nearestFree(gx, gy, gx, gy);
      if (!f) return;
      gx = f[0];
      gy = f[1];
    }
    const seen = new Uint8Array(N),
      q = [I(gx, gy)],
      tiles = [];
    seen[q[0]] = 1;
    for (let qi = 0; qi < q.length && tiles.length < us.length; qi++) {
      const c = q[qi];
      tiles.push(c);
      const x = c % MW,
        y = (c / MW) | 0;
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1]
      ]) {
        const nx = x + dx,
          ny = y + dy;
        if (!pass(nx, ny)) continue;
        const n = I(nx, ny);
        if (!seen[n]) {
          seen[n] = 1;
          q.push(n);
        }
      }
    }
    const pts = tiles.map(c => [(c % MW) * T + 16, ((c / MW) | 0) * T + 16]);
    if (passW(wx, wy)) pts[0] = [wx, wy];
    const order = [...us].sort((a, b) => Math.hypot(a.x - wx, a.y - wy) - Math.hypot(b.x - wx, b.y - wy));
    for (const u of order) {
      let bi = -1,
        bd = 1e9;
      for (let i = 0; i < pts.length; i++) {
        if (!pts[i]) continue;
        const d = Math.hypot(pts[i][0] - u.x, pts[i][1] - u.y);
        if (d < bd) {
          bd = d;
          bi = i;
        }
      }
      const p = bi >= 0 ? pts[bi] : [wx, wy];
      if (bi >= 0) pts[bi] = null;
      u.order = { t: u.type === 'harv' ? 'move' : kind, x: p[0], y: p[1] };
      u.raid = false;
      pathTo(u, p[0], p[1]);
    }
  }

  /* ---------- combat ---------- */
  function edgeDist(a, b) {
    if (b.cat === 'b') {
      const dx = Math.max(Math.abs(a.x - b.x) - (b.w * T) / 2, 0),
        dy = Math.max(Math.abs(a.y - b.y) - (b.h * T) / 2, 0);
      return Math.hypot(dx, dy);
    }
    return Math.max(0, dist(a, b) - b.r * 0.5);
  }
  function findEnemy(s, r) {
    let best = null,
      bd = 1e9;
    for (const e of ents) {
      if (e.dead || e.team === s.team || e.type === 'mine' || !canHit(s, e)) continue;
      let d = edgeDist(s, e);
      if (d > r) continue;
      if (e.cat === 'b') d += r * 0.6;
      if (e.type === 'harv') d += r * 0.3;
      if (d < bd) {
        bd = d;
        best = e;
      }
    }
    return best;
  }
  function fire(s, tg) {
    const d = s.cat === 'u' ? U[s.type] : B[s.type],
      pl = P[s.team];
    s.cool = d.rof * (s.cat === 'b' && pl.use > pl.pow ? 2 : 1) * (0.9 + Math.random() * 0.2);
    const turr =
        s.type === 'tank' || s.type === 'arty' || s.type === 'flame' || s.type === 'frigate' || s.cat === 'b',
      a = turr ? s.ta : s.a,
      ml =
        {
          arty: 27,
          sniper: 12,
          tank: 16,
          flame: 14,
          turret: 18,
          laser: 12,
          scout: 9,
          drone: 6,
          frigate: 20,
          gunboat: 12
        }[s.type] || 8,
      mx = s.x + Math.cos(a) * ml,
      my = s.y + Math.sin(a) * ml;
    const dmg = d.dmg * (1 + (s.rank || 0) * 0.25) * (s.lvm || 1) * MULT[d.wpn][armOf(tg)];
    if (d.wpn === 'bullet') {
      fx.push({
        k: 'tr',
        x: mx,
        y: my,
        x2: tg.x + (Math.random() - 0.5) * 8,
        y2: tg.y + (Math.random() - 0.5) * 8,
        l: 0.07,
        m: 0.07
      });
      fx.push({ k: 'mz', x: mx, y: my, l: 0.05, m: 0.05, s: 3 });
      hurt(tg, dmg, s);
      sfx('shot', s.x, s.y);
    } else if (d.wpn === 'laser') {
      fx.push({ k: 'lz', x: mx, y: my, x2: tg.x, y2: tg.y, l: 0.14, m: 0.14, c: col(s.team).l });
      hurt(tg, dmg, s);
      sfx('laser', s.x, s.y);
    } else if (d.wpn === 'fire') {
      for (let i = 0; i < 5; i++) {
        const k = 0.2 + Math.random() * 0.8;
        fx.push({
          k: 'fi',
          x: mx + (tg.x - mx) * k,
          y: my + (tg.y - my) * k,
          vx: (Math.random() - 0.5) * 24,
          vy: (Math.random() - 0.5) * 24,
          l: 0.35,
          m: 0.7,
          s: 3 + Math.random() * 4
        });
      }
      hurt(tg, dmg, s);
      for (const o of ents)
        if (
          !o.dead &&
          o !== tg &&
          o.team !== s.team &&
          o.cat === 'u' &&
          !U[o.type].fly &&
          Math.hypot(o.x - tg.x, o.y - tg.y) < 24
        )
          hurt(o, dmg * 0.5, s);
      sfx('flame', s.x, s.y);
    } else {
      proj.push({
        k: d.wpn,
        x: mx,
        y: my,
        tx: tg.x,
        ty: tg.y,
        id: tg.id,
        sp: d.wpn === 'shell' ? (s.type === 'arty' ? 300 : 440) : 250,
        dmg,
        src: s.id,
        a,
        spl: s.type === 'arty' ? d.dmg * (s.lvm || 1) : 0,
        tm: s.team
      });
      fx.push({ k: 'mz', x: mx, y: my, l: 0.08, m: 0.08, s: d.wpn === 'shell' ? 6 : 4 });
      sfx(d.wpn === 'shell' ? 'cannon' : 'rocket', s.x, s.y);
    }
  }
  function hurt(tg, dmg, src) {
    if (tg.dead) return;
    tg.hp -= dmg;
    tg.hitT = time;
    if (tg.team === 0 || (src && src.team === 0)) MUS.int = Math.min(1, MUS.int + 0.025);
    if (tg.team === 0) {
      if (tg.cat === 'b' && time - alertT > 12) {
        alertT = time;
        toast('Bazamız hücum altındadır!', 'bad');
        ping(tg.x, tg.y);
        sfx('alarm');
      } else if (tg.type === 'harv' && time - harvAlertT > 15) {
        harvAlertT = time;
        toast('Toplayıcımız hücum altındadır!', 'bad');
        ping(tg.x, tg.y);
      }
    }
    if (
      src &&
      !src.dead &&
      tg.cat === 'u' &&
      tg.type !== 'harv' &&
      (tg.order.t === 'idle' || (tg.order.t === 'attack' && tg.order.guard && !byId.get(tg.order.id)))
    )
      tg.order = { t: 'attack', id: src.id, guard: true };
    if (tg.team === 1 && src && !src.dead) AI.threat = { id: src.id, t: time };
    if (tg.hp <= 0) kill(tg, src);
  }
  function boom(x, y, s0 = 1, w = 0) {
    const s = s0 * (OPT.fxq ? 1 : 0.55);
    fx.push({ k: 'fl', x, y, l: 0.35, m: 0.35, s: 26 * s, w });
    for (let i = 0; i < 8 * s + 3; i++) {
      const a = Math.random() * 6.28,
        v = (20 + Math.random() * 60) * s;
      fx.push({
        k: 'fi',
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        l: 0.4 + Math.random() * 0.3,
        m: 0.7,
        s: (3 + Math.random() * 4) * s,
        w
      });
    }
    for (let i = 0; i < 5 * s + 2; i++) {
      const a = Math.random() * 6.28,
        v = (8 + Math.random() * 25) * s;
      fx.push({
        k: 'sm',
        x,
        y,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v - 8,
        l: 1 + Math.random(),
        m: 2,
        s: (5 + Math.random() * 6) * s,
        w: w + 0.1
      });
    }
  }
  function kill(e, src) {
    e.dead = true;
    dirty = true;
    byId.delete(e.id);
    sel = sel.filter(s => s !== e);
    if (src && !src.dead && src.cat === 'u' && src.team !== e.team) {
      src.kills++;
      const nr = src.kills >= 7 ? 2 : src.kills >= 3 ? 1 : 0;
      if (nr > src.rank) {
        src.rank = nr;
        src.maxhp = Math.round(src.base * (1 + nr * 0.25));
        src.hp = src.maxhp;
        fx.push({ k: 'tx', x: src.x, y: src.y - 18, l: 1.4, m: 1.4, s: nr === 2 ? 'Elit!' : 'Veteran!' });
        if (src.team === 0 && time - vetT > 4) {
          vetT = time;
          toast(U[src.type].n + ' rütbə qazandı: ' + (nr === 2 ? 'elit' : 'veteran'));
        }
      }
    }
    if (e.cat === 'b') {
      for (let y = 0; y < e.h; y++)
        for (let x = 0; x < e.w; x++) if (occ[I(e.tx + x, e.ty + y)] === e.id) occ[I(e.tx + x, e.ty + y)] = 0;
      for (let i = 0; i < e.w * e.h + 2; i++)
        boom(e.tx * T + Math.random() * e.w * T, e.ty * T + Math.random() * e.h * T, 1.3, i * 0.12);
      scorch.push({ x: e.x, y: e.y, r: Math.max(e.w, e.h) * T * 0.7 });
      recalcPower();
      sfx('bigboom', e.x, e.y);
    } else {
      const veh = U[e.type].arm === 'veh';
      boom(e.x, e.y, veh ? 1.2 : 0.45);
      if (veh) scorch.push({ x: e.x, y: e.y, r: 16 });
      sfx(veh ? 'boom' : 'shot', e.x, e.y);
    }
    if (e.type === 'hq' && e.team === 0 && !over)
      toast('Qərargah dağıldı! Texnika zavodunda Səyyar qərargah hazırla və yenidən qur.', 'bad');
    if (e.type === 'harv' && e.cargo > 0) {
      const w = src && src.team !== e.team ? src.team : 1 - e.team,
        v = Math.round(e.cargo / 2);
      P[w].credits += v;
      if (w === 0) {
        fx.push({ k: 'tx', x: e.x, y: e.y - 16, l: 1.6, m: 1.6, s: '+₼' + v });
        toast('Düşmən toplayıcısından ₼' + v + ' qənimət!');
        sfx('cash');
      }
    }
    if (e.team === 0) stats.lost++;
    else stats.killed++;
    if (scorch.length > 80) scorch.shift();
  }
  function ping(x, y) {
    pings.push({ x, y, t: time });
  }

  /* ---------- unit logic ---------- */
  function updUnit(u, dt) {
    const d = U[u.type];
    u.cool = Math.max(0, u.cool - dt);
    u.moving = false;
    u.mining = false;
    if (u.ghost > 0) u.ghost -= dt;
    if (u.rank === 2 && u.hp < u.maxhp) u.hp = Math.min(u.maxhp, u.hp + u.maxhp * 0.02 * dt);
    if (u.type === 'harv') {
      updHarv(u, dt);
      return;
    }
    const o = u.order;
    u.scanT -= dt;
    if (o.t === 'attack') {
      const tg = byId.get(o.id);
      if (!tg || tg.dead) {
        if (o.resume) {
          u.order = { t: 'amove', x: o.resume.x, y: o.resume.y };
          pathTo(u, o.resume.x, o.resume.y);
        } else if (o.guard) {
          u.order = { t: 'move', x: u.guard.x, y: u.guard.y };
          pathTo(u, u.guard.x, u.guard.y);
        } else {
          u.order = { t: 'idle' };
          u.path = [];
          u.guard = { x: u.x, y: u.y };
        }
        return;
      }
      if (!canHit(u, tg)) {
        u.order = { t: 'idle' };
        u.path = [];
        return;
      }
      if (edgeDist(u, tg) <= d.range * T) {
        u.path = [];
        aim(u, tg, dt);
      } else {
        if (o.guard && Math.hypot(u.x - u.guard.x, u.y - u.guard.y) > d.sight * T * 1.6) {
          u.order = { t: 'move', x: u.guard.x, y: u.guard.y };
          pathTo(u, u.guard.x, u.guard.y);
          return;
        }
        u.repath -= dt;
        if (u.repath <= 0 || !u.path.length) {
          u.repath = 1.2;
          pathTo(u, tg.x, tg.y, tg);
        }
        moveAlong(u, dt);
      }
    } else if (o.t === 'move') {
      if (moveAlong(u, dt)) {
        u.order = { t: 'idle' };
        u.guard = { x: u.x, y: u.y };
      }
    } else if (o.t === 'amove') {
      if (u.scanT <= 0) {
        u.scanT = 0.4;
        const e = findEnemy(u, d.sight * T);
        if (e) {
          u.order = { t: 'attack', id: e.id, resume: { x: o.x, y: o.y } };
          return;
        }
      }
      if (moveAlong(u, dt)) {
        u.order = { t: 'idle' };
        u.guard = { x: u.x, y: u.y };
      }
    } else if (u.scanT <= 0) {
      u.scanT = 0.5;
      const e = findEnemy(u, d.sight * T);
      if (e) u.order = { t: 'attack', id: e.id, guard: true };
    }
    if (
      (u.type === 'tank' || u.type === 'arty' || u.type === 'flame' || u.type === 'frigate') &&
      o.t !== 'attack'
    )
      u.ta = turn(u.ta, u.a, 2.5 * dt);
  }
  function aim(u, tg, dt) {
    const ang = Math.atan2(tg.y - u.y, tg.x - u.x);
    if (u.type === 'tank' || u.type === 'arty' || u.type === 'flame' || u.type === 'frigate') {
      u.ta = turn(u.ta, ang, 3.5 * dt);
      if (Math.abs(adiff(u.ta, ang)) < 0.12 && u.cool <= 0) fire(u, tg);
    } else {
      u.a = turn(u.a, ang, (u.type === 'scout' ? 6 : 14) * dt);
      if (Math.abs(adiff(u.a, ang)) < 0.2 && u.cool <= 0) fire(u, tg);
    }
  }
  function nearestRes(u) {
    let best = -1,
      bd = 1e9;
    for (const i of resTiles) {
      if (!res[i]) continue;
      const x = (i % MW) * T + 16,
        y = ((i / MW) | 0) * T + 16;
      let d = Math.hypot(x - u.x, y - u.y);
      for (const o of ents)
        if (o !== u && o.type === 'harv' && !o.dead && o.rt === i && (o.hs === 'go' || o.hs === 'mine'))
          d += 96;
      if (d < bd) {
        bd = d;
        best = i;
      }
    }
    return best;
  }
  function nearestOwn(u, type) {
    let b = null,
      bd = 1e9;
    for (const e of ents)
      if (!e.dead && e.team === u.team && e.type === type && e.bt >= 1) {
        const d = dist(u, e);
        if (d < bd) {
          bd = d;
          b = e;
        }
      }
    return b;
  }
  function updHarv(u, dt) {
    const o = u.order;
    if (o.t === 'move') {
      if (moveAlong(u, dt)) {
        u.order = { t: 'harvest' };
        u.hs = u.cargo >= CAP ? 'ret' : 'seek';
      }
      return;
    }
    const tc = i => [(i % MW) * T + 16, ((i / MW) | 0) * T + 16];
    switch (u.hs) {
      case 'seek': {
        if (u.cargo >= CAP) {
          u.hs = 'ret';
          break;
        }
        const t = nearestRes(u);
        if (t < 0) {
          if (u.cargo > 0) u.hs = 'ret';
          break;
        }
        u.rt = t;
        const c = tc(t);
        pathTo(u, c[0], c[1]);
        u.hs = 'go';
        break;
      }
      case 'go': {
        if (!res[u.rt]) {
          u.hs = 'seek';
          break;
        }
        if (moveAlong(u, dt)) {
          const c = tc(u.rt);
          u.hs = Math.hypot(u.x - c[0], u.y - c[1]) < 22 ? 'mine' : 'seek';
          u.mt = 0;
        }
        break;
      }
      case 'mine': {
        u.mining = true;
        u.mt += dt;
        if (u.mt >= 0.25) {
          u.mt = 0;
          const take = Math.min(25, res[u.rt], CAP - u.cargo);
          res[u.rt] -= take;
          u.cargo += take;
          if (Math.random() < 0.6)
            fx.push({
              k: 'du',
              x: u.x + Math.cos(u.a) * 12,
              y: u.y + Math.sin(u.a) * 12,
              vx: (Math.random() - 0.5) * 20,
              vy: (Math.random() - 0.5) * 20,
              l: 0.6,
              m: 0.6,
              s: 4
            });
          if (u.cargo >= CAP) u.hs = 'ret';
          else if (!res[u.rt]) u.hs = 'seek';
        }
        break;
      }
      case 'ret': {
        const r = nearestOwn(u, 'refinery');
        if (!r) break;
        u.ref = r.id;
        const dk = dock(r);
        pathTo(u, dk[0], dk[1]);
        u.hs = 'goret';
        break;
      }
      case 'goret': {
        const r = byId.get(u.ref);
        if (!r || r.dead) {
          u.hs = 'ret';
          break;
        }
        if (moveAlong(u, dt)) {
          const dk = dock(r);
          if (Math.hypot(u.x - dk[0], u.y - dk[1]) < 26) {
            u.hs = 'unload';
            u.mt = 0;
          } else u.hs = 'ret';
        }
        break;
      }
      case 'unload': {
        u.mt += dt;
        u.a = turn(u.a, -Math.PI / 2, 3 * dt);
        if (u.mt >= 1.2) {
          const v = Math.round(u.cargo * (u.team === 1 ? AI.inc : 1));
          P[u.team].credits += v;
          if (u.team === 0) {
            fx.push({ k: 'tx', x: u.x, y: u.y - 20, l: 1.4, m: 1.4, s: '+₼' + v });
            sfx('cash');
          }
          u.cargo = 0;
          u.hs = 'seek';
        }
        break;
      }
    }
  }
  function updTurret(b, dt) {
    b.cool -= dt;
    b.scan -= dt;
    const d = B[b.type];
    if (b.scan <= 0) {
      b.scan = 0.4;
      const e = findEnemy(b, d.range * T);
      b.tg = e ? e.id : 0;
    }
    const tg = byId.get(b.tg);
    if (tg && !tg.dead && edgeDist(b, tg) <= d.range * T) {
      const ang = Math.atan2(tg.y - b.y, tg.x - b.x);
      b.ta = turn(b.ta, ang, 3 * dt);
      if (Math.abs(adiff(b.ta, ang)) < 0.1 && b.cool <= 0) fire(b, tg);
    }
  }
  function updProj(dt) {
    for (const p of proj) {
      const tg = byId.get(p.id);
      if (p.k === 'rocket' && tg && !tg.dead) {
        p.tx = tg.x;
        p.ty = tg.y;
      }
      const dx = p.tx - p.x,
        dy = p.ty - p.y,
        d = Math.hypot(dx, dy),
        st = p.sp * dt;
      if (d <= st) {
        p.dead = true;
        boom(p.tx, p.ty, p.k === 'shell' ? 0.55 : 0.45);
        if (tg && !tg.dead) {
          const hit =
            tg.cat === 'b'
              ? Math.abs(p.tx - tg.x) < (tg.w * T) / 2 + 6 && Math.abs(p.ty - tg.y) < (tg.h * T) / 2 + 6
              : Math.hypot(tg.x - p.tx, tg.y - p.ty) < tg.r + 10;
          if (hit) hurt(tg, p.dmg, byId.get(p.src));
        }
        if (p.spl) {
          boom(p.tx, p.ty, 0.8);
          for (const o of ents)
            if (
              !o.dead &&
              o !== tg &&
              o.team !== p.tm &&
              !(o.cat === 'u' && U[o.type].fly) &&
              Math.hypot(o.x - p.tx, o.y - p.ty) < 40
            )
              hurt(o, p.spl * 0.45 * MULT.shell[armOf(o)], byId.get(p.src));
        }
      } else {
        p.x += (dx / d) * st;
        p.y += (dy / d) * st;
        p.a = Math.atan2(dy, dx);
        if (p.k === 'rocket' && Math.random() < 0.7)
          fx.push({ k: 'sm', x: p.x, y: p.y, vx: 0, vy: 0, l: 0.5, m: 0.5, s: 2.5 });
      }
    }
    proj = proj.filter(p => !p.dead);
  }
  function separate() {
    const cell = 48,
      grid = new Map();
    for (const e of ents)
      if (e.cat === 'u' && !e.dead) {
        const k = ((e.x / cell) | 0) + ((e.y / cell) | 0) * 100;
        let a = grid.get(k);
        if (!a) grid.set(k, (a = []));
        a.push(e);
      }
    for (const e of ents) {
      if (e.cat !== 'u' || e.dead) continue;
      NAV = !!U[e.type].nav;
      const cx = (e.x / cell) | 0,
        cy = (e.y / cell) | 0;
      for (let oy = -1; oy <= 1; oy++)
        for (let ox = -1; ox <= 1; ox++) {
          const a = grid.get(cx + ox + (cy + oy) * 100);
          if (!a) continue;
          for (const o of a) {
            if (o.id <= e.id || !collide(e, o)) continue;
            const dx = o.x - e.x,
              dy = o.y - e.y,
              d = Math.hypot(dx, dy) || 0.01,
              m = (e.r + o.r) * 0.8;
            if (d >= m) continue;
            const push = (m - d) / 2,
              nx = (dx / d) * push,
              ny = (dy / d) * push,
              ef = e.mining || e.hs === 'unload' ? 0 : 1,
              of = o.mining || o.hs === 'unload' ? 0 : 1,
              ek = of ? 1 : 2,
              ok = ef ? 1 : 2;
            if (of && passW(o.x + nx * ok, o.y + ny * ok)) {
              o.x += nx * ok;
              o.y += ny * ok;
            }
            if (ef && passW(e.x - nx * ek, e.y - ny * ek)) {
              e.x -= nx * ek;
              e.y -= ny * ek;
            }
          }
        }
    }
    NAV = false;
  }

  /* ---------- production ---------- */
  function updProd(pl, dt) {
    const f = (pl.use > pl.pow ? 0.5 : 1) * (pl.team === 1 ? AI.spd : 1);
    if (pl.bq && !pl.bq.done) {
      pl.bq.p += (dt * f) / B[pl.bq.type].time;
      if (pl.bq.p >= 1) {
        pl.bq.p = 1;
        pl.bq.done = true;
        if (pl.team === 0) {
          toast(nameOf(pl.bq.type, 0) + ' hazırdır. Yerləşdirmək üçün düyməyə bas.');
          sfx('ready');
        }
      }
    }
    for (const k of ['barracks', 'factory', 'shipyard']) {
      const q = pl.q[k];
      if (!q.length) continue;
      const prod = ents.find(e => !e.dead && e.team === pl.team && e.type === k && e.bt >= 1);
      if (!prod) continue;
      const it = q[0];
      it.p += (dt * f) / U[it.type].time;
      if (it.p >= 1) {
        q.shift();
        spawnFrom(prod, it.type);
      }
    }
  }
  function spawnFrom(b, type) {
    if (U[type].nav) {
      NAV = true;
      let q = null;
      for (let r = 1; r < 6 && !q; r++)
        for (let y = b.ty - r; y < b.ty + b.h + r && !q; y++)
          for (let x = b.tx - r; x < b.tx + b.w + r; x++)
            if (pass(x, y)) {
              q = [x, y];
              break;
            }
      NAV = false;
      if (!q) return;
      const u = addU(b.team, type, q[0] * T + 16, q[1] * T + 16);
      u.guard = { x: u.x, y: u.y };
      if (b.team === 0) {
        stats.built++;
        if (time - readyT > 1.5) {
          readyT = time;
          toast(U[type].n + ' hazırdır');
        }
        sfx('ready');
      }
      return;
    }
    let best = null,
      bd = 1e9;
    for (let y = b.ty - 1; y <= b.ty + b.h; y++)
      for (let x = b.tx - 1; x <= b.tx + b.w; x++) {
        if (x >= b.tx && x < b.tx + b.w && y >= b.ty && y < b.ty + b.h) continue;
        if (!pass(x, y)) continue;
        const d = Math.abs(x - (b.tx + b.w / 2 - 0.5)) + Math.abs(y - (b.ty + b.h)) * 0.5;
        if (d < bd) {
          bd = d;
          best = [x, y];
        }
      }
    if (!best) best = nearestFree(b.tx + 1, b.ty + b.h, b.tx + 1, b.ty + b.h) || [b.tx, b.ty + b.h];
    const u = addU(b.team, type, best[0] * T + 16, best[1] * T + 16);
    u.a = Math.PI / 2;
    if (type === 'harv') {
      u.order = { t: 'harvest' };
      u.hs = 'seek';
    } else if (b.team === 0) {
      const rp = b.rally || { x: u.x + (Math.random() - 0.5) * 48, y: u.y + 44 };
      u.order = { t: 'move', x: rp.x, y: rp.y };
      pathTo(u, rp.x, rp.y);
    } else if (type === 'mcv') {
    } else {
      const x = AI.rally.x + (Math.random() - 0.5) * 96,
        y = AI.rally.y + (Math.random() - 0.5) * 96;
      u.order = { t: 'move', x, y };
      pathTo(u, x, y);
    }
    if (b.team === 0) {
      stats.built++;
      if (time - readyT > 1.5) {
        readyT = time;
        toast(U[type].n + ' hazırdır');
      }
      sfx('ready');
    }
  }
  function canPlace(team, type, tx, ty, margin = 0) {
    const d = B[type];
    if (d.coast) {
      let ok = false;
      for (let y = ty - 1; y <= ty + d.h && !ok; y++)
        for (let x = tx - 1; x <= tx + d.w; x++)
          if (inb(x, y) && ter[I(x, y)] === 2) {
            ok = true;
            break;
          }
      if (!ok) return false;
    }
    if (d.mine) {
      if (!inb(tx, ty)) return false;
      const i = I(tx, ty);
      if (ter[i] >= 2 || occ[i] || (team === 0 && !expl[i])) return false;
      return !ents.some(e => !e.dead && e.type === 'mine' && e.tx === tx && e.ty === ty);
    }
    for (let y = ty - margin; y < ty + d.h + margin; y++)
      for (let x = tx - margin; x < tx + d.w + margin; x++) {
        if (!inb(x, y)) return false;
        const i = I(x, y),
          core = x >= tx && x < tx + d.w && y >= ty && y < ty + d.h;
        if (occ[i]) return false;
        if (core && (ter[i] >= 2 || res[i])) return false;
      }
    for (const e of ents)
      if (
        e.cat === 'u' &&
        !e.dead &&
        e.team !== team &&
        e.x > tx * T - 6 &&
        e.x < (tx + d.w) * T + 6 &&
        e.y > ty * T - 6 &&
        e.y < (ty + d.h) * T + 6
      )
        return false;
    for (const e of ents)
      if (e.cat === 'b' && !e.dead && e.team === team) {
        const gx = Math.max(0, e.tx - (tx + d.w), tx - (e.tx + e.w)),
          gy = Math.max(0, e.ty - (ty + d.h), ty - (e.ty + e.h));
        if (Math.max(gx, gy) <= 5) return true;
      }
    return false;
  }

  /* ---------- AI ---------- */
  function aiInit() {
    const X = fac[1] === 'green' ? 'laser' : 'turret';
    AI = {
      i: 0,
      order: [
        'factory',
        'power',
        'turret',
        'refinery',
        'power',
        X,
        'turret',
        'power',
        'super',
        X,
        'power',
        X
      ],
      next: D.first,
      wave: D.wave,
      rally: { x: 16 * T, y: 15 * T },
      inc: D.inc,
      spd: D.spd,
      threat: null,
      mineT: 120,
      navT: D.first + 150
    };
  }
  function aiThink() {
    const pl = P[1],
      my = ents.filter(e => e.team === 1 && !e.dead);
    if (!my.some(e => e.cat === 'b')) return;
    const has = t => my.some(e => e.type === t && (e.cat === 'u' || e.bt >= 1)),
      cnt = t => my.filter(e => e.type === t).length;
    if (!AI.noBuild && !pl.bq && has('hq')) {
      let ty = null;
      if (pl.use > pl.pow - 4 && pl.credits >= 300) ty = 'power';
      else
        for (const k of ['refinery', 'barracks'])
          if (!has(k) && reqOk(1, k)) {
            ty = k;
            break;
          }
      if (!ty && AI.i > 0 && !has('factory') && reqOk(1, 'factory')) ty = 'factory';
      if (!ty && AI.i < AI.order.length) {
        const c = AI.order[AI.i];
        if (reqOk(1, c)) {
          if (pl.credits >= B[c].cost + 150) {
            ty = c;
            AI.i++;
          }
        } else AI.i++;
      }
      if (ty && reqOk(1, ty) && pl.credits >= B[ty].cost) {
        pl.credits -= B[ty].cost;
        pl.bq = { type: ty, p: 0, done: false };
      }
    }
    if (pl.bq && pl.bq.done) {
      const s = aiSpot(pl.bq.type);
      if (s) {
        addB(1, pl.bq.type, s[0], s[1], true);
        pl.bq = null;
      }
    }
    if (
      !AI.noBuild &&
      has('factory') &&
      cnt('harv') < Math.min(4, cnt('refinery') + 1) &&
      !pl.q.factory.some(q => q.type === 'harv') &&
      pl.credits >= U.harv.cost
    ) {
      pl.credits -= U.harv.cost;
      pl.q.factory.push({ type: 'harv', p: 0 });
    }
    const reserve = AI.i < AI.order.length ? 350 : 0;
    const capd = SKM && popUsed(1) >= popCap(1) * [1, 1.25, 1.5][Math.max(0, DIFF.indexOf(D))],
      saving =
        capd ||
        (!has('hq') && !AI.noBuild && has('factory')) ||
        (MAPID && MAPNAV && !AI.noBuild && !AI.noAttack && time > AI.navT && has('factory'));
    if (!saving && !AI.noTrain && has('barracks') && pl.q.barracks.length < 2) {
      const r0 = Math.random(),
        ty = SKM && pl.tier >= 2 && r0 < 0.15 ? 'sniper' : r0 < 0.6 ? 'rifle' : 'rocket';
      if (pl.credits >= U[ty].cost + reserve) {
        pl.credits -= U[ty].cost;
        pl.q.barracks.push({ type: ty, p: 0 });
      }
    }
    if (!saving && !AI.noTrain && has('factory') && pl.q.factory.length < 2) {
      const rr = Math.random(),
        ty =
          SKM && pl.tier >= 3 && rr < 0.14
            ? 'arty'
            : fac[1] === 'green'
              ? rr < 0.5
                ? 'tank'
                : rr < 0.78
                  ? 'drone'
                  : 'scout'
              : rr < 0.55
                ? 'tank'
                : rr < 0.85
                  ? 'flame'
                  : 'scout';
      if (pl.credits >= U[ty].cost + reserve) {
        pl.credits -= U[ty].cost;
        pl.q.factory.push({ type: ty, p: 0 });
      }
    }
    if (!has('hq') && !AI.noBuild) {
      const mc = my.find(e => e.type === 'mcv');
      if (mc) {
        if (mc.order.t === 'idle' && !deployMCV(mc)) {
          const f = my.find(e => e.cat === 'b') || mc;
          const x = f.x + (Math.random() - 0.5) * 260,
            y = f.y + (Math.random() - 0.5) * 260;
          mc.order = { t: 'move', x, y };
          pathTo(mc, x, y);
        }
      } else if (has('factory') && !pl.q.factory.some(q => q.type === 'mcv') && pl.credits >= U.mcv.cost) {
        pl.credits -= U.mcv.cost;
        pl.q.factory.unshift({ type: 'mcv', p: 0 });
      }
    }
    const army = my.filter(e => e.cat === 'u' && e.type !== 'harv' && e.type !== 'mcv'),
      home = army.filter(e => !e.raid),
      hq = my.find(e => e.type === 'hq') || my.find(e => e.cat === 'b');
    let th = AI.threat && time - AI.threat.t < 8 ? byId.get(AI.threat.id) : null;
    if (!th)
      for (const e of ents)
        if (!e.dead && e.team === 0 && e.cat === 'u' && dist(e, hq) < 12 * T) {
          th = e;
          break;
        }
    if (th && !th.dead)
      for (const u of home)
        if (!U[u.type].nav && (u.order.t === 'idle' || u.order.t === 'move'))
          u.order = { t: 'attack', id: th.id };
    if (!AI.noAttack) aiPts(my, home);
    const wv = home.filter(u => !U[u.type].nav && !u.cap);
    if (!AI.noAttack && time >= AI.next) {
      if (wv.length >= AI.wave) {
        const tg = aiTarget(hq);
        if (tg) {
          for (const u of wv) {
            u.raid = true;
            u.order = { t: 'amove', x: tg.x, y: tg.y };
            pathTo(u, tg.x, tg.y);
          }
          toast('Düşmən ordusu hücuma keçdi!', 'bad');
          sfx('alarm');
          AI.wave += 2;
          AI.next = time + D.gap;
        }
      } else AI.next = time + 12;
    }
    for (const u of army)
      if (u.raid && u.order.t === 'idle') {
        const tg = aiTarget(u);
        if (tg) {
          u.order = { t: 'amove', x: tg.x, y: tg.y };
          pathTo(u, tg.x, tg.y);
        }
      }
    if (!AI.noBuild && fac[1] === 'iron' && time > AI.mineT && pl.credits >= 400 && has('barracks')) {
      AI.mineT = time + 25;
      for (let k = 0; k < 30; k++) {
        const a = Math.PI / 4 + (Math.random() - 0.5) * 1.4,
          r = 6 + Math.random() * 7,
          tx = Math.round(hq.tx + 1 + Math.cos(a) * r),
          ty = Math.round(hq.ty + 1 + Math.sin(a) * r);
        if (canPlace(1, 'mine', tx, ty)) {
          pl.credits -= 150;
          addB(1, 'mine', tx, ty);
          break;
        }
      }
    }
    for (const b of my) if (b.cat === 'b' && b.hp < b.maxhp * 0.6 && pl.credits > 800) b.repair = true;
    if (
      !capd &&
      !AI.noBuild &&
      !AI.noAttack &&
      time > AI.navT &&
      has('factory') &&
      pl.credits >= (MAPID ? 1200 : 1900)
    ) {
      AI.navT = time + (MAPID ? 130 : 170);
      if (MAPID && !MAPNAV) AI.navT = 1e9;
      let sp;
      if (MAPID) {
        const w = hq ? nearWater(hq.tx + 1, hq.ty + 1) : null;
        NAV = true;
        sp = w && (nearestFree(w[0], w[1], w[0], w[1]) || (pass(w[0], w[1]) ? w : null));
        NAV = false;
      } else {
        NAV = true;
        sp = nearestFree(MW - 1, 1, MW - 1, 1) || (pass(MW - 2, 2) ? [MW - 2, 2] : null);
        NAV = false;
      }
      if (sp) {
        pl.credits -= MAPID ? 1200 : 1900;
        const tg = aiTarget({ x: sp[0] * T, y: sp[1] * T });
        for (const t of ['gunboat', 'gunboat', 'frigate']) {
          NAV = true;
          const q = nearestFree(sp[0], sp[1] + 1, sp[0], sp[1] + 1) || sp;
          NAV = false;
          const u = addU(
            1,
            t,
            q[0] * T + 16 + (Math.random() - 0.5) * 20,
            q[1] * T + 16 + (Math.random() - 0.5) * 20
          );
          if (MAPID && PTS.some(p => p.sea)) continue;
          u.raid = true;
          if (tg) {
            u.order = { t: 'amove', x: tg.x, y: tg.y };
            pathTo(u, tg.x, tg.y);
          }
        }
        toast(MAPID ? 'Düşmən donanması dənizə çıxdı!' : 'Düşmən donanması şimal-şərqdən yaxınlaşır!', 'bad');
        ping(sp[0] * T, sp[1] * T);
        sfx('alarm');
      }
    }
    if (pl.sup >= SUPT && hasB(1, 'super')) {
      const tg = superTarget(0);
      if (tg) fireSuper(1, tg.x, tg.y);
    }
  }
  function superTarget(team) {
    let best = null,
      bs = -1;
    for (const e of ents)
      if (!e.dead && e.team === team && e.cat === 'b' && e.type !== 'mine') {
        let sc = 0;
        for (const o of ents)
          if (!o.dead && o.team === team && o.cat === 'b' && dist(o, e) < 160)
            sc += o.type === 'factory' || o.type === 'refinery' || o.type === 'super' ? 2 : 1;
        if (sc > bs) {
          bs = sc;
          best = e;
        }
      }
    return best;
  }
  function fireSuper(team, x, y) {
    P[team].sup = 0;
    if (fac[team] === 'green') {
      specials.push({ k: 'tor', x, y, cx: x, cy: y, t: 10, team, a: 0 });
      sfx('tornado');
    } else {
      specials.push({ k: 'nuke', x, y, t: 3.2, team });
      sfx('incoming');
    }
    MUS.int = 1;
    if (team === 1) {
      toast(fac[1] === 'green' ? 'Düşmən tornado buraxdı!' : 'Düşmən raketi gəlir!', 'bad');
      ping(x, y);
      sfx('alarm');
    } else sfx('ack');
  }
  function updSpecials(dt) {
    for (const s of specials) {
      s.t -= dt;
      if (s.k === 'tor') {
        s.a += dt;
        s.x = s.cx + Math.cos(s.a * 0.9) * 36 + Math.sin(s.a * 2.1) * 14;
        s.y = s.cy + Math.sin(s.a * 0.7) * 36;
        for (const e of ents) {
          if (e.dead || e.team === s.team || e.type === 'mine') continue;
          const d = e.cat === 'b' ? edgeDist(s, e) : dist(s, e);
          if (d < 64) {
            hurt(e, (e.cat === 'b' ? 150 : 230) * dt, null);
            if (e.cat === 'u' && !e.dead && !U[e.type].fly) {
              const a = Math.atan2(e.y - s.y, e.x - s.x) + 1.2,
                nx = e.x + Math.cos(a) * 40 * dt,
                ny = e.y + Math.sin(a) * 40 * dt;
              if (passW(nx, ny)) {
                e.x = nx;
                e.y = ny;
              }
            }
          }
        }
        if (Math.random() < 0.8)
          fx.push({
            k: 'du',
            x: s.x + (Math.random() - 0.5) * 60,
            y: s.y + (Math.random() - 0.5) * 60,
            vx: (Math.random() - 0.5) * 60,
            vy: -30,
            l: 0.8,
            m: 0.8,
            s: 6
          });
        if (s.t <= 0) s.dead = true;
      } else if (s.k === 'nuke' && s.t <= 0) {
        s.dead = true;
        for (let i = 0; i < 14; i++)
          boom(
            s.x + (Math.random() - 0.5) * 160,
            s.y + (Math.random() - 0.5) * 160,
            1.6,
            Math.random() * 0.5
          );
        boom(s.x, s.y, 3);
        scorch.push({ x: s.x, y: s.y, r: 130 });
        sfx('bigboom');
        for (const e of ents) {
          if (e.dead || e.team === s.team || e.type === 'mine') continue;
          const d = e.cat === 'b' ? edgeDist(s, e) : dist(s, e);
          if (d < 160) hurt(e, (e.cat === 'b' ? 1300 : 750) * (1 - d / 200), null);
        }
      }
    }
    specials = specials.filter(s => !s.dead);
  }
  function deployMCV(u) {
    const tx = Math.round(u.x / T - 1.5),
      ty = Math.round(u.y / T - 1.5);
    for (let y = ty; y < ty + 3; y++)
      for (let x = tx; x < tx + 3; x++) {
        if (!inb(x, y) || ter[I(x, y)] >= 2 || occ[I(x, y)] || res[I(x, y)]) return false;
      }
    for (const e of ents)
      if (
        e.cat === 'u' &&
        !e.dead &&
        e.team !== u.team &&
        e.x > tx * T - 6 &&
        e.x < (tx + 3) * T + 6 &&
        e.y > ty * T - 6 &&
        e.y < (ty + 3) * T + 6
      )
        return false;
    u.dead = true;
    dirty = true;
    byId.delete(u.id);
    sel = sel.filter(x => x !== u);
    addB(u.team, 'hq', tx, ty, true);
    if (u.team === 0) {
      toast('Qərargah yenidən quruldu!');
      sfx('place');
    }
    return true;
  }
  function sellB(b) {
    if (b.type === 'hq' || b.vip) {
      toast(b.vip ? 'Bu turbini satmaq olmaz' : 'Qərargahı satmaq olmaz');
      sfx('err');
      return;
    }
    const v = Math.round((B[b.type].cost * 0.5 * b.hp) / b.maxhp);
    P[b.team].credits += v;
    b.dead = true;
    dirty = true;
    byId.delete(b.id);
    sel = sel.filter(x => x !== b);
    if (!B[b.type].mine)
      for (let y = 0; y < b.h; y++)
        for (let x = 0; x < b.w; x++) if (occ[I(b.tx + x, b.ty + y)] === b.id) occ[I(b.tx + x, b.ty + y)] = 0;
    recalcPower();
    fx.push({ k: 'tx', x: b.x, y: b.y, l: 1.4, m: 1.4, s: '+₼' + v });
    for (let i = 0; i < 4; i++)
      fx.push({
        k: 'sm',
        x: b.x + (Math.random() - 0.5) * b.w * T,
        y: b.y + (Math.random() - 0.5) * b.h * T,
        vx: 0,
        vy: -10,
        l: 1.2,
        m: 1.2,
        s: 8
      });
    if (b.w * b.h >= 4) {
      const f = nearestFree(b.tx, b.ty + b.h, b.tx, b.ty + b.h);
      if (f) addU(b.team, 'rifle', f[0] * T + 16, f[1] * T + 16);
    }
    sfx('cash');
  }
  function aiTarget(from) {
    let b = null,
      bd = 1e9;
    if (AI.vipFirst)
      for (const e of ents)
        if (!e.dead && e.vip) {
          const d = dist(from, e);
          if (d < bd) {
            bd = d;
            b = e;
          }
        }
    if (b) return b;
    for (const e of ents)
      if (e.team === 0 && !e.dead && e.cat === 'b' && e.type !== 'mine') {
        const d = dist(from, e);
        if (d < bd) {
          bd = d;
          b = e;
        }
      }
    if (!b)
      for (const e of ents)
        if (e.team === 0 && !e.dead) {
          const d = dist(from, e);
          if (d < bd) {
            bd = d;
            b = e;
          }
        }
    return b;
  }
  function aiSpot(type) {
    const an = ents.filter(e => e.team === 1 && !e.dead && e.cat === 'b'),
      hq = an.find(e => e.type === 'hq') || an[0];
    if (!hq) return null;
    const d = B[type];
    for (let k = 0; k < 400; k++) {
      const r = 2 + k / 25,
        a = type === 'turret' ? Math.PI / 4 + (Math.random() - 0.5) * 1.8 : Math.random() * 6.283,
        tx = Math.round(hq.tx + 1 + Math.cos(a) * r * 1.3 - d.w / 2),
        ty = Math.round(hq.ty + 1 + Math.sin(a) * r - d.h / 2);
      if (canPlace(1, type, tx, ty, 1)) return [tx, ty];
    }
    return null;
  }

  /* ---------- vision ---------- */
  let REVEAL = false;
  function computeVis() {
    vis.fill(REVEAL ? 1 : 0);
    if (REVEAL) expl.fill(1);
    for (const e of ents) {
      if (e.dead || e.team !== 0) continue;
      const s = Math.max(
          2,
          (e.cat === 'u' ? U[e.type].sight : B[e.type].sight + Math.max(e.w, e.h) / 2) - (WX.sight || 0)
        ),
        cx = e.x / T,
        cy = e.y / T,
        r2 = s * s;
      for (let y = Math.max(0, Math.floor(cy - s)); y <= Math.min(MH - 1, Math.ceil(cy + s)); y++)
        for (let x = Math.max(0, Math.floor(cx - s)); x <= Math.min(MW - 1, Math.ceil(cx + s)); x++)
          if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= r2) {
            vis[I(x, y)] = 1;
            expl[I(x, y)] = 1;
          }
    }
    const d = fimg.data;
    for (let i = 0; i < N; i++) {
      d[i * 4] = 4;
      d[i * 4 + 1] = 6;
      d[i * 4 + 2] = 9;
      d[i * 4 + 3] = vis[i] ? 0 : expl[i] ? 150 : 255;
    }
    fctx.putImageData(fimg, 0, 0);
  }
  const seen = e =>
    e.team === 0 ||
    (e.type !== 'mine' &&
      (e.cat === 'u'
        ? vis[I(Math.min(MW - 1, (e.x / T) | 0), Math.min(MH - 1, (e.y / T) | 0))]
        : expl[I(e.tx, e.ty)] || expl[I(e.tx + e.w - 1, e.ty + e.h - 1)]));

  /* ---------- drawing ---------- */
  function rr(c, x, y, w, h, r) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
  }
  function slab(c, x, y, w, h, e1, e2) {
    c.fillStyle = e1;
    rr(c, x + 2, y + 2, w - 4, h - 4, 5);
    c.fill();
    c.fillStyle = e2;
    rr(c, x + 4, y + 4, w - 8, h - 8, 4);
    c.fill();
  }
  function tank3(c, x, y, r, tc) {
    const g = c.createRadialGradient(x - r * 0.35, y - r * 0.35, 1, x, y, r);
    g.addColorStop(0, '#d5dadd');
    g.addColorStop(1, '#737a80');
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, r, 0, 7);
    c.fill();
    c.strokeStyle = tc;
    c.lineWidth = 2;
    c.beginPath();
    c.arc(x, y, r - 2, 0, 7);
    c.stroke();
    c.fillStyle = '#5d646a';
    c.beginPath();
    c.arc(x, y, r * 0.35, 0, 7);
    c.fill();
  }
  function drawBuilding(c, b, t) {
    const x0 = b.tx * T,
      y0 = b.ty * T,
      w = b.w * T,
      h = b.h * T,
      tc = col(b.team),
      red = fac[b.team] === 'iron';
    c.save();
    if (b.bt < 1) {
      c.beginPath();
      c.rect(x0 - 30, y0 + h + 6 - (h + 40) * b.bt, w + 60, h + 60);
      c.clip();
    }
    if (b.type !== 'mine') {
      c.fillStyle = 'rgba(0,0,0,.3)';
      rr(c, x0 + 7, y0 + 8, w - 4, h - 4, 6);
      c.fill();
    }
    switch (b.type) {
      case 'hq': {
        slab(c, x0, y0, w, h, red ? '#5c524c' : '#555c63', '#6c737a');
        c.fillStyle = red ? '#8a7c72' : '#848b92';
        rr(c, x0 + 10, y0 + 12, w - 36, h - 26, 4);
        c.fill();
        c.fillStyle = red ? '#9e8f84' : '#9aa1a8';
        c.fillRect(x0 + 10, y0 + 12, w - 36, 6);
        c.fillStyle = 'rgba(170,225,255,.75)';
        for (let i = 0; i < 5; i++) c.fillRect(x0 + 14 + i * 10.5, y0 + h - 22, 6, 4);
        c.fillStyle = tc.m;
        c.fillRect(x0 + 10, y0 + h - 14, w - 36, 4);
        const hx = x0 + w - 19,
          hy = y0 + 21;
        c.fillStyle = '#3d434a';
        c.beginPath();
        c.arc(hx, hy, 13, 0, 7);
        c.fill();
        c.strokeStyle = '#e8e8e8';
        c.lineWidth = 1.5;
        c.beginPath();
        c.arc(hx, hy, 10, 0, 7);
        c.stroke();
        c.fillStyle = '#e8e8e8';
        c.font = 'bold 11px sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText('H', hx, hy + 0.5);
        const rx = x0 + w - 19,
          ry = y0 + h - 21,
          ra = t * 1.5;
        c.fillStyle = '#4a5057';
        c.beginPath();
        c.arc(rx, ry, 8, 0, 7);
        c.fill();
        c.strokeStyle = '#cfd6dc';
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(rx - Math.cos(ra) * 8, ry - Math.sin(ra) * 8);
        c.lineTo(rx + Math.cos(ra) * 8, ry + Math.sin(ra) * 8);
        c.stroke();
        c.fillStyle = '#ddd';
        c.fillRect(x0 + 14, y0 + 4, 1.5, 16);
        c.fillStyle = tc.m;
        c.beginPath();
        c.moveTo(x0 + 15.5, y0 + 4);
        for (let i = 0; i <= 6; i++) c.lineTo(x0 + 15.5 + i * 2, y0 + 4 + Math.sin(t * 4 - i * 0.8) * 1.2);
        for (let i = 6; i >= 0; i--) c.lineTo(x0 + 15.5 + i * 2, y0 + 11 + Math.sin(t * 4 - i * 0.8) * 1.2);
        c.fill();
        break;
      }
      case 'power': {
        if (!red) {
          slab(c, x0, y0, w, h, '#566067', '#6b737a');
          c.fillStyle = tc.m;
          c.fillRect(x0 + 6, y0 + h - 9, w - 12, 3);
          for (const [hx, hy, ph] of [
            [x0 + 20, y0 + 21, 0],
            [x0 + 44, y0 + 43, 1.3]
          ]) {
            c.fillStyle = '#cfd5d9';
            c.beginPath();
            c.arc(hx, hy, 4.5, 0, 7);
            c.fill();
            c.save();
            c.translate(hx + 5, hy + 7);
            c.rotate(t * 2.4 + ph);
            c.fillStyle = 'rgba(0,0,0,.18)';
            for (let k = 0; k < 3; k++) {
              c.rotate(2.094);
              c.beginPath();
              c.ellipse(13, 0, 13, 2.4, 0, 0, 7);
              c.fill();
            }
            c.restore();
            c.save();
            c.translate(hx, hy);
            c.rotate(t * 2.4 + ph);
            for (let k = 0; k < 3; k++) {
              c.rotate(2.094);
              c.fillStyle = '#f2f4f5';
              c.beginPath();
              c.ellipse(13, 0, 13, 2.4, 0, 0, 7);
              c.fill();
              c.fillStyle = tc.m;
              c.fillRect(22, -1.5, 4, 3);
            }
            c.restore();
            c.fillStyle = '#9aa2a8';
            c.beginPath();
            c.arc(hx, hy, 3, 0, 7);
            c.fill();
          }
        } else {
          slab(c, x0, y0, w, h, '#5a4e48', '#6e625a');
          tank3(c, x0 + 20, y0 + 22, 12, tc.m);
          tank3(c, x0 + 44, y0 + 40, 11, tc.m);
          c.fillStyle = '#3a3330';
          c.beginPath();
          c.arc(x0 + 46, y0 + 16, 7, 0, 7);
          c.fill();
          c.fillStyle = '#1a1514';
          c.beginPath();
          c.arc(x0 + 46, y0 + 16, 4, 0, 7);
          c.fill();
          const fl = 1 + Math.sin(t * 15) * 0.2;
          c.fillStyle = 'rgba(255,170,60,.85)';
          c.beginPath();
          c.ellipse(x0 + 46, y0 + 14, 3 * fl, 5 * fl, 0, 0, 7);
          c.fill();
        }
        break;
      }
      case 'refinery': {
        slab(c, x0, y0, w, h, red ? '#5a4e48' : '#566067', red ? '#6e625a' : '#6b737a');
        tank3(c, x0 + 19, y0 + 21, 13, tc.m);
        tank3(c, x0 + 47, y0 + 21, 13, tc.m);
        c.fillStyle = '#8b9298';
        c.fillRect(x0 + 19, y0 + 38, 58, 5);
        c.fillStyle = '#70777e';
        c.fillRect(x0 + 68, y0 + 8, 18, 28);
        c.fillStyle = tc.m;
        c.fillRect(x0 + 68, y0 + 8, 18, 5);
        c.fillStyle = '#4b5157';
        c.fillRect(x0 + 72, y0 + 17, 10, 3);
        c.fillRect(x0 + 72, y0 + 24, 10, 3);
        for (let i = 0; i < 8; i++) {
          c.fillStyle = i % 2 ? '#1d1d1d' : '#e8b92e';
          c.fillRect(x0 + 28 + i * 5, y0 + h - 10, 5, 6);
        }
        break;
      }
      case 'barracks': {
        slab(c, x0, y0, w, h, '#57594d', '#6a6c5d');
        c.fillStyle = red ? '#7a5a46' : '#6f7a52';
        rr(c, x0 + 8, y0 + 7, w - 16, h - 26, 4);
        c.fill();
        c.fillStyle = red ? '#644636' : '#5a6442';
        c.fillRect(x0 + 8, y0 + 7 + (h - 26) / 2, w - 16, (h - 26) / 2);
        c.fillStyle = 'rgba(255,255,255,.18)';
        c.fillRect(x0 + 8, y0 + 7 + (h - 26) / 2 - 1, w - 16, 2);
        c.fillStyle = tc.m;
        c.fillRect(x0 + 8, y0 + 7, 6, h - 26);
        c.fillStyle = '#2b2d27';
        c.fillRect(x0 + w / 2 - 6, y0 + h - 20, 12, 7);
        c.fillStyle = '#c7b48a';
        for (let i = 0; i < 6; i++) {
          c.beginPath();
          c.ellipse(x0 + 9 + i * 9, y0 + h - 8, 4.5, 3, 0, 0, 7);
          c.fill();
        }
        break;
      }
      case 'factory': {
        slab(c, x0, y0, w, h, red ? '#5a4e48' : '#566067', red ? '#6e625a' : '#6b737a');
        const g = c.createLinearGradient(x0 + 8, 0, x0 + w - 8, 0);
        g.addColorStop(0, '#666d74');
        g.addColorStop(0.5, '#a6adb3');
        g.addColorStop(1, '#666d74');
        c.fillStyle = g;
        rr(c, x0 + 8, y0 + 8, w - 16, h - 32, 5);
        c.fill();
        c.fillStyle = 'rgba(0,0,0,.14)';
        for (let x = x0 + 12; x < x0 + w - 10; x += 6) c.fillRect(x, y0 + 9, 1.5, h - 34);
        c.fillStyle = tc.m;
        c.fillRect(x0 + 8, y0 + 8, w - 16, 5);
        c.fillStyle = '#2f3438';
        c.fillRect(x0 + 22, y0 + h - 26, w - 44, 16);
        for (let i = 0; i < 10; i++) {
          c.fillStyle = i % 2 ? '#1d1d1d' : '#e8b92e';
          c.fillRect(x0 + 22 + (i * (w - 44)) / 10, y0 + h - 27, (w - 44) / 10, 3);
        }
        c.strokeStyle = '#e8b92e';
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(x0 + w - 10, y0 + h - 8);
        c.lineTo(x0 + w - 10, y0 + h - 30);
        c.lineTo(x0 + w - 34, y0 + h - 30);
        c.stroke();
        break;
      }
      case 'turret': {
        const cx = x0 + 16,
          cy = y0 + 16;
        c.fillStyle = '#5f666d';
        c.beginPath();
        for (let k = 0; k < 8; k++) {
          const a = (k * Math.PI) / 4 + Math.PI / 8;
          c.lineTo(cx + Math.cos(a) * 15, cy + Math.sin(a) * 15);
        }
        c.fill();
        c.fillStyle = '#7c838a';
        c.beginPath();
        c.arc(cx, cy, 11, 0, 7);
        c.fill();
        c.save();
        c.translate(cx, cy);
        c.rotate(b.ta);
        c.fillStyle = '#363b40';
        c.fillRect(2, -2.4, 18, 4.8);
        c.fillStyle = tc.d;
        c.beginPath();
        c.arc(0, 0, 7.5, 0, 7);
        c.fill();
        c.fillStyle = tc.m;
        c.beginPath();
        c.arc(-1, 0, 5.5, 0, 7);
        c.fill();
        c.restore();
        break;
      }
      case 'laser': {
        const cx = x0 + 16,
          cy = y0 + 16;
        c.fillStyle = '#5f666d';
        c.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = (k * Math.PI) / 3;
          c.lineTo(cx + Math.cos(a) * 15, cy + Math.sin(a) * 15);
        }
        c.fill();
        c.fillStyle = '#dfe6e9';
        c.beginPath();
        c.arc(cx, cy, 10, 0, 7);
        c.fill();
        c.save();
        c.translate(cx, cy);
        c.rotate(b.ta);
        c.fillStyle = '#2f3a40';
        c.fillRect(0, -2.2, 16, 4.4);
        c.fillStyle = tc.l;
        c.fillRect(14, -1.5, 4, 3);
        c.restore();
        const g = c.createRadialGradient(cx, cy, 0, cx, cy, 8);
        g.addColorStop(0, '#fff');
        g.addColorStop(0.5, tc.m);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = g;
        c.beginPath();
        c.arc(cx, cy, 6 + Math.sin(t * 4), 0, 7);
        c.fill();
        break;
      }
      case 'shipyard': {
        slab(c, x0, y0, w, h, red ? '#5a4e48' : '#566067', red ? '#6e625a' : '#6b737a');
        c.fillStyle = '#2f7aa3';
        c.fillRect(x0 + w - 30, y0 + 8, 22, h - 16);
        c.fillStyle = 'rgba(255,255,255,.25)';
        for (let i = 0; i < 4; i++) c.fillRect(x0 + w - 28, y0 + 14 + i * 18, 18, 1.5);
        c.fillStyle = '#7d858c';
        c.fillRect(x0 + 10, y0 + 10, w - 46, h - 36);
        c.fillStyle = tc.m;
        c.fillRect(x0 + 10, y0 + 10, w - 46, 5);
        c.fillStyle = '#3a4046';
        for (let i = 0; i < 3; i++) c.fillRect(x0 + 16 + i * 14, y0 + 24, 9, 22);
        c.strokeStyle = '#e8b92e';
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(x0 + 16, y0 + h - 12);
        c.lineTo(x0 + 16, y0 + h - 26);
        c.lineTo(x0 + w - 20, y0 + h - 26);
        c.stroke();
        c.fillStyle = '#e8b92e';
        c.fillRect(x0 + w - 22, y0 + h - 26, 3, 8);
        break;
      }
      case 'wturb': {
        const cx = x0 + 16,
          cy = y0 + 16;
        c.fillStyle = '#5f666d';
        c.beginPath();
        c.arc(cx, cy, 9, 0, 7);
        c.fill();
        c.fillStyle = '#d8dde0';
        c.beginPath();
        c.arc(cx, cy, 4, 0, 7);
        c.fill();
        c.save();
        c.translate(cx + 4, cy + 6);
        c.rotate(t * 2 + b.id);
        c.fillStyle = 'rgba(0,0,0,.2)';
        for (let k = 0; k < 3; k++) {
          c.rotate(2.094);
          c.beginPath();
          c.ellipse(15, 0, 15, 2.4, 0, 0, 7);
          c.fill();
        }
        c.restore();
        c.save();
        c.translate(cx, cy);
        c.rotate(t * 2 + b.id);
        for (let k = 0; k < 3; k++) {
          c.rotate(2.094);
          c.fillStyle = '#f4f6f7';
          c.beginPath();
          c.ellipse(15, 0, 15, 2.4, 0, 0, 7);
          c.fill();
          c.fillStyle = tc.m;
          c.fillRect(25, -1.5, 4, 3);
        }
        c.restore();
        if (b.vip) {
          c.strokeStyle = 'rgba(242,184,75,.8)';
          c.setLineDash([3, 3]);
          c.lineWidth = 1.5;
          c.beginPath();
          c.arc(cx, cy, 14, 0, 7);
          c.stroke();
          c.setLineDash([]);
        }
        break;
      }
      case 'mine': {
        const cx = x0 + 16,
          cy = y0 + 16;
        c.fillStyle = '#2a2422';
        c.beginPath();
        c.arc(cx, cy, 6, 0, 7);
        c.fill();
        c.strokeStyle = '#6a5a4c';
        c.lineWidth = 1.5;
        c.stroke();
        if (Math.sin(t * 5) > 0) {
          c.fillStyle = '#ff3b30';
          c.beginPath();
          c.arc(cx, cy, 1.8, 0, 7);
          c.fill();
        }
        break;
      }
      case 'super': {
        slab(c, x0, y0, w, h, red ? '#5a4e48' : '#566067', red ? '#6e625a' : '#6b737a');
        const cx = x0 + 32,
          cy = y0 + 29,
          ch = P[b.team] ? Math.min(1, (P[b.team].sup || 0) / SUPT) : 0;
        if (!red) {
          c.strokeStyle = tc.m;
          c.lineWidth = 3;
          for (let k = 0; k < 3; k++) {
            const a0 = t * (2 + k) + k;
            c.beginPath();
            c.arc(cx, cy, 8 + k * 6, a0, a0 + 4);
            c.stroke();
          }
          c.fillStyle = `rgba(156,243,210,${0.3 + ch * 0.7})`;
          c.beginPath();
          c.arc(cx, cy, 5, 0, 7);
          c.fill();
        } else {
          const op = ch >= 1 ? 9 : 0;
          c.fillStyle = '#22262a';
          c.fillRect(cx - 16, cy - 14, 32, 28);
          c.fillStyle = '#7a2a1a';
          c.fillRect(cx - 16 - op, cy - 14, 16, 28);
          c.fillRect(cx + op, cy - 14, 16, 28);
          if (ch >= 1) {
            c.fillStyle = '#ddd';
            c.beginPath();
            c.arc(cx, cy, 5, 0, 7);
            c.fill();
            c.fillStyle = '#e4532f';
            c.beginPath();
            c.arc(cx, cy, 2.5, 0, 7);
            c.fill();
          }
        }
        c.fillStyle = '#1d2328';
        c.fillRect(x0 + 8, y0 + h - 10, w - 16, 4);
        c.fillStyle = ch >= 1 ? '#f2b84b' : tc.m;
        c.fillRect(x0 + 8, y0 + h - 10, (w - 16) * ch, 4);
        break;
      }
    }
    if (b.hp < b.maxhp * 0.5) {
      c.fillStyle = 'rgba(25,12,6,.28)';
      rr(c, x0 + 3, y0 + 3, w - 6, h - 6, 5);
      c.fill();
    }
    c.restore();
    if (b.bt < 1) {
      c.strokeStyle = 'rgba(255,210,90,.8)';
      c.setLineDash([4, 4]);
      c.lineWidth = 1.5;
      c.strokeRect(x0 + 2, y0 + 2, w - 4, h - 4);
      c.setLineDash([]);
    }
  }
  function drawUnit(c, u, t) {
    const tc = col(u.team);
    c.save();
    c.translate(u.x, u.y);
    switch (u.type) {
      case 'rifle':
      case 'rocket': {
        const bob = u.moving ? Math.sin(u.anim * 12) * 1.4 : 0;
        c.fillStyle = 'rgba(0,0,0,.25)';
        c.beginPath();
        c.ellipse(2, 3, 5, 3, 0, 0, 7);
        c.fill();
        c.rotate(u.a);
        if (u.moving) {
          c.fillStyle = '#2b2b26';
          c.fillRect(-1 + bob, -3.6, 3, 2);
          c.fillRect(-1 - bob, 1.6, 3, 2);
        }
        c.fillStyle = tc.d;
        c.beginPath();
        c.ellipse(0, 0, 3.6, 4.6, 0, 0, 7);
        c.fill();
        c.fillStyle = tc.m;
        c.beginPath();
        c.ellipse(0.3, 0, 2.6, 3.6, 0, 0, 7);
        c.fill();
        c.fillStyle = '#2a2a2a';
        c.fillRect(1, 1.2, 7.5, 1.5);
        if (u.type === 'rocket') {
          c.fillStyle = '#4b5320';
          c.fillRect(-3.5, -4.4, 11, 2.8);
          c.fillStyle = '#1a1a1a';
          c.fillRect(7, -4.4, 1.5, 2.8);
        }
        c.fillStyle = '#3d4a2a';
        c.beginPath();
        c.arc(0.5, 0, 2.4, 0, 7);
        c.fill();
        break;
      }
      case 'sniper': {
        const bob = u.moving ? Math.sin(u.anim * 12) * 1.4 : 0;
        c.fillStyle = 'rgba(0,0,0,.25)';
        c.beginPath();
        c.ellipse(2, 3, 5, 3, 0, 0, 7);
        c.fill();
        c.rotate(u.a);
        if (u.moving) {
          c.fillStyle = '#2b2b26';
          c.fillRect(-1 + bob, -3.6, 3, 2);
          c.fillRect(-1 - bob, 1.6, 3, 2);
        }
        c.fillStyle = '#4f5a33';
        c.beginPath();
        c.ellipse(-1, 0, 4.4, 5, 0, 0, 7);
        c.fill();
        c.fillStyle = tc.d;
        c.beginPath();
        c.ellipse(0, 0, 3.4, 4.2, 0, 0, 7);
        c.fill();
        c.fillStyle = tc.m;
        c.beginPath();
        c.ellipse(0.3, 0, 2.4, 3.2, 0, 0, 7);
        c.fill();
        c.fillStyle = '#1c1c1c';
        c.fillRect(0, 0.8, 13, 1.3);
        c.fillStyle = '#3a3a3a';
        c.fillRect(2.5, -0.4, 3.5, 1.2);
        c.fillStyle = '#55602f';
        for (const [x, y] of [
          [-3, -3],
          [-2, 3],
          [-4, 0]
        ]) {
          c.beginPath();
          c.arc(x, y, 1.3, 0, 7);
          c.fill();
        }
        c.fillStyle = '#4a5a2c';
        c.beginPath();
        c.arc(0.5, 0, 2.4, 0, 7);
        c.fill();
        break;
      }
      case 'arty': {
        c.fillStyle = 'rgba(0,0,0,.28)';
        c.beginPath();
        c.ellipse(3, 4, 16, 11, 0, 0, 7);
        c.fill();
        c.rotate(u.a);
        c.fillStyle = '#24282b';
        c.fillRect(-14, -10, 28, 5.5);
        c.fillRect(-14, 4.5, 28, 5.5);
        c.fillStyle = '#3a3f43';
        const off = (u.anim * 30) % 4;
        for (let x = -14 + off; x < 14; x += 4) {
          c.fillRect(x, -10, 1.4, 5.5);
          c.fillRect(x, 4.5, 1.4, 5.5);
        }
        c.fillStyle = tc.d;
        rr(c, -13, -6.5, 26, 13, 2);
        c.fill();
        c.fillStyle = tc.m;
        rr(c, 4, -5.5, 8, 11, 2);
        c.fill();
        c.fillStyle = 'rgba(170,225,255,.7)';
        c.fillRect(10, -4, 1.6, 8);
        c.rotate(u.ta - u.a);
        c.translate(-4, 0);
        c.fillStyle = tc.d;
        rr(c, -7, -6, 13, 12, 2.5);
        c.fill();
        c.fillStyle = tc.m;
        rr(c, -6, -4.8, 10, 9.6, 2);
        c.fill();
        c.fillStyle = '#30363a';
        c.fillRect(4, -1.6, 22, 3.2);
        c.fillStyle = '#202427';
        c.fillRect(24, -2.4, 4, 4.8);
        c.fillStyle = tc.l;
        c.fillRect(-4, -3, 3, 2);
        break;
      }
      case 'scout': {
        c.fillStyle = 'rgba(0,0,0,.25)';
        c.beginPath();
        c.ellipse(3, 4, 10, 7, 0, 0, 7);
        c.fill();
        c.rotate(u.a);
        c.fillStyle = '#1d1f21';
        for (const [x, y] of [
          [-7, -7],
          [3, -7],
          [-7, 4.5],
          [3, 4.5]
        ])
          c.fillRect(x, y, 5, 2.6);
        c.fillStyle = tc.d;
        rr(c, -9, -5.5, 18, 11, 3);
        c.fill();
        c.fillStyle = tc.m;
        rr(c, -8, -4.5, 13, 9, 2);
        c.fill();
        c.fillStyle = 'rgba(170,225,255,.8)';
        c.fillRect(3, -3.5, 2.5, 7);
        c.fillStyle = '#2b2f33';
        c.fillRect(-3, -1, 11, 2);
        c.beginPath();
        c.arc(-3, 0, 2.5, 0, 7);
        c.fill();
        break;
      }
      case 'tank': {
        c.fillStyle = 'rgba(0,0,0,.28)';
        c.beginPath();
        c.ellipse(3, 4, 14, 10, 0, 0, 7);
        c.fill();
        c.rotate(u.a);
        c.fillStyle = '#24282b';
        c.fillRect(-12, -9.5, 24, 5.5);
        c.fillRect(-12, 4, 24, 5.5);
        c.fillStyle = '#3a3f43';
        const off = (u.anim * 30) % 4;
        for (let x = -12 + off; x < 12; x += 4) {
          c.fillRect(x, -9.5, 1.4, 5.5);
          c.fillRect(x, 4, 1.4, 5.5);
        }
        c.fillStyle = tc.d;
        rr(c, -11, -6, 22, 12, 2);
        c.fill();
        c.fillStyle = tc.m;
        rr(c, -9, -4.5, 17, 9, 2);
        c.fill();
        c.rotate(u.ta - u.a);
        c.fillStyle = '#30363a';
        c.fillRect(3, -1.7, 14, 3.4);
        c.fillStyle = tc.d;
        c.beginPath();
        c.arc(-1, 0, 6.8, 0, 7);
        c.fill();
        c.fillStyle = tc.m;
        c.beginPath();
        c.arc(-1.5, 0, 5.2, 0, 7);
        c.fill();
        c.fillStyle = tc.l;
        c.beginPath();
        c.arc(-3, -1.5, 1.6, 0, 7);
        c.fill();
        break;
      }
      case 'flame': {
        c.fillStyle = 'rgba(0,0,0,.28)';
        c.beginPath();
        c.ellipse(3, 4, 14, 10, 0, 0, 7);
        c.fill();
        c.rotate(u.a);
        c.fillStyle = '#24282b';
        c.fillRect(-12, -9.5, 24, 5.5);
        c.fillRect(-12, 4, 24, 5.5);
        c.fillStyle = '#3a3f43';
        const off = (u.anim * 30) % 4;
        for (let x = -12 + off; x < 12; x += 4) {
          c.fillRect(x, -9.5, 1.4, 5.5);
          c.fillRect(x, 4, 1.4, 5.5);
        }
        c.fillStyle = tc.d;
        rr(c, -11, -6, 22, 12, 2);
        c.fill();
        c.fillStyle = '#c9a24a';
        c.beginPath();
        c.arc(-7, -2.6, 3, 0, 7);
        c.arc(-7, 2.6, 3, 0, 7);
        c.fill();
        c.rotate(u.ta - u.a);
        c.fillStyle = tc.m;
        rr(c, -3, -4.5, 11, 9, 2);
        c.fill();
        c.fillStyle = '#30363a';
        c.fillRect(7, -2.4, 8, 4.8);
        c.fillStyle = '#ff8a3d';
        c.fillRect(14, -1.2, 2, 2.4);
        break;
      }
      case 'mcv': {
        c.fillStyle = 'rgba(0,0,0,.28)';
        c.beginPath();
        c.ellipse(3, 4, 19, 12, 0, 0, 7);
        c.fill();
        c.rotate(u.a);
        c.fillStyle = '#1d1f21';
        for (const x of [-14, -5, 4]) (c.fillRect(x, -11, 6, 3), c.fillRect(x, 8, 6, 3));
        c.fillStyle = tc.d;
        rr(c, -17, -9, 34, 18, 3);
        c.fill();
        c.fillStyle = '#8a9198';
        rr(c, -15, -7, 22, 14, 2);
        c.fill();
        c.fillStyle = '#e8b92e';
        for (let i = 0; i < 4; i++) c.fillRect(-14 + i * 5.5, -7, 2.5, 14);
        c.fillStyle = tc.m;
        rr(c, 8, -8, 9, 16, 2.5);
        c.fill();
        c.fillStyle = 'rgba(170,225,255,.85)';
        c.fillRect(13, -6, 2.5, 12);
        c.strokeStyle = '#cfd6dc';
        c.lineWidth = 1.5;
        c.beginPath();
        c.moveTo(-4, 0);
        c.lineTo(-12, -12);
        c.stroke();
        c.fillStyle = '#cfd6dc';
        c.beginPath();
        c.arc(-12, -12, 2, 0, 7);
        c.fill();
        break;
      }
      case 'gunboat': {
        c.fillStyle = 'rgba(255,255,255,.15)';
        c.beginPath();
        c.ellipse(-4, 0, 18, 9, u.a, 0, 7);
        c.fill();
        c.rotate(u.a);
        c.fillStyle = tc.d;
        c.beginPath();
        c.moveTo(15, 0);
        c.quadraticCurveTo(6, -7.5, -12, -6.5);
        c.lineTo(-12, 6.5);
        c.quadraticCurveTo(6, 7.5, 15, 0);
        c.fill();
        c.fillStyle = tc.m;
        c.beginPath();
        c.moveTo(11, 0);
        c.quadraticCurveTo(4, -5, -9, -4.6);
        c.lineTo(-9, 4.6);
        c.quadraticCurveTo(4, 5, 11, 0);
        c.fill();
        c.fillStyle = '#dfe6ea';
        c.fillRect(-6, -3, 7, 6);
        c.fillStyle = 'rgba(170,225,255,.9)';
        c.fillRect(0, -2.5, 1.5, 5);
        c.fillStyle = '#2b2f33';
        c.fillRect(4, -1, 9, 2);
        break;
      }
      case 'frigate': {
        c.fillStyle = 'rgba(255,255,255,.14)';
        c.beginPath();
        c.ellipse(-6, 0, 26, 11, u.a, 0, 7);
        c.fill();
        c.rotate(u.a);
        c.fillStyle = '#5f676e';
        c.beginPath();
        c.moveTo(22, 0);
        c.quadraticCurveTo(10, -9, -20, -8);
        c.lineTo(-20, 8);
        c.quadraticCurveTo(10, 9, 22, 0);
        c.fill();
        c.fillStyle = '#8b949a';
        c.beginPath();
        c.moveTo(17, 0);
        c.quadraticCurveTo(8, -6.5, -16, -6);
        c.lineTo(-16, 6);
        c.quadraticCurveTo(8, 6.5, 17, 0);
        c.fill();
        c.fillStyle = tc.m;
        c.fillRect(-16, -6, 3, 12);
        c.fillStyle = '#c9d0d4';
        c.fillRect(-10, -4, 10, 8);
        c.fillStyle = '#4a5157';
        c.fillRect(-7, -1, 4, 2);
        c.rotate(u.ta - u.a);
        c.translate(8, 0);
        c.fillStyle = '#30363a';
        c.fillRect(2, -1.8, 15, 3.6);
        c.fillStyle = tc.d;
        c.beginPath();
        c.arc(0, 0, 5.5, 0, 7);
        c.fill();
        c.fillStyle = tc.m;
        c.beginPath();
        c.arc(-0.5, 0, 4, 0, 7);
        c.fill();
        break;
      }
      case 'drone': {
        const bob = Math.sin(t * 6 + u.id) * 1.5;
        c.fillStyle = 'rgba(0,0,0,.22)';
        c.beginPath();
        c.ellipse(8, 14, 9, 6, 0, 0, 7);
        c.fill();
        c.translate(0, -6 + bob);
        c.rotate(u.a);
        c.strokeStyle = '#30363a';
        c.lineWidth = 2;
        c.beginPath();
        c.moveTo(-7, -7);
        c.lineTo(7, 7);
        c.moveTo(-7, 7);
        c.lineTo(7, -7);
        c.stroke();
        for (const [x, y] of [
          [-7, -7],
          [7, 7],
          [-7, 7],
          [7, -7]
        ]) {
          c.fillStyle = 'rgba(220,230,235,.35)';
          c.beginPath();
          c.arc(x, y, 4.5, 0, 7);
          c.fill();
          const a = t * 40 + x + y;
          c.strokeStyle = 'rgba(255,255,255,.7)';
          c.lineWidth = 1;
          c.beginPath();
          c.moveTo(x - Math.cos(a) * 4.5, y - Math.sin(a) * 4.5);
          c.lineTo(x + Math.cos(a) * 4.5, y + Math.sin(a) * 4.5);
          c.stroke();
        }
        c.fillStyle = tc.d;
        c.beginPath();
        c.ellipse(0, 0, 5, 3.6, 0, 0, 7);
        c.fill();
        c.fillStyle = tc.m;
        c.beginPath();
        c.ellipse(0.5, 0, 3.6, 2.5, 0, 0, 7);
        c.fill();
        c.fillStyle = tc.l;
        c.fillRect(3, -0.8, 3, 1.6);
        break;
      }
      case 'harv': {
        c.fillStyle = 'rgba(0,0,0,.28)';
        c.beginPath();
        c.ellipse(3, 4, 15, 10, 0, 0, 7);
        c.fill();
        c.rotate(u.a);
        c.fillStyle = '#1d1f21';
        for (const x of [-11, -3, 6]) (c.fillRect(x, -9, 5, 3), c.fillRect(x, 6, 5, 3));
        const g = c.createLinearGradient(0, -7, 0, 7);
        g.addColorStop(0, '#9aa1a6');
        g.addColorStop(0.5, '#d3d8db');
        g.addColorStop(1, '#7c8388');
        c.fillStyle = g;
        rr(c, -14, -7, 19, 14, 5);
        c.fill();
        c.fillStyle = '#1a1418';
        c.fillRect(-12, -1.5, 15 * (u.cargo / CAP), 3);
        c.fillStyle = tc.m;
        rr(c, 5, -7, 9, 14, 2.5);
        c.fill();
        c.fillStyle = 'rgba(170,225,255,.85)';
        c.fillRect(10, -5, 2.5, 10);
        if (u.mining) {
          c.fillStyle = '#e8b92e';
          c.save();
          c.translate(15, 0);
          c.rotate(t * 10);
          c.fillRect(-3, -1, 6, 2);
          c.fillRect(-1, -3, 2, 6);
          c.restore();
        }
        break;
      }
    }
    c.restore();
  }
  function drawRes(c, i) {
    const x = (i % MW) * T + 16 + ((i * 73) % 9) - 4,
      y = ((i / MW) | 0) * T + 16 + ((i * 37) % 9) - 4,
      f = res[i] / res0[i],
      rad = 8 + 14 * Math.sqrt(f),
      a = (i % 7) * 0.4;
    c.fillStyle = '#17121a';
    c.beginPath();
    c.ellipse(x, y, rad, rad * 0.78, a, 0, 7);
    c.fill();
    const g = c.createLinearGradient(x - rad, y - rad, x + rad, y + rad);
    g.addColorStop(0, 'rgba(140,70,200,0)');
    g.addColorStop(0.5, 'rgba(90,200,210,.4)');
    g.addColorStop(1, 'rgba(220,130,60,0)');
    c.fillStyle = g;
    c.beginPath();
    c.ellipse(x - rad * 0.15, y - rad * 0.15, rad * 0.65, rad * 0.4, a, 0, 7);
    c.fill();
  }
  function drawFx(c) {
    for (const f of fx) {
      if (f.w > 0) continue;
      const k = f.l / f.m;
      switch (f.k) {
        case 'fl': {
          const r = f.s * (1.2 - k * 0.6),
            g = c.createRadialGradient(f.x, f.y, 0, f.x, f.y, r);
          g.addColorStop(0, `rgba(255,250,210,${k})`);
          g.addColorStop(0.4, `rgba(255,160,50,${k * 0.8})`);
          g.addColorStop(1, 'rgba(200,50,10,0)');
          c.fillStyle = g;
          c.beginPath();
          c.arc(f.x, f.y, r, 0, 7);
          c.fill();
          break;
        }
        case 'fi':
          c.fillStyle = `hsla(${20 + k * 30},100%,${45 + k * 20}%,${k})`;
          c.beginPath();
          c.arc(f.x, f.y, f.s * (0.6 + k * 0.4), 0, 7);
          c.fill();
          break;
        case 'sm':
          c.fillStyle = `rgba(45,40,38,${0.4 * k})`;
          c.beginPath();
          c.arc(f.x, f.y, f.s * (1 + (1 - k) * 1.6), 0, 7);
          c.fill();
          break;
        case 'tr':
          c.strokeStyle = `rgba(255,230,140,${k})`;
          c.lineWidth = 1.3;
          c.beginPath();
          c.moveTo(f.x, f.y);
          c.lineTo(f.x2, f.y2);
          c.stroke();
          break;
        case 'mz':
          c.fillStyle = `rgba(255,240,180,${k})`;
          c.beginPath();
          c.arc(f.x, f.y, f.s, 0, 7);
          c.fill();
          break;
        case 'du':
          c.fillStyle = `rgba(40,30,40,${0.5 * k})`;
          c.beginPath();
          c.arc(f.x, f.y, f.s * (1.5 - k * 0.5), 0, 7);
          c.fill();
          break;
        case 'mk':
          c.strokeStyle = f.c;
          c.globalAlpha = k;
          c.lineWidth = 2;
          c.beginPath();
          c.ellipse(f.x, f.y, 6 + 14 * k, (6 + 14 * k) * 0.6, 0, 0, 7);
          c.stroke();
          c.globalAlpha = 1;
          break;
        case 'wk':
          c.strokeStyle = `rgba(255,255,255,${0.35 * k})`;
          c.lineWidth = 1.5;
          c.beginPath();
          c.ellipse(f.x, f.y, f.s * (2 - k), f.s * (2 - k) * 0.6, 0, 0, 7);
          c.stroke();
          break;
        case 'lz':
          c.globalAlpha = k;
          c.strokeStyle = f.c;
          c.lineWidth = 3.5;
          c.beginPath();
          c.moveTo(f.x, f.y);
          c.lineTo(f.x2, f.y2);
          c.stroke();
          c.strokeStyle = '#fff';
          c.lineWidth = 1.2;
          c.stroke();
          c.globalAlpha = 1;
          break;
        case 'tx':
          c.font = '800 14px "Nunito Sans",sans-serif';
          c.textAlign = 'center';
          c.fillStyle = `rgba(255,215,110,${Math.min(1, k * 2)})`;
          c.strokeStyle = `rgba(0,0,0,${Math.min(1, k * 2) * 0.6})`;
          c.lineWidth = 3;
          c.strokeText(f.s, f.x, f.y - (1 - k) * 20);
          c.fillText(f.s, f.x, f.y - (1 - k) * 20);
          break;
      }
    }
  }
  function updFx(dt) {
    for (const f of fx) {
      if (f.w > 0) {
        f.w -= dt;
        continue;
      }
      f.l -= dt;
      if (f.vx !== undefined) {
        f.x += f.vx * dt;
        f.y += f.vy * dt;
        f.vx *= 0.94;
        f.vy *= 0.94;
        if (f.k === 'sm') {
          f.x += 6 * dt;
          f.y -= 10 * dt;
        }
      }
    }
    fx = fx.filter(f => f.l > 0);
    const cap = OPT.fxq ? 900 : 350;
    if (fx.length > cap) fx.splice(0, fx.length - cap);
  }

  function render(t) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#05070a';
    ctx.fillRect(0, 0, VW, VH);
    const z = cam.z;
    ctx.setTransform(dpr * z, 0, 0, dpr * z, -cam.x * dpr * z, -cam.y * dpr * z);
    const vx1 = cam.x + VW / z,
      vy1 = cam.y + VH / z,
      x0 = Math.max(0, cam.x),
      y0 = Math.max(0, cam.y),
      x1 = Math.min(WW, vx1),
      y1 = Math.min(WH, vy1);
    if (x1 > x0 && y1 > y0) ctx.drawImage(terrC, x0, y0, x1 - x0, y1 - y0, x0, y0, x1 - x0, y1 - y0);
    const inV = (x, y, m) => x > cam.x - m && x < vx1 + m && y > cam.y - m && y < vy1 + m;
    ctx.fillStyle = 'rgba(255,255,255,.22)';
    for (let ty = (y0 / T) | 0; ty <= y1 / T; ty++)
      for (let tx = (x0 / T) | 0; tx <= x1 / T; tx++) {
        if (!inb(tx, ty) || ter[I(tx, ty)] !== 2) continue;
        if (Math.sin(t * 1.4 + tx * 1.7 + ty * 2.3) > 0.8)
          ctx.fillRect(tx * T + 6 + ((tx * 7) % 13), ty * T + 10 + ((ty * 5) % 11), 9, 1.5);
      }
    for (const s of scorch)
      if (inV(s.x, s.y, s.r)) {
        const g = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, s.r);
        g.addColorStop(0, 'rgba(18,12,8,.55)');
        g.addColorStop(1, 'rgba(18,12,8,0)');
        ctx.fillStyle = g;
        ctx.fillRect(s.x - s.r, s.y - s.r, s.r * 2, s.r * 2);
      }
    for (const i of resTiles)
      if (res[i] && expl[i]) {
        const x = (i % MW) * T + 16,
          y = ((i / MW) | 0) * T + 16;
        if (inV(x, y, 24)) drawRes(ctx, i);
      }
    drawPts(ctx, t);
    const selSet = new Set(sel);
    const bs = ents
      .filter(e => e.cat === 'b' && !e.dead && inV(e.x, e.y, e.w * T) && seen(e))
      .sort((a, b) => a.y - b.y);
    for (const b of bs) drawBuilding(ctx, b, t);
    const sb = sel.length === 1 && sel[0].cat === 'b' ? sel[0] : null;
    if (sb && sb.rally) {
      ctx.strokeStyle = 'rgba(120,255,190,.6)';
      ctx.setLineDash([5, 5]);
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(sb.x, sb.y);
      ctx.lineTo(sb.rally.x, sb.rally.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = '#7dffc0';
      ctx.fillRect(sb.rally.x - 1, sb.rally.y - 14, 2, 14);
      ctx.fillRect(sb.rally.x, sb.rally.y - 14, 8, 5);
    }
    const us = ents
      .filter(e => e.cat === 'u' && !e.dead && inV(e.x, e.y, 20) && seen(e))
      .sort((a, b) => a.y - b.y);
    us.sort((a, b) => (U[a.type].fly ? 1 : 0) - (U[b.type].fly ? 1 : 0));
    for (const u of us) {
      if (selSet.has(u)) {
        ctx.strokeStyle = 'rgba(120,255,190,.95)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.ellipse(u.x, u.y + 2, u.r + 3, (u.r + 3) * 0.7, 0, 0, 7);
        ctx.stroke();
      }
      drawUnit(ctx, u, t);
      if (u.rank) {
        ctx.fillStyle = '#f2b84b';
        for (let k = 0; k < u.rank; k++) {
          const cx = u.x + u.r - 2,
            cy = u.y - u.r - 2 - k * 4;
          ctx.beginPath();
          ctx.moveTo(cx - 4, cy);
          ctx.lineTo(cx, cy + 3);
          ctx.lineTo(cx + 4, cy);
          ctx.lineTo(cx + 4, cy + 1.8);
          ctx.lineTo(cx, cy + 4.8);
          ctx.lineTo(cx - 4, cy + 1.8);
          ctx.fill();
        }
      }
    }
    for (const p of proj) {
      if (p.k === 'shell') {
        ctx.strokeStyle = 'rgba(255,220,140,.6)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        ctx.lineTo(p.x - Math.cos(p.a) * 8, p.y - Math.sin(p.a) * 8);
        ctx.stroke();
        ctx.fillStyle = '#fff3c0';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2, 0, 7);
        ctx.fill();
      } else {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.a);
        ctx.fillStyle = '#ddd';
        ctx.fillRect(-5, -1.3, 8, 2.6);
        ctx.fillStyle = 'rgba(255,170,60,.9)';
        ctx.beginPath();
        ctx.arc(-6, 0, 2.4, 0, 7);
        ctx.fill();
        ctx.restore();
      }
    }
    drawFx(ctx);
    for (const s of specials) {
      if (s.k === 'tor') {
        const gc = fac[s.team] === 'green' ? '190,235,220' : '200,190,170';
        for (let i = 0; i < 44; i++) {
          const h = i / 44,
            a = t * 7 + i * 0.7,
            r = 8 + h * 46;
          ctx.fillStyle = `rgba(${gc},${0.35 * (1 - h * 0.5)})`;
          ctx.beginPath();
          ctx.ellipse(
            s.x + Math.cos(a) * r,
            s.y - h * 34 + Math.sin(a) * r * 0.4,
            4 + h * 6,
            3 + h * 4,
            0,
            0,
            7
          );
          ctx.fill();
        }
      } else {
        const k = Math.max(0, s.t / 3.2);
        ctx.strokeStyle = `rgba(255,60,40,${0.5 + 0.5 * Math.sin(t * 12)})`;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(s.x, s.y, 150, 0, 7);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(s.x, s.y, 18, 0, 7);
        ctx.stroke();
        const my = s.y - k * 520;
        ctx.fillStyle = '#e6e6e6';
        ctx.fillRect(s.x - 3.5, my - 18, 7, 18);
        ctx.fillStyle = '#c0392b';
        ctx.fillRect(s.x - 3.5, my - 18, 7, 4);
        ctx.fillStyle = 'rgba(255,170,60,.9)';
        ctx.beginPath();
        ctx.arc(s.x, my - 22, 4.5, 0, 7);
        ctx.fill();
      }
    }
    for (const e of [...bs, ...us]) {
      const s = selSet.has(e);
      if (!s && !(e.hp < e.maxhp && time - (e.hitT ?? -99) < 4)) continue;
      const f = Math.max(0, e.hp / e.maxhp),
        w = e.cat === 'b' ? e.w * T - 10 : 22,
        x = e.cat === 'b' ? e.tx * T + 5 : e.x - 11,
        y = e.cat === 'b' ? e.ty * T - 7 : e.y - e.r - 9;
      ctx.fillStyle = 'rgba(0,0,0,.6)';
      ctx.fillRect(x - 1, y - 1, w + 2, 5);
      ctx.fillStyle = f > 0.5 ? '#4be08f' : f > 0.25 ? '#f2c14b' : '#ef5a3c';
      ctx.fillRect(x, y, w * f, 3);
      if (s && e.cat === 'b') {
        ctx.strokeStyle = 'rgba(120,255,190,.8)';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(e.tx * T + 1, e.ty * T + 1, e.w * T - 2, e.h * T - 2);
      }
      if (e.type === 'harv' && s) {
        ctx.fillStyle = 'rgba(0,0,0,.6)';
        ctx.fillRect(x - 1, y + 4, w + 2, 4);
        ctx.fillStyle = '#b88cff';
        ctx.fillRect(x, y + 5, (w * e.cargo) / CAP, 2);
      }
    }
    if (placing) {
      const d = B[placing],
        tx = Math.round(hover.x / T - d.w / 2),
        ty = Math.round(hover.y / T - d.h / 2),
        ok = canPlace(0, placing, tx, ty);
      ctx.globalAlpha = 0.55;
      drawBuilding(
        ctx,
        { tx, ty, w: d.w, h: d.h, team: 0, type: placing, ta: Math.PI * 0.75, hp: 1, maxhp: 1, bt: 1 },
        t
      );
      ctx.globalAlpha = 1;
      for (let y = 0; y < d.h; y++)
        for (let x = 0; x < d.w; x++) {
          ctx.fillStyle = ok ? 'rgba(60,255,160,.3)' : 'rgba(255,70,60,.45)';
          ctx.fillRect((tx + x) * T + 1, (ty + y) * T + 1, T - 2, T - 2);
        }
    }
    if (targeting) {
      const r = fac[0] === 'green' ? 60 : 150;
      ctx.strokeStyle = 'rgba(255,90,60,.95)';
      ctx.setLineDash([8, 6]);
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(hover.x, hover.y, r, 0, 7);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(fogC, 0, 0, WW, WH);
    ctx.strokeStyle = 'rgba(0,0,0,.6)';
    ctx.lineWidth = 4;
    ctx.strokeRect(0, 0, WW, WH);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawWeather(t);
    if (dragBox) {
      const x = Math.min(dragBox.x0, dragBox.x1),
        y = Math.min(dragBox.y0, dragBox.y1),
        w = Math.abs(dragBox.x1 - dragBox.x0),
        h = Math.abs(dragBox.y1 - dragBox.y0);
      ctx.fillStyle = 'rgba(120,255,190,.12)';
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = 'rgba(120,255,190,.9)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, y, w, h);
    }
  }
  function renderMini() {
    const s = 192 / WW;
    mctx.drawImage(miniT, 0, 0);
    for (const i of resTiles)
      if (res[i] && expl[i]) {
        mctx.fillStyle = '#1a1020';
        mctx.fillRect((i % MW) * 3, ((i / MW) | 0) * 3, 3, 3);
      }
    for (const e of ents) {
      if (e.dead || !seen(e)) continue;
      mctx.fillStyle = col(e.team).m;
      if (e.cat === 'b') mctx.fillRect(e.tx * 3, e.ty * 3, e.w * 3, e.h * 3);
      else mctx.fillRect(e.x * s - 1.5, e.y * s - 1.5, 3, 3);
    }
    mctx.imageSmoothingEnabled = true;
    mctx.drawImage(fogC, 0, 0, 192, 144);
    for (const p of PTS) {
      if (!expl[I(p.tx, p.ty)]) continue;
      const x = p.tx * 3 + 1.5,
        y = p.ty * 3 + 1.5;
      mctx.fillStyle = p.own >= 0 ? col(p.own).m : '#fff';
      mctx.strokeStyle = '#000';
      mctx.lineWidth = 1;
      mctx.beginPath();
      mctx.moveTo(x, y - 5);
      mctx.lineTo(x + 5, y);
      mctx.lineTo(x, y + 5);
      mctx.lineTo(x - 5, y);
      mctx.closePath();
      mctx.fill();
      mctx.stroke();
    }
    pings = pings.filter(p => time - p.t < 3);
    for (const p of pings) {
      const a = (time - p.t) % 1;
      mctx.strokeStyle = `rgba(255,80,60,${1 - a})`;
      mctx.lineWidth = 2;
      mctx.beginPath();
      mctx.arc(p.x * s, p.y * s, 4 + a * 14, 0, 7);
      mctx.stroke();
    }
    mctx.strokeStyle = '#fff';
    mctx.lineWidth = 1.5;
    mctx.strokeRect(cam.x * s, cam.y * s, (VW / cam.z) * s, (VH / cam.z) * s);
  }

  /* ---------- UI ---------- */
  const BTN = () => {
    const L = LIST[fac[0]];
    if (!SKM || !META || !META.deck) return L;
    return { b: L.b, u: L.u.filter(k => k === 'harv' || k === 'mcv' || META.deck.includes(k)) };
  };
  let btnEls = {};
  let tab = 'b';
  function drawIcon(cn, k) {
    const c = cn.getContext('2d');
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, 96, 96);
    if (B[k]) {
      const d = B[k],
        s = 84 / (Math.max(d.w, d.h) * T);
      c.setTransform(s, 0, 0, s, 48 - (d.w * T * s) / 2, 48 - (d.h * T * s) / 2);
      drawBuilding(
        c,
        { tx: 0, ty: 0, w: d.w, h: d.h, team: 0, type: k, ta: -0.7, hp: 1, maxhp: 1, bt: 1 },
        0.6
      );
    } else {
      const s = {
        sniper: 4.2,
        arty: 2.5,
        rifle: 4.6,
        rocket: 4.2,
        scout: 3.4,
        tank: 2.9,
        harv: 2.6,
        mcv: 2,
        flame: 2.9,
        drone: 3,
        gunboat: 2.7,
        frigate: 1.9
      }[k];
      c.setTransform(s, 0, 0, s, 48, 50);
      drawUnit(
        c,
        {
          x: 0,
          y: 0,
          a: -0.6,
          ta: -0.6,
          team: 0,
          type: k,
          moving: false,
          anim: 0,
          cargo: CAP * 0.6,
          r: 8,
          mining: false,
          id: 1
        },
        0
      );
    }
  }
  const DESC = {
    sniper: 'Çox uzaqdan piyadanı bir-iki atəşlə vurur. Texnikaya qarşı zəifdir.',
    arty: 'Ən uzaq məsafəli quru topu. Mərmisi ətrafa da zərər verir. Yaxın döyüşdə zəifdir, qoru.',
    mcv: 'Qərargah dağılanda bərpa üçün. İstədiyin yerə sür və Yerləşdir düyməsi ilə Qərargaha çevir.',
    shipyard: 'Sahildə tikilir: dənizə toxunmalıdır. Hərbi gəmilər hazırlayır.',
    gunboat: 'Sürətli katər. Piyadaya və digər gəmilərə qarşı yaxşıdır.',
    frigate: 'Uzaq məsafəli top. Sahildəki hədəfləri dənizdən bombalayır.',
    refinery: 'Nefti pula çevirir. Yanında pulsuz toplayıcı gəlir.',
    barracks: 'Piyada hazırlayır: əsgər və raketçi.',
    factory: 'Texnika hazırlayır: tank, maşın, toplayıcı.',
    turret: 'Yer hədəflərini uzaqdan vurur. Dronları vura bilmir.',
    laser: 'Uzaq məsafəli lazer. Dronlara və piyadaya qarşı əladır.',
    mine: 'Görünməz tələ. Üstünə gələn düşməni partladır.',
    rifle: 'Ucuz piyada. Piyadaya qarşı güclü, texnikaya qarşı zəif.',
    rocket: 'Texnikaya və dronlara qarşı güclü, piyadaya qarşı zəif.',
    scout: 'Sürətli kəşfiyyat maşını. Piyadanı tez təmizləyir.',
    tank: 'Əsas döyüş texnikası. Dronları vura bilmir.',
    drone: 'Uçur, qayalardan keçir. Tanklar və qüllələr onu vura bilmir.',
    flame: 'Yaxın məsafədə piyadanı və binaları yandırır.',
    harv: 'Neft toplayıb emal zavoduna daşıyır.'
  };
  function descOf(k) {
    if (k === 'super')
      return fac[0] === 'green'
        ? 'Tornado: 10 saniyə ərazini süpürür, düşmənləri savurur. 4 dəqiqədən bir hazır olur.'
        : 'Raket: 3 saniyəlik xəbərdarlıqdan sonra nəhəng partlayış. 4 dəqiqədən bir hazır olur.';
    if (k === 'power')
      return fac[0] === 'iron'
        ? 'Neftdən enerji alır. Enerji çatmasa istehsal yarıya düşür.'
        : 'Küləkdən enerji alır, adi stansiyadan çox. Enerji çatmasa istehsal yarıya düşür.';
    return DESC[k];
  }
  function showTip(k) {
    const isB = !!B[k],
      d = isB ? B[k] : U[k];
    $('tipName').textContent = nameOf(k, 0);
    $('tipCost').textContent = '₼' + d.cost;
    $('tipText').textContent = descOf(k);
    const st = $('tipStats');
    st.innerHTML = '';
    const rows = [];
    if (!isB) {
      if (SKM) rows.push(['Ordu yeri', popOf(k), 3]);
      rows.push(['Can', fac[0] === 'iron' && d.arm === 'veh' ? Math.round(d.hp * 1.15) : d.hp, 700]);
      if (d.dmg) rows.push(['Zərər/san', Math.round(d.dmg / d.rof), 110]);
      if (d.range) rows.push(['Məsafə', d.range, 7]);
      rows.push(['Sürət', d.spd, 110]);
    } else {
      rows.push(['Can', d.hp, 1600]);
      if (d.range) rows.push(['Məsafə', d.range, 7]);
      if (d.pow)
        rows.push(['Enerji', (d.pow > 0 ? '+' : '') + (k === 'power' && fac[0] === 'green' ? 25 : d.pow), 0]);
    }
    for (const [l, v, mx] of rows) {
      const r = document.createElement('div');
      r.className = 'srow';
      r.innerHTML = '<span></span><i><b></b></i><em></em>';
      r.children[0].textContent = l;
      r.children[2].textContent = v;
      if (mx) r.querySelector('b').style.width = Math.min(100, (Math.abs(parseFloat(v)) / mx) * 100) + '%';
      else r.children[1].style.visibility = 'hidden';
      st.appendChild(r);
    }
  }
  function buildUI() {
    const box = $('bb');
    box.innerHTML = '';
    btnEls = {};
    for (const k of [...BTN().b, ...BTN().u]) {
      const d = B[k] || U[k],
        el = document.createElement('button');
      el.className = 'bbtn';
      el.type = 'button';
      el.innerHTML =
        '<span class="ic"><canvas width="96" height="96"></canvas><i class="ring"></i><svg class="lk" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2 0h6V7a3 3 0 0 0-6 0z"/></svg><em class="q"></em></span><span class="nm"></span><span class="pr"></span><span class="st"></span>';
      el.querySelector('.nm').textContent = nameOf(k, 0);
      el.querySelector('.pr').textContent = '₼' + d.cost;
      drawIcon(el.querySelector('canvas'), k);
      el.addEventListener('click', () => onBtn(k));
      el.addEventListener('contextmenu', e => {
        e.preventDefault();
        onCancel(k);
      });
      el.addEventListener('pointerenter', e => {
        if (e.pointerType === 'mouse') showTip(k);
      });
      box.appendChild(el);
      btnEls[k] = el;
    }
    showTab('b');
    $('tipName').textContent = 'Komandir, xoş gəldin';
    $('tipCost').textContent = '';
    $('tipText').textContent =
      'Düyməyə toxun və ya üzərinə gəl: burada izah və göstəricilər görünəcək. Sağ klik tikintini ləğv edib pulu qaytarır.';
    $('tipStats').innerHTML = '';
  }
  function showTab(t) {
    tab = t;
    for (const k in btnEls) btnEls[k].hidden = !BTN()[t].includes(k);
    document
      .querySelectorAll('#side .tabs button')
      .forEach(b => b.classList.toggle('on', b.dataset.tab === t));
  }
  function onBtn(k) {
    audioInit();
    showTip(k);
    const pl = P[0];
    if (over) return;
    if (B[k]) {
      if (pl.bq) {
        if (pl.bq.type === k && pl.bq.done) {
          placing = k;
          amode = false;
          toast('Yeri seç: xəritəyə toxun.');
          sfx('click');
        } else if (pl.bq.type !== k) {
          toast('Başqa tikinti gedir: ' + nameOf(pl.bq.type, 0));
          sfx('err');
        }
        return;
      }
      if (!reqOk(0, k)) {
        toast('Əvvəlcə lazımdır: ' + reqName(k));
        sfx('err');
        return;
      }
      if (pl.credits < B[k].cost) {
        toast('Vəsait çatışmır');
        sfx('err');
        return;
      }
      pl.credits -= B[k].cost;
      pl.bq = { type: k, p: 0, done: false };
      sfx('click');
      return;
    }
    const from = U[k].from;
    if (!hasB(0, from)) {
      toast('Əvvəlcə lazımdır: ' + nameOf(from, 0));
      sfx('err');
      return;
    }
    if (SKM && (UT[k] || 1) > pl.tier) {
      toast('Əvvəlcə Qərargahı ' + ROM[UT[k]] + ' səviyyəsinə yüksəlt');
      sfx('err');
      return;
    }
    if (SKM && popUsed(0) + popOf(k) > popCap(0)) {
      toast(
        pl.tier < 3
          ? 'Ordu limiti doludur (' + popCap(0) + '). Qərargahı yüksəlt.'
          : 'Ordu limiti doludur (' + popCap(0) + ').'
      );
      sfx('err');
      return;
    }
    if (pl.q[from].length >= 6) {
      toast('Növbə doludur');
      sfx('err');
      return;
    }
    if (pl.credits < U[k].cost) {
      toast('Vəsait çatışmır');
      sfx('err');
      return;
    }
    pl.credits -= U[k].cost;
    pl.q[from].push({ type: k, p: 0 });
    sfx('click');
  }
  function onCancel(k) {
    const pl = P[0];
    if (B[k]) {
      if (pl.bq && pl.bq.type === k) {
        pl.credits += B[k].cost;
        pl.bq = null;
        if (placing === k) placing = null;
        toast('Tikinti ləğv edildi');
      }
      return;
    }
    const q = pl.q[U[k].from];
    for (let i = q.length - 1; i >= 0; i--)
      if (q[i].type === k) {
        q.splice(i, 1);
        pl.credits += U[k].cost;
        toast(U[k].n + ' ləğv edildi');
        return;
      }
  }
  function refreshUI() {
    const pl = P[0];
    pl.shown += (pl.credits - pl.shown) * 0.3;
    if (Math.abs(pl.credits - pl.shown) < 1) pl.shown = pl.credits;
    $('cred').textContent = Math.floor(pl.shown);
    {
      const inc = (hasB(0, 'hq') ? hqInc(0) : 0) + PTS.reduce((a, p) => a + (p.own === 0 ? p.inc : 0), 0),
        sm = $('credBox').querySelector('small');
      if (sm && sm.dataset.v != inc) {
        sm.dataset.v = inc;
        sm.textContent = '+' + inc + '/san';
      }
    }
    {
      const pb = $('popBox');
      pb.hidden = !SKM;
      if (SKM) {
        const u = popUsed(0),
          c = popCap(0),
          k = u + '/' + c + pl.tier + (pl.tup ? Math.round(pl.tup.p * 20) : '');
        if (pb.dataset.k !== k) {
          pb.dataset.k = k;
          $('popTxt').textContent = u + '/' + c;
          $('tierTxt').textContent = ROM[pl.tier] + (pl.tup ? ' ' + Math.round(pl.tup.p * 100) + '%' : '');
          pb.classList.toggle('full', u >= c);
          pb.classList.toggle('up', !!pl.tup);
        }
      }
    }
    const low = pl.use > pl.pow;
    $('powTxt').textContent = pl.use + ' / ' + pl.pow;
    $('powFill').style.width = Math.min(100, pl.pow ? (pl.use / pl.pow) * 100 : 100) + '%';
    $('powBox').classList.toggle('low', low);
    $('clock').textContent = fmt(time);
    {
      const sc = $('score');
      sc.hidden = !PTS.length;
      if (PTS.length) {
        const a = PTS.filter(q => q.own === 0).length,
          b = PTS.filter(q => q.own === 1).length;
        $('scA').textContent = a;
        $('scB').textContent = b;
        const f = $('scF');
        f.style.width = (a + b ? (a / (a + b)) * 100 : 50) + '%';
        f.style.background = col(0).m;
        f.parentNode.style.background = col(1).d;
        $('scA').style.color = col(0).m;
        $('scB').style.color = col(1).m;
        const h = PTS.map(
          q =>
            `<span style="background:${q.own >= 0 ? col(q.own).m : '#2b3440'};color:${q.own >= 0 ? '#0b0f14' : '#fff'}">${q.L}</span>`
        ).join('');
        if (sc.dataset.h !== h) {
          sc.dataset.h = h;
          $('scPts').innerHTML = h;
        }
      }
    }
    for (const k in btnEls) {
      const el = btnEls[k],
        isB = !!B[k];
      let lock,
        prog = 0,
        q = 0,
        st = '';
      if (isB) {
        lock = !reqOk(0, k);
        if (pl.bq && pl.bq.type === k) {
          prog = pl.bq.p;
          st = pl.bq.done ? 'Yerləşdir' : Math.round(prog * 100) + '%';
        }
      } else {
        const from = U[k].from;
        lock = !hasB(0, from) || (SKM && (UT[k] || 1) > pl.tier);
        const qq = pl.q[from];
        q = qq.filter(i => i.type === k).length;
        if (qq[0] && qq[0].type === k) {
          prog = qq[0].p;
          st = Math.round(prog * 100) + '%';
        }
      }
      const ready = isB && !!pl.bq && pl.bq.type === k && pl.bq.done;
      el.classList.toggle('lock', lock);
      el.classList.toggle('ready', ready);
      el.classList.toggle('busy', prog > 0 && !ready);
      el.classList.toggle(
        'poor',
        !lock && !ready && !(isB && pl.bq && pl.bq.type === k) && pl.credits < (isB ? B[k] : U[k]).cost
      );
      el.style.setProperty('--p', (ready ? 100 : prog * 100).toFixed(1));
      el.querySelector('.q').textContent = q > 0 ? q : '';
      el.querySelector('.st').textContent = lock ? 'Tələb: ' + reqName(k) : st;
    }
    document.querySelector('#side .tabs [data-tab="b"]').classList.toggle('dot', !!pl.bq && pl.bq.done);
    $('sideTab').classList.toggle('ready', !!pl.bq && pl.bq.done);
    $('sideTab').querySelector('b').textContent =
      pl.bq && pl.bq.done ? 'Hazırdır' : pl.bq ? Math.round(pl.bq.p * 100) + '%' : 'Tikinti';
    $('aAtk').classList.toggle('on', amode);
    $('aBox').classList.toggle('on', boxMode);
    const card = $('selCard'),
      live = sel.filter(e => !e.dead);
    let key = '',
      name = '',
      sub = '',
      hp = -1,
      icon = null,
      btns = '',
      rank = 0;
    if (targeting) {
      key = 'tg';
      icon = 'super';
      name = nameOf('super', 0);
      sub = 'Hədəfi seç: xəritəyə toxun. Ləğv üçün ✕.';
    } else if (placing) {
      key = 'pl' + placing;
      icon = placing;
      name = nameOf(placing, 0);
      sub = 'Yeri seç: öz binalarına yaxın boş sahə. Ləğv üçün ✕.';
    } else if (live.length === 1 && live[0].cat === 'b') {
      const b = live[0],
        pr = b.type === 'barracks' || b.type === 'factory',
        arm = b.sellT && time - b.sellT < 3;
      icon = b.type;
      name = nameOf(b.type, 0);
      hp = b.hp / b.maxhp;
      sub = b.repair ? 'Təmir gedir…' : pr ? 'Toplanma nöqtəsi üçün xəritəyə toxun.' : '';
      key = 'b' + b.id + (b.repair ? 1 : 0) + (arm ? 1 : 0);
      const hqU = SKM && b.type === 'hq' && P[0].tier < 3;
      if (hqU) {
        key += 't' + P[0].tier + (P[0].tup ? 'u' : '');
        sub = P[0].tup
          ? 'Yüksəltmə gedir…'
          : 'Səviyyə ' + ROM[P[0].tier] + ' · gəlir +' + hqInc(0) + '/san · ordu ' + popCap(0);
      }
      btns =
        (hqU
          ? P[0].tup
            ? `<button data-sa="up" class="on">Ləğv et</button>`
            : `<button data-sa="up" class="gold">Yüksəlt ${ROM[P[0].tier + 1]} · ₼${TUPC[P[0].tier]}</button>`
          : '') +
        `<button data-sa="rep" class="${b.repair ? 'on' : ''}">${b.repair ? 'Təmiri dayandır' : 'Təmir et'}</button><button data-sa="sell" class="${arm ? 'warn' : ''}">${arm ? 'Əminsən? Sat' : 'Sat'}</button>`;
    } else if (live.length) {
      const c = {};
      for (const e of live) c[e.type] = (c[e.type] || 0) + 1;
      const main = Object.entries(c).sort((a, b) => b[1] - a[1])[0][0];
      icon = main;
      name = live.length === 1 ? U[main].n : live.length + ' birlik';
      hp = live.reduce((a, e) => a + e.hp / e.maxhp, 0) / live.length;
      rank = Math.max(...live.map(e => e.rank || 0));
      btns =
        live.length === 1 && main === 'mcv' ? '<button data-sa="deploy" class="on">Yerləşdir</button>' : '';
      sub =
        live.length === 1
          ? main === 'mcv'
            ? 'Boş sahəyə sür və yerləşdir.'
            : main === 'harv'
              ? 'Yük: ' + Math.round((live[0].cargo / CAP) * 100) + '%'
              : live[0].kills
                ? live[0].kills + ' düşmən məhv edib'
                : ''
          : Object.entries(c)
              .map(([k, v]) => v + ' ' + U[k].n)
              .join(', ');
      if (amode) sub += (sub ? ' · ' : '') + 'hücum rejimi';
      key = 'u' + JSON.stringify(c);
    }
    card.hidden = !key;
    if (!key) card.dataset.k = '';
    if (key) {
      if (card.dataset.k !== key) {
        card.dataset.k = key;
        drawIcon($('selIcon'), icon);
        $('selBtns').innerHTML = btns;
      }
      $('selName').textContent = name;
      $('selSub').textContent = sub;
      $('selRank').textContent = rank === 2 ? '★★ Elit' : rank === 1 ? '★ Veteran' : '';
      $('selHpW').hidden = hp < 0;
      if (hp >= 0) {
        const h = $('selHp');
        h.style.width = hp * 100 + '%';
        h.className = hp > 0.5 ? '' : hp > 0.25 ? 'mid' : 'lowhp';
      }
    }
    const sb = $('supBtn'),
      has = hasB(0, 'super');
    sb.hidden = !has;
    if (has) {
      const r = pl.sup >= SUPT;
      sb.classList.toggle('ready', r);
      sb.classList.toggle('on', targeting);
      sb.style.setProperty('--p', Math.min(100, (pl.sup / SUPT) * 100).toFixed(1));
      $('supTxt').textContent =
        nameOf('super', 0) +
        (r ? (targeting ? ': hədəf seç' : ': HAZIR') : ' ' + Math.floor((pl.sup / SUPT) * 100) + '%');
    }
  }
  $('selBtns').addEventListener('click', e => {
    const a = e.target.closest('button')?.dataset.sa;
    const b = sel[0];
    if (a === 'deploy' && b && b.type === 'mcv' && !b.dead) {
      if (!deployMCV(b)) {
        toast('Bura yerləşmək olmaz: boş, düz sahə lazımdır (neft yox).');
        sfx('err');
      }
      refreshUI();
      return;
    }
    if (!a || !b || b.cat !== 'b' || b.dead) return;
    if (a === 'up' && b.type === 'hq' && SKM) {
      const p = P[0];
      if (p.tup) {
        p.credits += p.tup.c;
        p.tup = null;
        toast('Yüksəltmə ləğv edildi');
      } else if (p.tier < 3) {
        const c = TUPC[p.tier];
        if (p.credits < c) {
          toast('Vəsait çatışmır: ₼' + c);
          sfx('err');
        } else {
          p.credits -= c;
          p.tup = { p: 0, c };
          sfx('click');
          toast('Qərargah yüksəlir: ' + TUPT[p.tier] + ' saniyə');
        }
      }
      $('selCard').dataset.k = '';
      refreshUI();
      return;
    }
    if (a === 'rep') {
      if (b.hp >= b.maxhp && !b.repair) {
        toast('Bina tamdır');
        return;
      }
      b.repair = !b.repair;
      sfx('click');
    } else if (a === 'sell') {
      if (b.sellT && time - b.sellT < 3) sellB(b);
      else {
        b.sellT = time;
        sfx('click');
      }
    }
    refreshUI();
  });
  $('supBtn').addEventListener('click', () => {
    audioInit();
    if (P[0].sup >= SUPT) {
      targeting = !targeting;
      placing = null;
      if (targeting) toast('Hədəfi seç: xəritəyə toxun.');
      sfx('click');
    } else {
      toast('Super silah hələ hazır deyil');
      sfx('err');
    }
  });
  function toast(m, k = '') {
    const box = $('toasts'),
      el = document.createElement('div');
    el.className = 'toast ' + k;
    el.innerHTML = '<i></i><span></span>';
    el.lastChild.textContent = m;
    box.prepend(el);
    while (box.children.length > (small() ? 2 : 3)) box.lastChild.remove();
    setTimeout(() => el.classList.add('out'), 3000);
    setTimeout(() => el.remove(), 3500);
  }

  /* ---------- input ---------- */
  const world = (sx, sy) => ({ x: cam.x + sx / cam.z, y: cam.y + sy / cam.z });
  function clampCam() {
    const vw = VW / cam.z,
      vh = VH / cam.z,
      mx = Math.max(140, vw * 0.3),
      my = Math.max(140, vh * 0.35);
    let lo = -mx,
      hi = WW - vw + mx;
    cam.x = hi < lo ? (WW - vw) / 2 : Math.max(lo, Math.min(hi, cam.x));
    lo = -my;
    hi = WH - vh + my;
    cam.y = hi < lo ? (WH - vh) / 2 : Math.max(lo, Math.min(hi, cam.y));
  }
  function zoomAt(sx, sy, nz) {
    nz = Math.max(0.35, Math.min(1.8, nz));
    const w = world(sx, sy);
    cam.z = nz;
    cam.x = w.x - sx / nz;
    cam.y = w.y - sy / nz;
    clampCam();
  }
  function center(x, y) {
    cam.x = x - VW / cam.z / 2;
    cam.y = y - VH / cam.z / 2;
    clampCam();
  }
  function pickAt(wx, wy, touch) {
    const tol = touch ? 12 : 5;
    let best = null,
      bd = 1e9;
    for (const e of ents) {
      if (e.dead || e.cat !== 'u' || !seen(e)) continue;
      const d = Math.hypot(e.x - wx, e.y - wy);
      if (d < e.r + tol && d < bd) {
        bd = d;
        best = e;
      }
    }
    if (best) return best;
    for (const e of ents) {
      if (e.dead || e.cat !== 'b' || !seen(e)) continue;
      if (wx >= e.tx * T && wx < (e.tx + e.w) * T && wy >= e.ty * T && wy < (e.ty + e.h) * T) return e;
    }
    return null;
  }
  function click(wx, wy, shift, touch) {
    if (targeting) {
      targeting = false;
      fireSuper(0, wx, wy);
      return;
    }
    if (placing) {
      const d = B[placing],
        tx = Math.round(wx / T - d.w / 2),
        ty = Math.round(wy / T - d.h / 2);
      if (canPlace(0, placing, tx, ty)) {
        addB(0, placing, tx, ty, true);
        P[0].bq = null;
        placing = null;
        sfx('place');
      } else {
        toast('Bura tikmək olmaz. Öz binalarına yaxın, boş yer seç.');
        sfx('err');
      }
      return;
    }
    const e = pickAt(wx, wy, touch),
      units = sel.filter(s => s.cat === 'u' && !s.dead);
    if (e && e.team === 0) {
      const now = performance.now();
      if (e.cat === 'u' && now - lastClick.t < 380 && lastClick.type === e.type) {
        sel = ents.filter(
          o =>
            !o.dead &&
            o.team === 0 &&
            o.type === e.type &&
            o.x > cam.x &&
            o.x < cam.x + VW / cam.z &&
            o.y > cam.y &&
            o.y < cam.y + VH / cam.z
        );
      } else if (shift) {
        sel = sel.includes(e) ? sel.filter(s => s !== e) : [...sel, e];
      } else sel = [e];
      lastClick = { t: now, type: e.type };
      sfx('click');
      return;
    }
    if (units.length) {
      if (e && e.team === 1) {
        for (const u of units)
          if (u.type !== 'harv' && canHit(u, e)) {
            u.order = { t: 'attack', id: e.id };
            u.repath = 0;
            u.raid = false;
          }
        fx.push({ k: 'mk', x: e.x, y: e.y, l: 0.5, m: 0.5, c: '#ff6a4a' });
        sfx('ack');
        return;
      }
      const ti = I(Math.max(0, Math.min(MW - 1, (wx / T) | 0)), Math.max(0, Math.min(MH - 1, (wy / T) | 0))),
        harvs = units.filter(u => u.type === 'harv'),
        fight = units.filter(u => u.type !== 'harv');
      if (harvs.length && res[ti]) {
        for (const h of harvs) {
          h.order = { t: 'harvest' };
          h.rt = ti;
          h.hs = 'go';
          pathTo(h, (ti % MW) * T + 16, ((ti / MW) | 0) * T + 16);
        }
      } else moveGroup(harvs, wx, wy, 'move');
      moveGroup(
        fight.filter(u => !U[u.type].nav),
        wx,
        wy,
        amode ? 'amove' : 'move'
      );
      moveGroup(
        fight.filter(u => U[u.type].nav),
        wx,
        wy,
        amode ? 'amove' : 'move'
      );
      fx.push({ k: 'mk', x: wx, y: wy, l: 0.5, m: 0.5, c: amode ? '#ffb347' : '#7dffc0' });
      sfx('ack');
      return;
    }
    const sb = sel.length === 1 && sel[0].cat === 'b' && !sel[0].dead ? sel[0] : null;
    if (sb && (sb.type === 'barracks' || sb.type === 'factory')) {
      sb.rally = { x: wx, y: wy };
      fx.push({ k: 'mk', x: wx, y: wy, l: 0.5, m: 0.5, c: '#7dffc0' });
      sfx('ack');
      return;
    }
    sel = [];
  }
  function boxSelect(b, shift) {
    const a = world(Math.min(b.x0, b.x1), Math.min(b.y0, b.y1)),
      c = world(Math.max(b.x0, b.x1), Math.max(b.y0, b.y1));
    let got = ents.filter(
      e => !e.dead && e.team === 0 && e.cat === 'u' && e.x >= a.x && e.x <= c.x && e.y >= a.y && e.y <= c.y
    );
    if (got.some(e => e.type !== 'harv')) got = got.filter(e => e.type !== 'harv');
    sel = shift ? [...new Set([...sel, ...got])] : got;
    if (got.length) sfx('click');
  }
  const ptrs = new Map();
  let g = null;
  cv.addEventListener('pointerdown', e => {
    try {
      cv.setPointerCapture(e.pointerId);
    } catch (_) {}
    audioInit();
    ptrs.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
    const touch = e.pointerType !== 'mouse';
    if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      g = {
        k: 'pinch',
        d0: Math.hypot(a.x - b.x, a.y - b.y) || 1,
        z0: cam.z,
        cx: (a.x + b.x) / 2,
        cy: (a.y + b.y) / 2,
        camX: cam.x,
        camY: cam.y
      };
      dragBox = null;
      return;
    }
    if (!touch && e.button === 2) {
      if (targeting) targeting = false;
      else if (placing) placing = null;
      else if (amode) amode = false;
      else sel = [];
      return;
    }
    if (!touch && e.button === 1) {
      g = { k: 'press', sx: e.offsetX, sy: e.offsetY, moved: true, mode: 'pan', camX: cam.x, camY: cam.y };
      return;
    }
    hover = world(e.offsetX, e.offsetY);
    g = {
      k: 'press',
      sx: e.offsetX,
      sy: e.offsetY,
      moved: false,
      mode: placing && touch ? 'ghost' : null,
      camX: cam.x,
      camY: cam.y,
      shift: e.shiftKey,
      touch
    };
  });
  cv.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') mouseAt = { x: e.offsetX, y: e.offsetY };
    hover = world(e.offsetX, e.offsetY);
    const p = ptrs.get(e.pointerId);
    if (p) {
      p.x = e.offsetX;
      p.y = e.offsetY;
    }
    if (!g) return;
    if (g.k === 'pinch' && ptrs.size >= 2) {
      const [a, b] = [...ptrs.values()],
        d = Math.hypot(a.x - b.x, a.y - b.y),
        cx = (a.x + b.x) / 2,
        cy = (a.y + b.y) / 2;
      cam.x = g.camX;
      cam.y = g.camY;
      cam.z = g.z0;
      zoomAt(g.cx, g.cy, (g.z0 * d) / g.d0);
      cam.x -= (cx - g.cx) / cam.z;
      cam.y -= (cy - g.cy) / cam.z;
      clampCam();
      return;
    }
    if (g.k !== 'press') return;
    const dx = e.offsetX - g.sx,
      dy = e.offsetY - g.sy;
    if (!g.moved && Math.hypot(dx, dy) > 8) {
      g.moved = true;
      if (!g.mode) g.mode = (!g.touch || boxMode) && !placing ? 'box' : 'pan';
    }
    if (g.mode === 'box') dragBox = { x0: g.sx, y0: g.sy, x1: e.offsetX, y1: e.offsetY };
    else if (g.mode === 'pan') {
      cam.x = g.camX - dx / cam.z;
      cam.y = g.camY - dy / cam.z;
      clampCam();
    }
  });
  const up = e => {
    ptrs.delete(e.pointerId);
    if (g && g.k === 'press') {
      if (g.mode === 'box' && dragBox) boxSelect(dragBox, g.shift);
      else if (!g.moved || g.mode === 'ghost') {
        const w = world(e.offsetX, e.offsetY);
        click(w.x, w.y, g.shift, g.touch);
      }
    }
    dragBox = null;
    g = null;
  };
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', e => {
    ptrs.delete(e.pointerId);
    dragBox = null;
    g = null;
  });
  cv.addEventListener('pointerleave', e => {
    if (e.pointerType === 'mouse') mouseAt = null;
  });
  cv.addEventListener(
    'wheel',
    e => {
      e.preventDefault();
      zoomAt(e.offsetX, e.offsetY, cam.z * Math.pow(1.0015, -e.deltaY));
    },
    { passive: false }
  );
  cv.addEventListener('contextmenu', e => e.preventDefault());
  const miniGo = e => {
    const r = mini.getBoundingClientRect();
    center(((e.clientX - r.left) / r.width) * WW, ((e.clientY - r.top) / r.height) * WH);
  };
  mini.addEventListener('pointerdown', e => {
    try {
      mini.setPointerCapture(e.pointerId);
    } catch (_) {}
    miniGo(e);
  });
  mini.addEventListener('pointermove', e => {
    if (e.buttons) miniGo(e);
  });
  addEventListener('keydown', e => {
    if (!running) return;
    keys[e.key.toLowerCase()] = true;
    const k = e.key.toLowerCase();
    if (k === 'escape') {
      placing = null;
      targeting = false;
      amode = false;
      sel = [];
    } else if (k === 'a' && !e.ctrlKey) {
      amode = !amode;
    } else if (k === ' ' || k === 'h') {
      const hq = ents.find(x => !x.dead && x.team === 0 && x.type === 'hq');
      if (hq) center(hq.x, hq.y);
      e.preventDefault();
    } else if (k === 'p') togglePause();
  });
  addEventListener('keyup', e => {
    keys[e.key.toLowerCase()] = false;
  });
  document
    .querySelectorAll('#side .tabs button')
    .forEach(b => b.addEventListener('click', () => showTab(b.dataset.tab)));
  $('aAll').onclick = () => {
    sel = ents.filter(e => !e.dead && e.team === 0 && e.cat === 'u' && e.type !== 'harv' && e.type !== 'mcv');
    sfx('click');
  };
  $('aAtk').onclick = () => {
    amode = !amode;
  };
  $('aBox').onclick = () => {
    boxMode = !boxMode;
  };
  $('aX').onclick = () => {
    placing = null;
    targeting = false;
    amode = false;
    sel = [];
  };
  $('bMenu').onclick = () => togglePause();
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && running && !paused && !over) togglePause();
  });

  /* ---------- audio ---------- */
  let OPT = { mus: 0.7, sfx: 1, fxq: 1, hints: 1 };
  let ac = null,
    nb = null,
    sfxG = null,
    musG = null,
    rev = null,
    sfxOn = true,
    musOn = true;
  const sl = {},
    MUS = { next: 0, step: 0, int: 0.1, timer: 0 };
  function audioInit() {
    if (ac) {
      if (ac.state === 'suspended') ac.resume();
      return;
    }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = nb.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      const comp = ac.createDynamicsCompressor();
      comp.threshold.value = -16;
      comp.ratio.value = 4;
      comp.connect(ac.destination);
      const bus = ac.createGain();
      bus.gain.value = 0.9;
      bus.connect(comp);
      sfxG = ac.createGain();
      sfxG.gain.value = OPT.sfx;
      sfxG.connect(bus);
      musG = ac.createGain();
      musG.gain.value = 0.42 * OPT.mus;
      musG.connect(bus);
      rev = ac.createConvolver();
      const L = (ac.sampleRate * 1.8) | 0,
        ir = ac.createBuffer(2, L, ac.sampleRate);
      for (let c = 0; c < 2; c++) {
        const ch = ir.getChannelData(c);
        for (let i = 0; i < L; i++) ch[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 3);
      }
      rev.buffer = ir;
      const rg = ac.createGain();
      rg.gain.value = 0.28;
      rev.connect(rg).connect(bus);
      MUS.next = ac.currentTime + 0.4;
      MUS.timer = setInterval(musTick, 90);
    } catch (e) {
      ac = null;
    }
  }
  function route(g, wet, dest) {
    g.connect(dest || sfxG);
    if (wet) {
      const w = ac.createGain();
      w.gain.value = wet;
      g.connect(w);
      w.connect(rev);
    }
  }
  function nz(t0, dur, f, type, v, o = {}) {
    const s = ac.createBufferSource();
    s.buffer = nb;
    const fl = ac.createBiquadFilter();
    fl.type = type;
    fl.frequency.setValueAtTime(f, t0);
    if (o.f2) fl.frequency.exponentialRampToValueAtTime(o.f2, t0 + dur);
    fl.Q.value = o.q || 1;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t0 + (o.att || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(fl).connect(g);
    route(g, o.wet, o.dest);
    s.start(t0, Math.random() * 1.4);
    s.stop(t0 + dur + 0.05);
  }
  function tn(t0, f1, f2, dur, v, type, o = {}) {
    const os = ac.createOscillator();
    os.type = type;
    os.frequency.setValueAtTime(f1, t0);
    if (f2 !== f1) os.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t0 + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, v), t0 + (o.att || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    os.connect(g);
    route(g, o.wet, o.dest);
    os.start(t0);
    os.stop(t0 + dur + 0.05);
  }
  function sfx(k, x, y) {
    if (!ac || !sfxOn) return;
    const now = ac.currentTime,
      lim =
        {
          laser: 0.08,
          flame: 0.12,
          shot: 0.06,
          cannon: 0.09,
          rocket: 0.12,
          boom: 0.07,
          bigboom: 0.25,
          cash: 0.15
        }[k] || 0.04;
    if (sl[k] && now - sl[k] < lim) return;
    let v = 1;
    if (x !== undefined) {
      const cx = cam.x + VW / cam.z / 2,
        cy = cam.y + VH / cam.z / 2;
      v = Math.max(0, 1 - Math.hypot(x - cx, y - cy) / ((VW / cam.z) * 1.1));
      if (v < 0.05) return;
    }
    sl[k] = now;
    const r = () => 0.9 + Math.random() * 0.2;
    try {
      switch (k) {
        case 'shot':
          nz(now, 0.07, 2600 * r(), 'highpass', 0.1 * v, { wet: 0.15 });
          nz(now, 0.035, 900 * r(), 'bandpass', 0.08 * v, { q: 3 });
          break;
        case 'cannon':
          tn(now, 150 * r(), 40, 0.32, 0.38 * v, 'sine', { wet: 0.3 });
          nz(now, 0.45, 1500, 'lowpass', 0.32 * v, { f2: 180, wet: 0.35 });
          nz(now, 0.05, 3200, 'highpass', 0.08 * v);
          break;
        case 'rocket':
          nz(now, 0.55, 500, 'bandpass', 0.18 * v, { q: 2, f2: 2400, wet: 0.2 });
          tn(now, 280, 900, 0.2, 0.03 * v, 'sawtooth');
          break;
        case 'laser':
          tn(now, 2300 * r(), 300, 0.17, 0.07 * v, 'sine', { wet: 0.25 });
          tn(now, 2316, 320, 0.17, 0.035 * v, 'square');
          break;
        case 'flame':
          nz(now, 0.32, 700, 'bandpass', 0.16 * v, { q: 0.8, f2: 380, wet: 0.1 });
          nz(now, 0.25, 3200, 'highpass', 0.035 * v);
          break;
        case 'boom':
          tn(now, 85, 28, 0.75, 0.48 * v, 'sine', { wet: 0.4 });
          nz(now, 1.1, 1600, 'lowpass', 0.48 * v, { f2: 90, wet: 0.5 });
          for (let i = 0; i < 4; i++) nz(now + 0.05 + Math.random() * 0.3, 0.05, 4200, 'highpass', 0.05 * v);
          break;
        case 'bigboom':
          tn(now, 62, 22, 1.5, 0.62 * v, 'sine', { wet: 0.5 });
          nz(now, 2.3, 1200, 'lowpass', 0.62 * v, { f2: 55, wet: 0.6 });
          for (let i = 0; i < 8; i++) nz(now + 0.1 + Math.random() * 0.9, 0.06, 3600, 'highpass', 0.06 * v);
          break;
        case 'ready':
          [784, 988, 1319].forEach((f, i) => tn(now + i * 0.075, f, f, 0.4, 0.06, 'triangle', { wet: 0.35 }));
          break;
        case 'click':
          tn(now, 1500, 950, 0.035, 0.045, 'sine');
          break;
        case 'ack': {
          nz(now, 0.07, 2600, 'bandpass', 0.06, { q: 2 });
          const b = fac[0] === 'green' ? 880 : 620;
          tn(now + 0.06, b, b, 0.06, 0.05, 'square');
          tn(now + 0.13, b * 1.26, b * 1.26, 0.08, 0.05, 'square');
          break;
        }
        case 'err':
          tn(now, 220, 170, 0.2, 0.07, 'sawtooth');
          tn(now, 233, 180, 0.2, 0.05, 'sawtooth');
          break;
        case 'alarm':
          for (let i = 0; i < 2; i++) {
            tn(now + i * 0.46, 600, 900, 0.23, 0.07, 'sawtooth', { wet: 0.25 });
            tn(now + i * 0.46 + 0.23, 900, 600, 0.23, 0.07, 'sawtooth', { wet: 0.25 });
          }
          break;
        case 'place':
          tn(now, 170, 55, 0.28, 0.32, 'sine', { wet: 0.2 });
          nz(now, 0.16, 800, 'lowpass', 0.25);
          tn(now + 0.07, 1900, 1850, 0.18, 0.03, 'triangle', { wet: 0.35 });
          break;
        case 'cash':
          tn(now, 1568, 1568, 0.12, 0.05, 'sine', { wet: 0.25 });
          tn(now + 0.06, 2349, 2349, 0.2, 0.04, 'sine', { wet: 0.25 });
          break;
        case 'tornado':
          nz(now, 9.5, 260, 'bandpass', 0.28, { q: 1.4, f2: 950, wet: 0.45, att: 1 });
          nz(now, 9.5, 110, 'lowpass', 0.22, { wet: 0.3, att: 1 });
          break;
        case 'incoming':
          tn(now, 1900, 280, 3.1, 0.07, 'sine', { wet: 0.35 });
          break;
      }
    } catch (e) {}
  }
  const PROG = {
      green: [
        [50, 57, 62, 65],
        [46, 53, 58, 62],
        [48, 55, 60, 64],
        [45, 52, 57, 61]
      ],
      iron: [
        [40, 47, 52, 55],
        [36, 43, 48, 52],
        [43, 50, 55, 59],
        [38, 45, 50, 53]
      ]
    },
    mf = n => 440 * Math.pow(2, (n - 69) / 12);
  function musTick() {
    if (!ac || !running || paused || over || !musOn) return;
    const spb = 60 / 92 / 2;
    if (MUS.next < ac.currentTime) MUS.next = ac.currentTime + 0.05;
    while (MUS.next < ac.currentTime + 0.3) {
      try {
        musStep(MUS.step, MUS.next);
      } catch (e) {}
      MUS.next += spb;
      MUS.step++;
    }
  }
  function musStep(st, t) {
    const ch = PROG[fac[0]][Math.floor(st / 16) % 4],
      s = st % 16,
      I = MUS.int,
      D = { dest: musG };
    if (s === 0)
      for (const n of ch.slice(1)) {
        const o = ac.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = mf(n);
        o.detune.value = (Math.random() - 0.5) * 14;
        const f = ac.createBiquadFilter();
        f.type = 'lowpass';
        f.frequency.value = 650 + I * 1000;
        const g = ac.createGain();
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.045, t + 1.2);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 5.6);
        o.connect(f).connect(g);
        g.connect(musG);
        const w = ac.createGain();
        w.gain.value = 0.4;
        g.connect(w);
        w.connect(rev);
        o.start(t);
        o.stop(t + 5.8);
      }
    if (s === 0 || s === 6 || s === 8 || s === 14)
      tn(t, mf(ch[0] - 12), mf(ch[0] - 12), 0.5, 0.13, 'triangle', D);
    if (I > 0.15 && s % 2 === 0) {
      const n = ch[(s / 2) % 4] + 12 + (s >= 8 ? 12 : 0);
      tn(t, mf(n), mf(n), 0.25, 0.02 + I * 0.02, 'triangle', { dest: musG, wet: 0.3 });
    }
    if (I > 0.4) {
      if (s % 8 === 0) tn(t, 120, 40, 0.25, 0.35 * I, 'sine', D);
      if (s % 8 === 4) nz(t, 0.15, 1800, 'bandpass', 0.12 * I, { q: 0.7, dest: musG });
      if (s % 2 === 1) nz(t, 0.04, 7000, 'highpass', 0.035 * I, { dest: musG });
    }
  }

  /* ---------- loop ---------- */
  function update(dt) {
    time += dt;
    for (const pl of P) {
      updProd(pl, dt);
      const sb = ents.find(e => !e.dead && e.team === pl.team && e.type === 'super' && e.bt >= 1);
      if (sb) {
        if (pl.sup < SUPT) pl.sup += dt * (pl.use > pl.pow ? 0.5 : 1) * (pl.team === 1 ? AI.spd : 1);
        if (pl.team === 0 && pl.sup >= SUPT && !pl.ann) {
          pl.ann = true;
          toast(nameOf('super', 0) + ' hazırdır! Yuxarıdakı düyməyə bas.');
          sfx('ready');
        }
        if (pl.team === 1 && pl.sup >= SUPT - 30 && !pl.warn) {
          pl.warn = true;
          toast('Düşmənin super silahı 30 saniyəyə hazır olacaq!', 'bad');
          sfx('alarm');
          ping(sb.x, sb.y);
        }
      } else pl.sup = 0;
      if (pl.sup < SUPT - 30) {
        pl.ann = false;
        pl.warn = false;
      }
    }
    smT -= dt;
    const puff = smT <= 0;
    if (puff) smT = 0.15;
    for (const e of ents) {
      if (e.dead) continue;
      if (e.cat === 'u') updUnit(e, dt);
      else {
        if (e.bt < 1) e.bt = Math.min(1, e.bt + dt * 1.2);
        if ((e.type === 'turret' || e.type === 'laser') && e.bt >= 1) updTurret(e, dt);
        if (e.type === 'mine' && e.bt >= 1) {
          for (const o of ents)
            if (
              !o.dead &&
              o.team !== e.team &&
              o.cat === 'u' &&
              !U[o.type].fly &&
              Math.hypot(o.x - e.x, o.y - e.y) < 18
            ) {
              for (const q of ents)
                if (
                  !q.dead &&
                  q.team !== e.team &&
                  q.cat === 'u' &&
                  !U[q.type].fly &&
                  Math.hypot(q.x - e.x, q.y - e.y) < 46
                )
                  hurt(q, 240, null);
              kill(e);
              boom(e.x, e.y, 1.4);
              if (o.team === 0) toast('Mina partladı!', 'bad');
              break;
            }
        }
        if (e.repair && !e.dead) {
          if (e.hp >= e.maxhp) e.repair = false;
          else {
            const add = e.maxhp * (time - (e.hitT ?? -99) < 3 ? 0.012 : 0.035) * dt,
              cst = ((B[e.type].cost || 1500) * 0.3 * add) / e.maxhp;
            if (P[e.team].credits >= cst) {
              P[e.team].credits -= cst;
              e.hp = Math.min(e.maxhp, e.hp + add);
              if (Math.random() < 0.1)
                fx.push({
                  k: 'mz',
                  x: e.tx * T + Math.random() * e.w * T,
                  y: e.ty * T + Math.random() * e.h * T,
                  l: 0.12,
                  m: 0.12,
                  s: 2.5
                });
            } else e.repair = false;
          }
        }
        if (puff && e.hp < e.maxhp * 0.5 && Math.random() < 0.5)
          fx.push({
            k: 'sm',
            x: e.tx * T + Math.random() * e.w * T,
            y: e.ty * T + Math.random() * e.h * T,
            vx: 0,
            vy: -8,
            l: 1.5,
            m: 1.5,
            s: 5
          });
        if (puff && e.hp < e.maxhp * 0.25 && Math.random() < 0.4)
          fx.push({
            k: 'fi',
            x: e.tx * T + Math.random() * e.w * T,
            y: e.ty * T + Math.random() * e.h * T,
            vx: 0,
            vy: -12,
            l: 0.5,
            m: 0.7,
            s: 4
          });
        if (puff && e.type === 'power' && e.team === 1 && Math.random() < 0.5)
          fx.push({ k: 'sm', x: e.tx * T + 46, y: e.ty * T + 12, vx: 4, vy: -14, l: 2, m: 2, s: 4 });
      }
    }
    for (const pl of P)
      if (hasB(pl.team, 'hq')) pl.credits += hqInc(pl.team) * dt * (pl.team === 1 ? AI.inc : 1);
    if (SKM) {
      const a = P[1],
        at = 1 + (time > D.first + 30) + (time > D.first + 330);
      if (at > a.tier) a.tier = at;
      const p = P[0];
      if (p.tup) {
        if (!hasB(0, 'hq')) {
          p.credits += p.tup.c;
          p.tup = null;
          toast('Qərargah itdi: yüksəltmə ləğv edildi.', 'bad');
        } else {
          p.tup.p += (dt / TUPT[p.tier]) * (p.use > p.pow ? 0.5 : 1);
          if (p.tup.p >= 1) {
            p.tup = null;
            p.tier++;
            sfx('ready');
            toast(
              'Qərargah ' +
                ROM[p.tier] +
                ' səviyyəsinə yüksəldi! Yeni bölmələr, +gəlir, ordu limiti ' +
                popCap(0) +
                '.'
            );
            const h = ents.find(e => !e.dead && e.team === 0 && e.type === 'hq');
            if (h) fx.push({ k: 'tx', x: h.x, y: h.y - 30, l: 2, m: 2, s: 'Səviyyə ' + ROM[p.tier] });
          }
        }
      }
    }
    if (PTS.length) updPts(dt);
    ecoT -= dt;
    if (ecoT <= 0) {
      ecoT = 1;
      for (const pl of P) {
        const hv = ents.some(e => !e.dead && e.team === pl.team && e.type === 'harv'),
          rf = nearestOwn({ team: pl.team, x: PB[0] * T, y: PB[1] * T }, 'refinery');
        if (!hv && rf && !pl.q.factory.some(q => q.type === 'harv')) {
          if (pl.noH === 0 && pl.team === 0)
            toast('Toplayıcı qalmadı. 20 saniyəyə ehtiyat toplayıcı gələcək.', 'bad');
          if (++pl.noH >= 20) {
            pl.noH = 0;
            const dk = dock(rf),
              h = addU(pl.team, 'harv', dk[0], dk[1]);
            h.order = { t: 'harvest' };
            h.hs = 'seek';
            if (pl.team === 0) {
              toast('Ehtiyat toplayıcı gəldi.');
              sfx('ready');
            }
          }
        } else pl.noH = 0;
      }
    }
    MUS.int = Math.max(0.1, MUS.int - dt * 0.012);
    separate();
    updProj(dt);
    updSpecials(dt);
    updFx(dt);
    if (dirty) {
      ents = ents.filter(e => !e.dead);
      dirty = false;
    }
    visT -= dt;
    if (visT <= 0) {
      visT = 0.2;
      computeVis();
    }
    aiT -= dt;
    if (aiT <= 0) {
      aiT = 1;
      aiThink();
    }
    endT -= dt;
    if (endT <= 0) {
      endT = 1;
      checkEnd();
    }
  }
  function checkEnd() {
    if (over) return;
    const pb = ents.some(e => !e.dead && e.team === 0 && e.cat === 'b' && e.type !== 'mine'),
      pu = ents.some(e => !e.dead && e.team === 0 && e.cat === 'u' && e.type !== 'harv'),
      eb = ents.some(e => !e.dead && e.team === 1 && e.cat === 'b' && e.type !== 'mine');
    if (MS) {
      if (!pb && !pu) return endGame(false, 'Bütün qüvvələrimiz məhv edildi.');
      return missionTick();
    }
    if (!eb) endGame(true);
    else if (!pb && !pu) endGame(false);
  }
  let wasTut = false,
    lastMap = null;
  function endGame(win, reason) {
    if (over) return;
    wasTut = !!TUT || (wasTut && false);
    if (TUT) tutEnd(false);
    over = true;
    let rwH = '';
    if (SKM && !wasTut && api.onResult) {
      try {
        rwH =
          api.onResult({
            win,
            diff: DIFF.indexOf(D),
            time,
            killed: stats.killed,
            lost: stats.lost,
            built: stats.built,
            map: MAPID || 'custom'
          }) || '';
      } catch (e) {
        console.error(e);
      }
    }
    placing = null;
    targeting = false;
    sfx(win ? 'ready' : 'bigboom');
    if (MS && win) saveCamp(MS.i, MS.side);
    wxStop();
    setTimeout(() => {
      const s = $('endScr');
      const btns = MS
        ? win
          ? (MS.i < MS.list.length - 1 ? '<button class="pri" data-a="next">Növbəti missiya</button>' : '') +
            '<button class="sec" data-a="camp">Kampaniya xəritəsi</button>'
          : '<button class="pri" data-a="again">Yenidən cəhd et</button><button class="sec" data-a="camp">Kampaniya xəritəsi</button>'
        : '<button class="pri" data-a="again">Yenidən oyna</button><button class="sec" data-a="menu">Əsas menyu</button>';
      s.innerHTML = `<div class="card"><h2></h2><p class="lead"></p><dl class="stt"><div><dt>Vaxt</dt><dd>${fmt(time)}</dd></div><div><dt>Hazırlanan birlik</dt><dd>${stats.built}</dd></div><div><dt>Məhv edilən düşmən</dt><dd>${stats.killed}</dd></div><div><dt>İtki</dt><dd>${stats.lost}</dd></div></dl>${rwH}${btns}</div>`;
      s.querySelector('h2').textContent = wasTut
        ? win
          ? 'Təlim tamamlandı!'
          : 'Yenidən cəhd et'
        : MS
          ? win
            ? 'Missiya tamamlandı!'
            : 'Missiya uğursuz'
          : win
            ? 'Qələbə!'
            : 'Məğlubiyyət';
      s.querySelector('.lead').textContent = MS
        ? win
          ? MS.cfg.win + (MS.i === MS.list.length - 1 ? ' Kampaniya bitdi, təbriklər, komandir!' : '')
          : reason || 'Bazamız düşdü.'
        : win
          ? fac[0] === 'green'
            ? 'Dəmir Birliyin bazası dağıdıldı. Xəzər sahili azaddır.'
            : 'Yaşıl Cəbhənin bazası dağıdıldı. Xəzərin nefti bizimdir.'
          : 'Bazamız düşdü. Amma müharibə hələ bitməyib.';
      if (wasTut && win)
        s.querySelector('.lead').textContent =
          'Əla iş, komandir! Artıq nöqtə tutmağı, baza qurmağı, ordu hazırlamağı və hücumu bilirsən. İndi Sərbəst döyüşdə və ya Kampaniyada özünü sına.';
      s.hidden = false;
    }, 1600);
  }
  function saveCamp(i, side) {
    const key = side === 'iron' ? 'neft-camp-iron' : 'neft-camp';
    try {
      const c = JSON.parse(localStorage.getItem(key) || '{}');
      c.done = [...new Set([...(c.done || []), i])];
      localStorage.setItem(key, JSON.stringify(c));
    } catch (e) {}
  }
  function evalObj(o) {
    switch (o.t) {
      case 'build':
        return hasB(0, o.type);
      case 'army':
        return ents.filter(e => !e.dead && e.team === 0 && e.cat === 'u' && e.type !== 'harv').length >= o.n;
      case 'destroy':
        return !ents.some(e => !e.dead && e.team === 1 && e.cat === 'b' && e.type !== 'mine');
      case 'destroyType':
        return !ents.some(e => !e.dead && e.team === 1 && e.type === o.type);
      case 'survive':
        return time >= o.s;
      case 'have':
        return ents.filter(e => !e.dead && e.team === 0 && e.type === o.type).length >= o.n;
    }
    return false;
  }
  function missionTick() {
    const c = MS.cfg;
    let all = true;
    for (let i = 0; i < MS.objs.length; i++) {
      const o = MS.objs[i];
      if (o.t === 'protect') {
        const alive = o.type === 'vip' ? ents.filter(e => !e.dead && e.vip).length : hasB(0, o.type) ? 1 : 0;
        o.cur = alive;
        if (alive < (o.min || 1)) return endGame(false, o.failTxt);
        continue;
      }
      if (o.done) continue;
      if (c.seq && MS.objs.slice(0, i).some(q => q.t !== 'protect' && !q.done)) {
        all = false;
        continue;
      }
      if (evalObj(o)) {
        o.done = true;
        sfx('ready');
        toast('Tapşırıq yerinə yetirildi: ' + o.txt);
        const nx = MS.objs.find(q => !q.done && q.t !== 'protect'),
          ref = MS;
        if (nx && nx.hint && OPT.hints)
          setTimeout(() => {
            if (!over && MS === ref) toast(nx.hint);
          }, 1800);
      } else all = false;
    }
    if (c.limit && time > c.limit && !all)
      return endGame(false, 'Vaxt bitdi. Düşmən emal zavodlarını qorudu.');
    if (c.waves && time >= MS.nextWave) {
      spawnWave(MS.wave++);
      MS.nextWave = time + c.waves.every;
    }
    for (const r of MS.reinf)
      if (!r.done && time >= r.t) {
        r.done = true;
        const sp = [Math.min(MW - 2, PB[0] + 4), MH - 2];
        for (const [t, n] of r.u)
          for (let k = 0; k < n; k++)
            spawnNear(0, t, sp[0] + (Math.random() - 0.5) * 4, sp[1] - Math.random() * 2);
        toast('Əlavə qüvvələr gəldi!');
        ping(sp[0] * T, sp[1] * T);
        sfx('ready');
      }
    for (const u of ents)
      if (!u.dead && u.team === 1 && u.raid && u.order.t === 'idle') {
        const tg = aiTarget(u);
        if (tg) {
          u.order = { t: 'amove', x: tg.x, y: tg.y };
          pathTo(u, tg.x, tg.y);
        }
      }
    if (all) return endGame(true);
    renderObjs();
  }
  const small = () => innerWidth < 760 || innerHeight < 520;
  function renderObjs() {
    const el = $('objs');
    if (!MS) {
      el.hidden = true;
      return;
    }
    el.hidden = false;
    const c = MS.cfg;
    let h = '';
    if (MS.objOpen === undefined) MS.objOpen = !small();
    const sm = !MS.objOpen;
    const nDone = MS.objs.filter(o => o.done).length,
      nAll = MS.objs.filter(o => o.t !== 'protect').length;
    if (c.limit) h += `<div class="ot">Qalan vaxt: <b>${fmt(Math.max(0, c.limit - time))}</b></div>`;
    const cur = MS.objs.find(o => !o.done && o.t !== 'protect');
    MS.objs.forEach((o, i) => {
      if (sm && o !== cur && !(o.t === 'protect')) return;
      const lock = c.seq && MS.objs.slice(0, i).some(q => q.t !== 'protect' && !q.done);
      let extra = '';
      if (o.t === 'survive' && !o.done) extra = ' · ' + fmt(Math.max(0, o.s - time));
      if (o.t === 'protect' && o.type === 'vip') extra = ` · ${o.cur ?? 3}/3`;
      h += `<div class="ob ${o.done ? 'done' : ''} ${lock ? 'lock' : ''} ${o.t === 'protect' ? 'pro' : ''}"><i></i><span>${o.txt}${extra}</span></div>`;
    });
    el.classList.toggle('sm', small());
    el.innerHTML =
      '<div class="oh">Tapşırıqlar ' + nDone + '/' + nAll + (MS.objOpen ? ' ▴' : ' ▾') + '</div>' + h;
  }
  $('objs').addEventListener('click', () => {
    if (MS) {
      MS.objOpen = !MS.objOpen;
      renderObjs();
    }
  });
  function spawnNear(team, type, tx, ty) {
    tx = Math.max(1, Math.min(MW - 2, Math.round(tx)));
    ty = Math.max(1, Math.min(MH - 2, Math.round(ty)));
    const p = pass(tx, ty) ? [tx, ty] : nearestFree(tx, ty, tx, ty) || [tx, ty];
    return addU(
      team,
      type,
      p[0] * T + 16 + (Math.random() - 0.5) * 10,
      p[1] * T + 16 + (Math.random() - 0.5) * 10
    );
  }
  function forceB(team, type, tx, ty) {
    const d = B[type];
    for (let r = 0; r < 8; r++)
      for (let y = ty - r; y <= ty + r; y++)
        for (let x = tx - r; x <= tx + r; x++) {
          if (Math.max(Math.abs(x - tx), Math.abs(y - ty)) !== r) continue;
          let ok = true;
          for (let yy = y - (team === 1 && type !== 'turret' ? 1 : 0); yy < y + d.h && ok; yy++)
            for (let xx = x; xx < x + d.w; xx++) {
              if (!inb(xx, yy) || ter[I(xx, yy)] >= 2 || occ[I(xx, yy)] || res[I(xx, yy)]) {
                ok = false;
                break;
              }
            }
          if (ok) return addB(team, type, x, y);
        }
    return null;
  }
  function spawnWave(n) {
    const W = MS.cfg.waves,
      k = W.base + Math.floor(n * W.grow),
      from = W.from[n % W.from.length],
      tg = aiTarget({ x: from[0] * T, y: from[1] * T });
    for (let i = 0; i < k; i++) {
      const ty = W.types[Math.floor(Math.random() * Math.min(W.types.length, 2 + n))];
      const u = spawnNear(1, ty, from[0] + (Math.random() - 0.5) * 4, from[1] + (Math.random() - 0.5) * 4);
      u.raid = true;
      if (tg) {
        u.order = { t: 'amove', x: tg.x, y: tg.y };
        pathTo(u, tg.x, tg.y);
      }
    }
    toast('Düşmən dalğası yaxınlaşır! (' + (n + 1) + ')', 'bad');
    ping(from[0] * T, from[1] * T);
    sfx('alarm');
  }
  function startCine(M) {
    const ef = MS.cfg.ebld.length
      ? { x: (EB[0] + 3) * T, y: (EB[1] + 3) * T }
      : { x: (MS.cfg.waves.from[0][0] + 6) * T, y: (MS.cfg.waves.from[0][1] + 6) * T };
    cine = { t: 0, dur: 7, from: ef, to: { x: (PB[0] + 1) * T, y: (PB[1] + 1) * T }, lines: M.brief };
    const c = $('cine');
    c.hidden = false;
    c.querySelector('.cn').textContent =
      (MS.side === 'iron' ? 'Dəmir Birlik · ' : '') + 'Missiya ' + (MS.i + 1) + ' · ' + M.tag;
    c.querySelector('h2').textContent = M.name;
    c.querySelector('.cl').textContent = '';
    requestAnimationFrame(() => c.classList.add('on'));
    center(ef.x, ef.y);
  }
  function cineTick(dt) {
    cine.t += dt;
    const k = Math.min(1, cine.t / (cine.dur - 1.5)),
      e = k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;
    center(cine.from.x + (cine.to.x - cine.from.x) * e, cine.from.y + (cine.to.y - cine.from.y) * e);
    const n = Math.max(0, Math.floor((cine.t - 0.8) * 55));
    $('cine').querySelector('.cl').textContent = cine.lines.slice(0, n);
    if (cine.t >= cine.dur + Math.max(0, cine.lines.length / 55 - 5)) endCine();
  }
  function endCine() {
    if (!cine) return;
    center(cine.to.x, cine.to.y);
    cine = null;
    const c = $('cine');
    c.classList.remove('on');
    setTimeout(() => {
      c.hidden = true;
    }, 400);
    renderObjs();
    const o = MS && MS.objs.find(q => !q.done && q.t !== 'protect');
    if (o) toast('Tapşırıq: ' + o.txt);
    const ref = MS;
    if (o && o.hint && OPT.hints)
      setTimeout(() => {
        if (!over && MS === ref) toast(o.hint);
      }, 2200);
  }
  $('cine').addEventListener('click', endCine);
  function drawWeather(t) {
    if (WX.night) {
      if (!nightC) nightC = document.createElement('canvas');
      if (nightC.width !== cv.width || nightC.height !== cv.height) {
        nightC.width = cv.width;
        nightC.height = cv.height;
      }
      const n = nightC.getContext('2d');
      n.setTransform(1, 0, 0, 1, 0, 0);
      n.globalCompositeOperation = 'source-over';
      n.fillStyle = 'rgba(4,8,26,.66)';
      n.fillRect(0, 0, nightC.width, nightC.height);
      n.globalCompositeOperation = 'destination-out';
      const k = dpr * cam.z,
        hole = (x, y, r) => {
          const sx = (x - cam.x) * k,
            sy = (y - cam.y) * k,
            R = r * k;
          if (sx < -R || sy < -R || sx > nightC.width + R || sy > nightC.height + R) return;
          const g = n.createRadialGradient(sx, sy, 0, sx, sy, R);
          g.addColorStop(0, 'rgba(0,0,0,1)');
          g.addColorStop(0.6, 'rgba(0,0,0,.7)');
          g.addColorStop(1, 'rgba(0,0,0,0)');
          n.fillStyle = g;
          n.fillRect(sx - R, sy - R, R * 2, R * 2);
        };
      for (const e of ents) {
        if (e.dead || e.type === 'mine') continue;
        if (e.team === 0) hole(e.x, e.y, e.cat === 'b' ? Math.max(e.w, e.h) * T * 1.3 : 70);
        else if (seen(e) && e.cat === 'u') hole(e.x, e.y, 22);
      }
      for (const f of fx) if (f.k === 'fl' && !(f.w > 0)) hole(f.x, f.y, f.s * 3);
      for (const p of proj) hole(p.x, p.y, 26);
      ctx.drawImage(nightC, 0, 0, VW, VH);
    }
    if (WX.tint) {
      ctx.fillStyle = WX.tint;
      ctx.fillRect(0, 0, VW, VH);
    }
    if (WX.rain) {
      ctx.fillStyle = 'rgba(20,40,70,.16)';
      ctx.fillRect(0, 0, VW, VH);
      ctx.strokeStyle = 'rgba(200,220,250,.55)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      for (let i = 0; i < 280; i++) {
        const sx = (i * 0.618034) % 1,
          sy = (i * 0.754877) % 1,
          sp = 650 + (i % 7) * 70,
          x = ((sx * VW * 1.3 + t * 140) % (VW * 1.3)) - VW * 0.15,
          y = ((sy * VH * 1.2 + t * sp) % (VH * 1.2)) - VH * 0.1;
        ctx.moveTo(x, y);
        ctx.lineTo(x - 5, y + 18);
      }
      ctx.stroke();
      if (Math.random() < 0.003) {
        ctx.fillStyle = 'rgba(220,230,255,.35)';
        ctx.fillRect(0, 0, VW, VH);
      }
    }
    if (WX.sand) {
      ctx.fillStyle = 'rgba(196,150,80,.24)';
      ctx.fillRect(0, 0, VW, VH);
      ctx.fillStyle = 'rgba(225,190,130,.35)';
      for (let i = 0; i < 120; i++) {
        const x = ((((i * 97.1) % 1) * VW * 1.5 + t * (300 + (i % 5) * 60)) % (VW * 1.5)) - VW * 0.25,
          y = ((i * 53.7) % 1) * VH + Math.sin(t * 2 + i) * 10;
        ctx.fillRect(x, y, 20 + (i % 4) * 12, 1.5);
      }
    }
  }
  function wxStart() {
    wxStop();
    if (!ac || !(WX.rain || WX.sand)) return;
    try {
      const s = ac.createBufferSource();
      s.buffer = nb;
      s.loop = true;
      const f = ac.createBiquadFilter();
      f.type = WX.rain ? 'highpass' : 'bandpass';
      f.frequency.value = WX.rain ? 1800 : 500;
      const g = ac.createGain();
      g.gain.value = WX.rain ? 0.05 : 0.07;
      s.connect(f).connect(g).connect(sfxG);
      s.start();
      wxNode = s;
    } catch (e) {}
  }
  function wxStop() {
    try {
      wxNode && wxNode.stop();
    } catch (e) {}
    wxNode = null;
  }
  function togglePause() {
    if (over || !running) return;
    paused = !paused;
    $('pauseScr').hidden = !paused;
    $('musBtn').textContent = 'Musiqi: ' + (musOn ? 'açıq' : 'bağlı');
    $('sfxBtn').textContent = 'Səs effektləri: ' + (sfxOn ? 'açıq' : 'bağlı');
  }
  function onScreenBtn(e) {
    const a = e.target.closest('button')?.dataset.a;
    if (!a) return;
    if (a === 'resume') togglePause();
    else if (a === 'again') {
      $('pauseScr').hidden = true;
      $('endScr').hidden = true;
      if (MS) startMission(MS.i, MS.side);
      else if (CUSTOM) startCustom(CUSTOM, DIFF.indexOf(D));
      else if (wasTut) tutStart();
      else start(DIFF.indexOf(D), undefined, lastMap);
    } else if (a === 'next') {
      const i = MS.i + 1,
        sd = MS.side;
      stop();
      api.onCampaign && api.onCampaign(i, sd);
    } else if (a === 'camp' || (a === 'menu' && MS)) {
      const i = MS.i,
        sd = MS.side;
      stop();
      api.onCampaign && api.onCampaign(i, sd);
    } else if (a === 'menu') {
      stop();
      api.onExit && api.onExit();
    } else if (a === 'mus') {
      musOn = !musOn;
      $('musBtn').textContent = 'Musiqi: ' + (musOn ? 'açıq' : 'bağlı');
    } else if (a === 'sfx') {
      sfxOn = !sfxOn;
      $('sfxBtn').textContent = 'Səs effektləri: ' + (sfxOn ? 'açıq' : 'bağlı');
    }
  }
  function setPanels() {
    const g = $('game');
    g.classList.toggle('noside', !!UIP.noside);
    g.classList.toggle('nomini', !!UIP.nomini);
    try {
      localStorage.setItem('neft-ui', JSON.stringify(UIP));
    } catch (e) {}
  }
  let UIP = {};
  try {
    UIP = JSON.parse(localStorage.getItem('neft-ui') || '{}') || {};
  } catch (e) {}
  $('sideTog').onclick = () => {
    UIP.noside = 1;
    setPanels();
  };
  $('sideTab').onclick = () => {
    UIP.noside = 0;
    setPanels();
  };
  $('popBox').onclick = () => {
    const h = ents.find(e => !e.dead && e.team === 0 && e.type === 'hq');
    if (h) {
      sel = [h];
      center(h.x, h.y);
      refreshUI();
    } else toast('Qərargah yoxdur');
  };
  $('miniTog').onclick = () => {
    UIP.nomini = !UIP.nomini;
    setPanels();
  };
  $('coachNext').onclick = () => {
    if (TUT) tutNext();
  };
  $('coachSkip').onclick = () => {
    if (TUT) {
      tutEnd(false);
      toast('Təlim bağlandı. Menyudan istədiyin vaxt yenidən başlaya bilərsən.');
    }
  };
  $('bHide').onclick = () => {
    const all = UIP.noside && UIP.nomini;
    UIP.noside = UIP.nomini = all ? 0 : 1;
    if (MS) MS.objOpen = false;
    setPanels();
    renderObjs();
  };
  $('pauseScr').addEventListener('click', onScreenBtn);
  $('endScr').addEventListener('click', onScreenBtn);
  function loop(now) {
    if (!running) return;
    requestAnimationFrame(loop);
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    if (cine) cineTick(dt);
    else if (!paused && !over) {
      acc += dt;
      let n = 0;
      while (acc >= STEP && n++ < 5) {
        update(STEP);
        acc -= STEP;
      }
      if (n >= 5) acc = 0;
    }
    const sp = (650 / cam.z) * dt;
    if (keys['arrowleft'] || (keys['a'] && false)) cam.x -= sp;
    if (keys['arrowright']) cam.x += sp;
    if (keys['arrowup'] || keys['w']) cam.y -= sp;
    if (keys['arrowdown'] || keys['s']) cam.y += sp;
    if (keys['d']) cam.x += sp;
    if (mouseAt && !g && document.hasFocus()) {
      const m = 14;
      if (mouseAt.x < m) cam.x -= sp;
      if (mouseAt.x > VW - m) cam.x += sp;
      if (mouseAt.y < m) cam.y -= sp;
      if (mouseAt.y > VH - m) cam.y += sp;
    }
    clampCam();
    render(now / 1000);
    if (TUT) tutTick(dt);
    uiT -= dt;
    if (uiT <= 0) {
      uiT = 0.1;
      refreshUI();
    }
    miniTT -= dt;
    if (miniTT <= 0) {
      miniTT = 0.2;
      renderMini();
    }
  }
  function resize() {
    const r = $('view').getBoundingClientRect();
    dpr = Math.min(2, devicePixelRatio || 1);
    VW = Math.max(1, r.width);
    VH = Math.max(1, r.height);
    cv.width = Math.round(VW * dpr);
    cv.height = Math.round(VH * dpr);
    clampCam();
  }
  const ro = new ResizeObserver(() => {
    if (running) resize();
  });
  ro.observe($('view'));
  function loadCustom(m) {
    res.fill(0);
    res0.fill(0);
    const RV = [0, 200, 300, 400, 500];
    for (let i = 0; i < N; i++) {
      ter[i] = +m.t[i] || 0;
      res[i] = res0[i] = ter[i] < 2 ? RV[+m.r[i] || 0] : 0;
    }
    PB = [Math.max(1, Math.min(MW - 8, m.pb[0])), Math.max(1, Math.min(MH - 8, m.pb[1]))];
    EB = [Math.max(1, Math.min(MW - 8, m.eb[0])), Math.max(1, Math.min(MH - 8, m.eb[1]))];
    for (const b of [PB, EB])
      for (let y = b[1] - 2; y < b[1] + 9; y++)
        for (let x = b[0] - 2; x < b[0] + 10; x++)
          if (inb(x, y)) {
            ter[I(x, y)] = 0;
            res[I(x, y)] = res0[I(x, y)] = 0;
          }
    let s = reach(PB);
    if (!s[I(EB[0], EB[1])]) carve(PB, EB);
    resTiles = [];
    for (let i = 0; i < N; i++) if (res[i]) resTiles.push(i);
  }
  function genMapData(seed) {
    PB = [48, 36];
    EB = [9, 7];
    genMap(seed || 1000 + ((Math.random() * 90000) | 0));
    return {
      t: Array.from(ter).join(''),
      r: Array.from(res)
        .map(v => (v >= 450 ? 4 : v >= 350 ? 3 : v >= 250 ? 2 : v > 0 ? 1 : 0))
        .join(''),
      pb: [48, 36],
      eb: [9, 7]
    };
  }
  function setup(M, custom, mapId) {
    SKM = !M && mapId !== 'tut';
    ents = [];
    byId.clear();
    nid = 1;
    fx = [];
    proj = [];
    specials = [];
    targeting = false;
    scorch = [];
    pings = [];
    sel = [];
    time = 0;
    over = false;
    paused = false;
    placing = null;
    amode = false;
    stats = { built: 0, lost: 0, killed: 0 };
    PB = M ? M.pb : [48, 36];
    EB = M ? M.eb : [9, 7];
    FIELDS = DEF_FIELDS;
    WX = (M && M.weather) || {};
    const seed = M ? M.seed : 1000 + ((Math.random() * 90000) | 0);
    MAPID = null;
    MAPNAV = true;
    PAL = null;
    PTS = [];
    ROADS = [];
    deco.fill(0);
    if (custom) loadCustom(custom);
    else if (!M && mapId) genNamed(mapId === 'tut' ? 'abseron' : mapId, mapId === 'tut' ? 777 : seed);
    else genMap(seed, M ? M.rock : 0.66);
    renderTerrain(seed);
    occ.fill(0);
    vis.fill(0);
    expl.fill(0);
    P = [mkPlayer(0, M ? M.credits : 2500), mkPlayer(1, M ? (M.ecredits ?? 2500) : 2500)];
    if (mapId === 'tut') {
      addB(0, 'hq', PB[0], PB[1]);
      for (let i = 0; i < 3; i++) addU(0, 'rifle', (PB[0] + 1 + i * 0.8) * T, (PB[1] + 4.2) * T);
      addU(0, 'tank', (PB[0] + 4) * T, (PB[1] + 4.6) * T);
      P[0].credits = 3000;
      const ex = EB[0] + 13,
        ey = EB[1] + 7;
      forceB(1, 'barracks', ex, ey);
      forceB(1, 'power', ex + 3, ey);
      for (let i = 0; i < 2; i++) spawnNear(1, 'rifle', ex + 1 + i, ey + 3);
      TUT_OUT = [ex, ey];
    } else if (!M) {
      addB(0, 'hq', PB[0], PB[1]);
      addB(0, 'power', PB[0] + 4, PB[1]);
      addB(0, 'refinery', PB[0], PB[1] + 4);
      for (let i = 0; i < 3; i++) addU(0, 'rifle', (PB[0] + 4 + i * 0.8) * T, (PB[1] + 3.5) * T);
      addU(0, 'tank', (PB[0] + 5) * T, (PB[1] + 5) * T);
      addB(1, 'hq', EB[0], EB[1]);
      addB(1, 'power', EB[0] + 4, EB[1]);
      addB(1, 'refinery', EB[0], EB[1] + 4);
      addB(1, 'barracks', EB[0] + 4, EB[1] + 3);
      for (let i = 0; i < 3; i++) addU(1, 'rifle', (EB[0] + 5 + i) * T, (EB[1] + 7) * T);
      addU(1, 'rocket', (EB[0] + 7) * T, (EB[1] + 6) * T);
    } else {
      for (const [t, dx, dy] of M.pbld) forceB(0, t, PB[0] + dx, PB[1] + dy);
      for (const [x, y] of M.vip || []) {
        const b = forceB(0, 'wturb', x, y);
        if (b) b.vip = true;
      }
      for (const [t, n] of M.punits)
        for (let i = 0; i < n; i++)
          spawnNear(
            0,
            t,
            PB[0] + 4 + (Math.random() - 0.5) * 5,
            PB[1] + (M.pbld.length ? 7 : 1) + (Math.random() - 0.5) * 4
          );
      for (const [t, dx, dy] of M.ebld) forceB(1, t, EB[0] + dx, EB[1] + dy);
      for (const [t, n] of M.eunits)
        for (let i = 0; i < n; i++)
          spawnNear(1, t, EB[0] + 6 + (Math.random() - 0.5) * 6, EB[1] + 7 + (Math.random() - 0.5) * 5);
    }
    aiInit();
    if (!M) {
      AI.rally = { x: (EB[0] + 7) * T, y: (EB[1] + 8) * T };
      if (MAPID && MAPNAV) AI.navT = D.first;
      if (mapId === 'tut') Object.assign(AI, { noBuild: true, noAttack: true, noTrain: true });
    }
    if (M) Object.assign(AI, M.ai || {});
    computeVis();
  }
  function theme(di) {
    $('game').dataset.fac = fac[0];
    $('facName').textContent = FAC[fac[0]].n;
    $('facSub').textContent = MS
      ? 'Missiya ' + (MS.i + 1) + ': ' + MS.cfg.name
      : 'Rəqib: ' + FAC[fac[1]].n + ' · ' + (['Asan', 'Normal', 'Çətin'][di] || '');
  }
  function begin(M, custom, mapId) {
    setPanels();
    $('toasts').innerHTML = '';
    $('game').hidden = false;
    $('endScr').hidden = true;
    $('pauseScr').hidden = true;
    audioInit();
    setup(M, custom, mapId);
    buildUI();
    resize();
    tryLandscape();
    cam.z = VW < 700 ? 0.95 : 1.2;
    const hq = ents.find(e => e.type === 'hq' && e.team === 0);
    if (hq) center(hq.x - 60, hq.y);
    else center((PB[0] + 2) * T, (PB[1] + 2) * T);
    const was = running;
    running = true;
    last = performance.now();
    acc = 0;
    if (!was) requestAnimationFrame(loop);
    refreshUI();
    renderObjs();
    wxStart();
  }
  function start(di, fi, mapId) {
    MS = null;
    CUSTOM = null;
    cine = null;
    $('cine').hidden = true;
    if (fi !== undefined) fac = fi === 1 ? ['iron', 'green'] : ['green', 'iron'];
    D = DIFF[di] || DIFF[1];
    if (!mapId || mapId === 'rand') mapId = MAPS[(Math.random() * MAPS.length) | 0].id;
    lastMap = mapId;
    wasTut = false;
    theme(di);
    begin(null, null, mapId);
    const mm = MAPS.find(q => q.id === mapId);
    $('facSub').textContent = mm.n + ' · ' + (['Asan', 'Normal', 'Çətin'][di] || '');
    toast(mm.n + ': ' + FAC[fac[1]].n + ' bazasını məhv et.');
    if (PTS.length)
      setTimeout(() => {
        if (running && !MS && time < 20)
          toast(
            'Bayraqlı nöqtələri tut: hər biri əlavə gəlir verir.' +
              (PTS.some(q => q.sea) ? ' Dəniz platformalarını yalnız gəmilər tuta bilər.' : '')
          );
      }, 7000);
    setTimeout(() => {
      if (running && !MS && time < 10) toast('Toplayıcı nefti emal zavoduna daşıyır. Kazarma tik, ordu qur.');
    }, 3200);
  }
  function startCustom(map, di, fi) {
    MS = null;
    CUSTOM = map;
    cine = null;
    $('cine').hidden = true;
    if (fi !== undefined) fac = fi === 1 ? ['iron', 'green'] : ['green', 'iron'];
    D = DIFF[di] || DIFF[1];
    theme(di);
    $('facSub').textContent = 'Xüsusi xəritə · ' + (['Asan', 'Normal', 'Çətin'][di] || '');
    begin(null, map);
    toast('Xüsusi xəritə: düşmən bazasını məhv et.');
  }
  function tryLandscape() {
    try {
      if (
        matchMedia('(pointer:coarse)').matches &&
        document.fullscreenEnabled &&
        !document.fullscreenElement
      ) {
        document.documentElement
          .requestFullscreen()
          .then(
            () =>
              screen.orientation &&
              screen.orientation.lock &&
              screen.orientation.lock('landscape').catch(() => {})
          )
          .catch(() => {});
      }
    } catch (e) {}
  }
  function startMission(i, side = 'green') {
    CUSTOM = null;
    const L = side === 'iron' ? IRON : MISSIONS,
      M = L[i];
    fac = side === 'iron' ? ['iron', 'green'] : ['green', 'iron'];
    D = DIFF[M.diff];
    MS = {
      i,
      side,
      list: L,
      cfg: M,
      objs: M.obj.map(o => ({ ...o, done: false })),
      reinf: (M.reinf || []).map(r => ({ ...r })),
      wave: 0,
      nextWave: M.waves ? M.waves.start : 1e9
    };
    theme(M.diff);
    begin(M);
    startCine(M);
  }
  function stop() {
    if (TUT) tutEnd(false);
    running = false;
    cine = null;
    wxStop();
    $('game').hidden = true;
  }
  function setOpts(o) {
    Object.assign(OPT, o);
    if (ac) {
      sfxG.gain.value = OPT.sfx;
      musG.gain.value = 0.42 * OPT.mus;
    }
    musOn = OPT.mus > 0;
    sfxOn = OPT.sfx > 0;
  }
  const api = {
    startTutorial: tutStart,
    setMeta: m => {
      META = m;
    },
    U,
    UT,
    LIST,
    DESC,
    popOf,
    drawIcon,
    drawUnitAt: (c, type, team, x, y, s, a, ta, t, mv) => {
      c.save();
      c.translate(x, y);
      c.scale(s, s);
      drawUnit(
        c,
        {
          x: 0,
          y: 0,
          a,
          ta: ta ?? a,
          team,
          type,
          moving: !!mv,
          anim: t,
          cargo: CAP * 0.6,
          r: 8,
          mining: false,
          id: 1
        },
        t
      );
      c.restore();
    },
    setFac: f => {
      fac = f === 1 ? ['iron', 'green'] : ['green', 'iron'];
    },
    onResult: null,
    MAPS: MAPS.map(m => ({ id: m.id, n: m.n, d: m.d, nav: !m.nonav })),
    mapPreview,
    setOpts,
    start,
    startMission,
    startCustom,
    genMapData,
    MISSIONS,
    IRON,
    stop,
    onExit: null,
    onCampaign: null,
    _dbg: {
      update: dt => update(dt),
      addU,
      get ents() {
        return ents;
      },
      get P() {
        return P;
      },
      get time() {
        return time;
      },
      click: (x, y) => click(x, y, false, false),
      get sel() {
        return sel;
      },
      set sel(v) {
        sel = v;
      },
      onBtn,
      center,
      get placing() {
        return placing;
      },
      kill: e => kill(e, null),
      get MS() {
        return MS;
      },
      missionTick,
      fireSuper,
      get fac() {
        return fac;
      },
      get PTS() {
        return PTS;
      },
      get AI() {
        return AI;
      },
      reveal: v => {
        REVEAL = v;
        computeVis();
      },
      sellB
    }
  };
  return api;
})();
