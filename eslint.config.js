import js from '@eslint/js';
import globals from 'globals';

export default [
  { ignores: ['dist/', 'node_modules/', 'tests/', 'android/', 'server/node_modules/', 'server/.wrangler/'] },
  js.configs.recommended,
  {
    files: ['src/**/*.js'],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...globals.browser,
        // Modullar hələ window.* vasitəsilə əlaqələnir; bölündükcə bunlar silinəcək.
        Game: 'readonly',
        Intro: 'readonly',
        Meta: 'readonly',
        __SIM__: 'readonly' // vite.config.js
      }
    },
    rules: {
      'no-unused-vars': ['warn', { args: 'none', caughtErrors: 'none' }],
      'no-empty': ['warn', { allowEmptyCatch: true }]
    }
  },
  {
    // Simulyasiya və xəritə: nəticə hər telefonda son rəqəminə qədər eyni olmalıdır (src/game/dmath.js).
    files: [
      'src/game/{ai,cmd,combat,core,dmath,entities,loop,map,modes,named-maps,net,pathfinding,points,production,units}.js'
    ],
    rules: {
      'no-restricted-properties': [
        'error',
        ...'sin cos tan asin acos atan atan2 sinh cosh tanh hypot pow exp expm1 log log2 log10 log1p cbrt'
          .split(' ')
          .map(property => ({
            object: 'Math',
            property,
            message: 'Cihazdan asılıdır: src/game/dmath.js işlət.'
          }))
      ],
      'no-restricted-syntax': [
        'error',
        { selector: "BinaryExpression[operator='**']", message: 'Cihazdan asılı ola bilər: vurma işlət.' }
      ]
    }
  },
  {
    files: ['server/**/*.{js,mjs}'],
    languageOptions: { globals: { ...globals.worker, WebSocketPair: 'readonly' } },
    rules: { 'no-empty': ['warn', { allowEmptyCatch: true }] }
  },
  {
    files: ['public/sw.js'],
    languageOptions: { globals: globals.serviceworker }
  }
];
