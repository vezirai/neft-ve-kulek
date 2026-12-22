/* Giriş nöqtəsi: şriftlər, stillər və oyun modulları buradan yüklənir. */

// Şriftlər oyunun içindədir (internetsiz işləyir). Yalnız latın + latın-ext (ə, ş, ğ, ı, İ).
import '@fontsource/barlow-condensed/latin-500.css';
import '@fontsource/barlow-condensed/latin-ext-500.css';
import '@fontsource/barlow-condensed/latin-600.css';
import '@fontsource/barlow-condensed/latin-ext-600.css';
import '@fontsource/barlow-condensed/latin-700.css';
import '@fontsource/barlow-condensed/latin-ext-700.css';
import '@fontsource/barlow-condensed/latin-800.css';
import '@fontsource/barlow-condensed/latin-ext-800.css';
import '@fontsource/nunito-sans/latin-400.css';
import '@fontsource/nunito-sans/latin-ext-400.css';
import '@fontsource/nunito-sans/latin-600.css';
import '@fontsource/nunito-sans/latin-ext-600.css';
import '@fontsource/nunito-sans/latin-800.css';
import '@fontsource/nunito-sans/latin-ext-800.css';

import './styles/style.css';
import './styles/meta.css';
import './styles/theme.css';
import './styles/coach.css';
import './styles/hangar.css';
import './styles/hangar-fix.css';
import './styles/loader.css';
import './styles/victory.css';
import './styles/online.css';

// Sıra vacibdir: app.js Intro, Game və Meta-dan istifadə edir.
import './intro.js';
import './game.js';
import './meta.js';
import './app.js';
// Yükləmə ekranı HTML-də ilk kadrdan görünür; bu modul irəliləyişi izləyib onu bağlayır.
import './loader.js';
// Android tətbiqi (Capacitor): geri düyməsi. Veb versiyada təsirsizdir.
import './native.js';
