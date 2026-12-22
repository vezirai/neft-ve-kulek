/* Oyun məsləhətləri: yükləmə ekranında göstərilir. Hər biri oyunun həqiqi qaydasına əsaslanır. */
import { online } from './netcfg.js';

export const TIPS = [
  'Raketçilər tanklara və dronlara qarşı ən yaxşı seçimdir.',
  'Düşmən toplayıcısını partlatsan, yükünün yarısı sənin olur.',
  'Sərbəst döyüş Qərargah maşını ilə başlayır: bazanı neft yatağına və ya sahilə yaxın qur.',
  'Yaşıl xətt tikinti sərhədidir: hər yeni bina onu bir az da genişləndirir.',
  'Tərsanə lazımdırsa, Qərargah maşınını dənizə yaxın yerləşdir.',
  'Ələ keçirdiyin nöqtənin ətrafı, orada ordu qalmasa da, xəritədə açıq görünür.',
  'Qərargah dağılsa, Texnika zavodunda Səyyar qərargah hazırla.',
  'Göz düyməsi ilə panelləri gizlədib xəritəni tam ekranda gör.',
  'Barmağını xəritədə basılı saxlayıb sürüşdür: qutunun içindəki bütün bölmələr seçilir.',
  'Canı azalan ordunu "Geri çək" düyməsi ilə Qərargaha qaytar: onun yanında canları dolur.',
  'Binaya toxun: üstündə həmin binanın əmrləri çıxır — ordu, yer dəyiş, təmir, sat.',
  'Freqatlar sahildəki binaları dənizdən bombalaya bilir.',
  'Enerji çatmayanda istehsal yarıya düşür: külək stansiyalarını unutma.',
  'Mina görünməzdir: düşmənin gəldiyi yola qoy.',
  'Emal zavodu tikəndə yanında pulsuz toplayıcı gəlir.',
  'Bayraqlı nöqtələri tut: hər biri əlavə gəlir verir.',
  'Dəniz platformalarını yalnız gəmilər tuta bilər.',
  'Müdafiə qülləsi dronları vura bilmir: dronlara qarşı raketçi saxla.',
  'Artilleriya yaxın döyüşdə zəifdir: onu tanklarla qoru.',
  'Snayper piyadanı uzaqdan bir-iki atəşlə vurur, texnikaya qarşı isə zəifdir.',
  'Sərbəst döyüşdə yalnız destədəki bölmələri hazırlaya bilərsən.',
  'Hər səviyyə bölmənin canını və zərbəsini 8% artırır.',
  'Taxta sandıq hər 4 saatdan bir Təchizat bölməsində pulsuzdur.',
  'Şərəf nişanı qələbələrdən gəlir: çətin rejimdə hər qələbə 3 nişan verir.',
  'Kampaniya missiyasını ilk dəfə keçəndə 10 almaz qazanırsan.',
  'Hər yeni rütbə almaz və şərəf nişanı ilə mükafatlanır.',
  'Müdafiə rejimində dalğalar üç tərəfdən gəlir: bazanı hər tərəfdən qoru.',
  'Neft yarışında bayraqlı nöqtələrin gəliri də neft hesab olunur.',
  'Seçilmiş bölmənin ətrafındakı yaşıl dairə onun atəş məsafəsidir.',
  'Bölmələri seçib mini-xəritənin yanındakı "+ Qrup" panelinə toxun: qrupu bir toxunuşla seçirsən (klaviaturada Ctrl + 1..5).',
  'Qrup panelinə iki dəfə toxunsan kamera qrupa gedir; basıb saxlasan qrup indiki seçimlə yenilənir.',
  'Mağazada bir kolleksiyanın görünüşünü alsan, nişanı açılır: taxanda anqarda və Qərargahın yanında bayrağı görünür.',
  'Qərargahı qoru rejimində Qərargahını itirsən, ordun qalsa da uduzursan.',
  ...(online
    ? [
        '"Dostla oyna": otaq yarat, 6 rəqəmli kodu dostuna göndər və ona qarşı döyüş.',
        'Dostluq döyüşündə bağlantın qırılsa, tələsmə: rəqib səni 90 saniyəyə qədər gözləyir, oyunu yenidən açsan da qayıdırsan.'
      ]
    : [])
];
