/**
 * "Dostla oyna" serverinin ünvanı (server/). Server dərc olunandan sonra SERVER-ə yazılır (wss://...workers.dev): veb və
 * Android eyni yerdən oxuyur. Dev-də Vite özü ötürür (/net → npm run server); VITE_NET_URL sınaq yığımı üçündür.
 * Ünvan yoxdursa, onlayn oyunun heç bir izi görünmür: nə düymə, nə brifinq addımı, nə məsləhət.
 */
const SERVER = '';
export const SRV =
  import.meta.env.VITE_NET_URL ||
  (import.meta.env.DEV ? location.origin.replace(/^http/, 'ws') + '/net' : SERVER);
export const online = !!SRV;
