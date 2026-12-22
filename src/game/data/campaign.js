/* Kampaniya missiyaları: MISSIONS (Yaşıl Cəbhə), IRON (Dəmir Birlik).
   ai: next — ilk hücum (san), inc — gəlir əmsalı, spd — istehsal sürəti, cap/capG — ordu həddi və dəqiqədə artımı. */

export const MISSIONS = [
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
        hint: 'Aşağıdakı tikinti panelində Külək stansiyası kartına bas. Hazır olanda yenidən bas və Qərargahın yanında yer seç.'
      },
      {
        t: 'build',
        type: 'refinery',
        txt: 'Emal zavodu tik',
        hint: 'Emal zavodunu neft yatağına yaxın qoy: yanında pulsuz toplayıcı gələcək.'
      },
      { t: 'build', type: 'barracks', txt: 'Kazarma tik', hint: 'Kazarma piyada hazırlayır.' },
      {
        t: 'army',
        n: 6,
        txt: '6 döyüşçü topla',
        hint: 'Aşağı paneldə Ordu bölməsini aç, Əsgər və Raketçi hazırla.'
      },
      {
        t: 'destroy',
        txt: 'Düşmən postunu dağıt',
        hint: 'Sağdakı "Hamısı" düyməsi ilə bütün ordunu seç, sonra şimal-qərbdəki düşmən binalarına toxun.'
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
    ai: { next: 300, inc: 0.6, spd: 0.8, cap: 10, capG: 1.2 },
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
    ai: { next: 200, vipFirst: true, inc: 0.8, spd: 0.95, cap: 15, capG: 2 },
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
    ai: { next: 180, inc: 0.85, spd: 1, cap: 20, capG: 2 },
    brief:
      'Hər şey Bakıda həll olunur. Dəmir Birlik Raket silosu ilə şəhəri hədəf alıb. Əvvəlcə silosu dağıt, sonra düşmənin bütün bazasını yerlə-yeksan et.',
    obj: [
      { t: 'destroyType', type: 'super', txt: 'Raket silosunu dağıt' },
      { t: 'destroy', txt: 'Dəmir Birliyin bazasını tam məhv et' }
    ],
    win: 'Bakı azaddır! Xəzər sahilində sülh bərqərar oldu.'
  }
];
export const IRON = [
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
        hint: 'Aşağı paneldə Ordu bölməsini aç və Alov tankını seç.'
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
    ai: { next: 320, inc: 0.8, spd: 0.95, cap: 16, capG: 2 },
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
    ai: { next: 180, cap: 30, capG: 3 },
    brief:
      'Yaşıl Cəbhənin son qalası Bakıdadır və Tornado generatoru şəhəri süpürməyə hazırdır. Generatoru dağıt, sonra bazanı yerlə-yeksan et.',
    obj: [
      { t: 'destroyType', type: 'super', txt: 'Tornado generatorunu dağıt' },
      { t: 'destroy', txt: 'Yaşıl Cəbhənin bazasını tam məhv et' }
    ],
    win: 'Bakı Dəmir Birliyin əlindədir. Xəzərin nefti bizimdir.'
  }
];
