/* Anqar brifinqi: Leytenant Aysel interfeysi addım-addım göstərir.
   Hər addım bir və ya bir neçə elementi işıqlandırır (qalan ekran qaralır), zabit hədəfin əks tərəfində dayanır.
   İlk dəfə anqara girəndə avtomatik açılır (localStorage 'neft-tour'); sonra "?" düyməsi ilə təkrar baxılır. */
import './styles/tour.css';
import imgBrief from './assets/ui/officer/brief.webp';
import imgExplain from './assets/ui/officer/explain.webp';
import imgSalute from './assets/ui/officer/salute.webp';

const POSE = { brief: imgBrief, explain: imgExplain, salute: imgSalute };
const KEY = 'neft-tour';

/* t — hədəf seçiciləri (görünən ilk uyğun element; massivdə hamısının birləşməsi), p — poza.
   Mətndə <b> vurğu üçündür. */
const STEPS = [
  {
    p: 'salute',
    h: 'Xoş gəldin, komandir!',
    x: 'Mən Leytenant Aysel, sənin qərargah zabitinəm. Bu <b>anqar</b> sənin əməliyyat mərkəzindir: döyüşə buradan çıxırsan, ordunu da burada gücləndirirsən. Gəl, sənə hər şeyi qısaca göstərim.'
  },
  {
    t: ['#hgProf', '#menuScr .player-stat.kub'],
    p: 'explain',
    h: 'Rütbə və kubok',
    x: 'Hər qələbə sənə <b>kubok</b> qazandırır, məğlubiyyət isə bir az aparır. Kubok yığdıqca rütbən qalxır: <b>Çavuş, Leytenant, Kapitan</b>... Rütbə qalxdıqca yeni bölmələr açılır, hər yeni rütbə isə mükafat gətirir. Adını dəyişmək üçün profilinə toxun.'
  },
  {
    t: ['#menuScr .player-stat.cur'],
    p: 'explain',
    h: 'Üç valyuta',
    x: '<b>Qızıl</b> gündəlik puldur: kart alırsan, bölmələri yüksəldirsən. <b>Şərəf nişanını</b> yalnız döyüşdə qazanırsan, onunla Komandir sandığı alınır. <b>Almaz</b> ən dəyərlisidir: rütbə və kampaniya mükafatlarından gəlir.'
  },
  {
    t: ['#bSk'],
    p: 'explain',
    h: 'Döyüşə başla',
    x: 'Süni intellektə qarşı <b>Sərbəst döyüş</b>. Tərəfi, çətinliyi, xəritəni və <b>rejimi</b> seçirsən: nöqtələr, tam məhv, müdafiə dalğaları, neft yarışı və ya qərargahı qoru. Qələbə qızıl, kubok və sandıq gətirir.'
  },
  {
    t: ['#bFr'],
    p: 'explain',
    h: 'Dostla oyna',
    x: 'Dostuna qarşı <b>onlayn döyüş</b>. Otaq yaradıb 6 rəqəmli <b>kodu</b> ona göndərirsən, o da kodu yazıb qoşulur. Hər iki tərəfin bütün bölmələri açıq və səviyyələri bərabərdir. Kubok və mükafat verilmir.'
  },
  {
    t: ['#bCamp'],
    p: 'brief',
    h: 'Kampaniya',
    x: 'Xəzər sahili boyunca hekayəli missiyalar. Hər missiyanın öz tapşırığı var. İlk dəfə keçəndə <b>almaz</b> və <b>şərəf nişanı</b> qazanırsan.'
  },
  {
    t: ['#bTroops'],
    p: 'brief',
    h: 'Qoşunlar',
    x: 'Burada <b>döyüş destəni</b> qurursan: Sərbəst döyüşdə yalnız destədəki bölmələri hazırlaya bilərsən. Kart yığıb bölmələri yüksəlt: hər səviyyə canı və zərbəni <b>8%</b> artırır. Seçilmiş qoşunun adına toxunsan da bura gəlirsən.'
  },
  {
    t: ['#bShop'],
    p: 'brief',
    h: 'Təchizat',
    x: 'Mağaza. Hər <b>4 saatdan</b> bir taxta sandıq pulsuzdur. Burada dəyərli sandıqlar, <b>paketlər</b> və hər gün yenilənən kart təklifləri var.'
  },
  {
    t: ['#hgChests'],
    p: 'explain',
    h: 'Təchizat anbarı',
    x: 'Qələbədən sonra boş yerə <b>sandıq</b> düşür. Sandığa toxun: açılma vaxtı başlayır (eyni anda bir sandıq açılır). Vaxt bitəndə yenidən toxunub aç. Gözləmək istəmirsənsə, qızılla dərhal açmaq olar. Yerlər doludursa, yeni sandıq düşmür.'
  },
  {
    t: ['#hgFac'],
    p: 'explain',
    h: 'Tərəfin',
    x: '<b>Yaşıl Cəbhə</b> küləyə, dronlara və lazerə güvənir. <b>Dəmir Birlik</b> isə ağır texnikaya, alova və gizli neft minalarına. Tərəfi buradan istənilən vaxt dəyişə bilərsən.'
  },
  {
    t: ['#hgFac'],
    p: 'explain',
    h: 'Nişan və bayraq',
    x: 'Bu kartın fonunda <b>bayraq</b> da ola bilər. Təchizatda bir kolleksiyanın istənilən <b>görünüşünü</b> alsan, onun <b>nişanı</b> açılır. Nişanı <b>taxanda</b> burada kolleksiyanın <b>bayrağı</b> görünür, döyüşdə isə Qərargahının yanında dalğalanır.'
  },
  {
    t: ['#bSet', '#tourHelp'],
    p: 'explain',
    h: 'Parametrlər və kömək',
    x: 'Dişli çarx: səs, musiqi, qrafika və məsləhətlər. Bu brifinqi yenidən görmək istəsən, yanındakı <b>?</b> düyməsinə toxun.'
  },
  {
    t: ['#bTut', '#hgTut2'],
    p: 'salute',
    h: 'Döyüş təlimi',
    x: 'Anqar budur. Döyüş meydanında isə nöqtə tutmağı, baza qurmağı, ordu hazırlamağı, qrup yaratmağı və hücumu <b>3 dəqiqəlik təlimdə</b> öyrədəcəyəm. İndi başlayaq?',
    last: true
  }
];

const visible = el => {
  if (!el) return false;
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
};
/** Addımın hədəf düzbucaqlısı: hər seçicinin bütün görünən elementlərinin birləşməsi. */
function targetRect(sel) {
  let r = null;
  for (const s of sel || [])
    for (const el of document.querySelectorAll(s)) {
      if (!visible(el)) continue;
      const b = el.getBoundingClientRect();
      r = r
        ? {
            l: Math.min(r.l, b.left),
            t: Math.min(r.t, b.top),
            r: Math.max(r.r, b.right),
            b: Math.max(r.b, b.bottom)
          }
        : { l: b.left, t: b.top, r: b.right, b: b.bottom };
    }
  return r;
}

export const tourSeen = () => {
  try {
    return !!localStorage.getItem(KEY);
  } catch (e) {
    return true;
  }
};

let open = null;
/**
 * Brifinqi açır. onEnd(startTutorial) — bağlananda çağırılır; startTutorial true-dursa, oyunçu
 * son addımda "Təlimə başla" seçib.
 */
export function startTour(onEnd) {
  if (open) return;
  const steps = STEPS.filter(s => !s.t || targetRect(s.t));
  const d = document.createElement('div');
  d.id = 'tour';
  d.setAttribute('role', 'dialog');
  d.setAttribute('aria-modal', 'true');
  d.setAttribute('aria-label', 'Anqar brifinqi');
  d.innerHTML = `<div class="tspot"></div><div class="tofc"><img alt="" draggable="false"></div>
<div class="tbox"><div class="thd"><span class="tnm">LEYTENANT AYSEL</span><span class="tct"></span><button class="tskip" type="button">Keç</button></div>
<h3></h3><p></p><div class="tdots">${steps.map(() => '<i></i>').join('')}</div>
<div class="tbtns"><button class="sec tback" type="button">Geri</button><button class="gbtn tnext" type="button">Növbəti</button></div></div>`;
  document.body.appendChild(d);
  const spot = d.querySelector('.tspot'),
    ofc = d.querySelector('.tofc'),
    img = ofc.querySelector('img'),
    box = d.querySelector('.tbox'),
    p = box.querySelector('p');
  // Pozalar əvvəlcədən yüklənsin: addım dəyişəndə şəkil boş qalmasın.
  for (const k in POSE) new Image().src = POSE[k];
  let i = 0,
    typing = 0;
  const done = go => {
    try {
      localStorage.setItem(KEY, '1');
    } catch (e) {}
    removeEventListener('resize', place);
    removeEventListener('keydown', key, true);
    cancelAnimationFrame(typing);
    d.classList.add('out');
    setTimeout(() => d.remove(), 250);
    open = null;
    onEnd && onEnd(go);
  };
  /** Mətni hərf-hərf yazır (teqlər bütöv qalır); toxunuşla dərhal tamamlanır. */
  function type(html) {
    cancelAnimationFrame(typing);
    const parts = html.split(/(<[^>]+>)/),
      total = parts.reduce((n, s) => n + (s.startsWith('<') ? 0 : s.length), 0),
      t0 = performance.now();
    const frame = now => {
      let n = Math.floor((now - t0) / 16),
        out = '';
      for (const s of parts) {
        if (s.startsWith('<')) out += s;
        else {
          out += s.slice(0, Math.max(0, n));
          n -= s.length;
        }
      }
      p.innerHTML = out;
      p.dataset.full = n >= 0 ? '1' : '';
      if (n < 0) typing = requestAnimationFrame(frame);
    };
    p.dataset.html = html;
    p.style.minHeight = '';
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || total < 1) p.innerHTML = html;
    else typing = requestAnimationFrame(frame);
  }
  function place() {
    const s = steps[i],
      r = s.t && targetRect(s.t),
      W = innerWidth,
      H = innerHeight,
      pad = 8;
    d.classList.toggle('nospot', !r);
    if (r) {
      spot.style.left = r.l - pad + 'px';
      spot.style.top = r.t - pad + 'px';
      spot.style.width = r.r - r.l + pad * 2 + 'px';
      spot.style.height = r.b - r.t + pad * 2 + 'px';
    } else {
      spot.style.left = W / 2 + 'px';
      spot.style.top = H / 2 + 'px';
      spot.style.width = spot.style.height = '0px';
    }
    // Zabit və mətn qutusu hədəfin əks tərəfində; hədəf yoxdursa, mərkəzdə.
    const cx = r ? (r.l + r.r) / 2 : W / 2,
      cy = r ? (r.t + r.b) / 2 : H / 2,
      side = !r ? 'mid' : cx > W * 0.55 ? 'left' : cx < W * 0.45 ? 'right' : cy < H / 2 ? 'left' : 'right';
    d.dataset.side = side;
    // Hədəf ekranın aşağısındadırsa, qutu yuxarıda olsun (və əksinə).
    d.dataset.v = r && cy > H * 0.55 ? 'top' : 'bottom';
  }
  function show(n) {
    i = Math.max(0, Math.min(steps.length - 1, n));
    const s = steps[i];
    box.querySelector('h3').textContent = s.h;
    box.querySelector('.tct').textContent = i + 1 + ' / ' + steps.length;
    box.querySelectorAll('.tdots i').forEach((x, k) => x.classList.toggle('on', k <= i));
    box.querySelector('.tback').hidden = i === 0;
    const nx = box.querySelector('.tnext');
    nx.textContent = s.last ? 'Təlimə başla' : i === 0 ? 'Başlayaq' : 'Növbəti';
    box.querySelector('.tskip').textContent = s.last ? 'Anqarda qal' : 'Keç';
    place();
    // İzah pozasında əl sağa uzanır: zabit hədəfin sağındadırsa, əli boşluğa getməsin deyə planşetli poza.
    const pose = s.p === 'explain' && d.dataset.side === 'right' ? 'brief' : s.p;
    if (img.dataset.p !== pose) {
      img.dataset.p = pose;
      ofc.classList.remove('in');
      void ofc.offsetWidth; // animasiyanı yenidən başlat
      img.src = POSE[pose];
      ofc.classList.add('in');
    }
    type(s.x);
    nx.focus({ preventScroll: true });
  }
  const next = () => {
    if (!p.dataset.full) {
      // Birinci toxunuş mətni tamamlayır, ikincisi keçir.
      cancelAnimationFrame(typing);
      p.innerHTML = p.dataset.html;
      p.dataset.full = '1';
      return;
    }
    if (steps[i].last) done(true);
    else show(i + 1);
  };
  function key(e) {
    if (e.key === 'Escape') done(false);
    else if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') next();
    else if (e.key === 'ArrowLeft') show(i - 1);
    else return;
    e.preventDefault();
    e.stopPropagation();
  }
  d.addEventListener('click', e => {
    const b = e.target.closest('button');
    if (b && b.classList.contains('tskip')) done(false);
    else if (b && b.classList.contains('tback')) show(i - 1);
    else if (b && b.classList.contains('tnext')) next();
    else if (e.target.closest('.tbox') && !p.dataset.full) next();
  });
  addEventListener('resize', place);
  addEventListener('keydown', key, true);
  open = d;
  requestAnimationFrame(() => {
    d.classList.add('on');
    show(0);
  });
}
