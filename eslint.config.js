import js from '@eslint/js';
import globals from 'globals';

// Qeyd: "files" şablonları qovluq yolundakı xüsusi simvollara (&, İ) görə uyğunlaşmır,
// ona görə qaydalar bütün yoxlanan fayllara tətbiq olunur (eslint src public/sw.js).
export default [
  { ignores: ['dist/', 'node_modules/', 'tests/', 'android/'] },
  js.configs.recommended,
  {
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...globals.browser,
        ...globals.serviceworker,
        // Modullar hələ window.* vasitəsilə əlaqələnir; bölündükcə bunlar silinəcək.
        Game: 'readonly',
        Intro: 'readonly',
        Meta: 'readonly'
      }
    },
    rules: {
      'no-unused-vars': ['warn', { args: 'none', caughtErrors: 'none' }],
      'no-empty': ['warn', { allowEmptyCatch: true }]
    }
  }
];
