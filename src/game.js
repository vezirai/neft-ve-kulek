/* Oyun mühərrikinin giriş nöqtəsi: modullar src/game/ qovluğundadır. */
import { api } from './game/loop.js';
import { loadSprites } from './game/sprites.js';

window.Game = api;
// Sprite atlasları menyu açıq ikən yüklənir ki, ilk döyüşə qədər hazır olsun.
loadSprites();
