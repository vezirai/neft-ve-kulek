# Play Console: addım-addım

Google düymələrin adını bəzən dəyişir. Burada Play Console-un ingiliscə adları yazılıb.
Cavablar oyunun **indiki** versiyası üçündür: hesab yoxdur, reklam yoxdur, pulla heç nə satılmır, "Dostla oyna" bağlıdır.

## 0. Əvvəlcədən hazır olmalıdır

1. **İmza açarı.** VS Code terminalında `npm run key`. Şifrəni özün seçib yazırsan (ən azı 10 işarə, yazanda görünmür).
   Açar `C:\Dev\neft-acar` qovluğuna düşür. Bu qovluğun surətini fləş yaddaşa və ya öz buluduna qoy, GitHub-a yox.
   İtsə, Play Console-dan yenisini istəmək olur, amma bu bir neçə gün çəkir.
2. **Əlaqə e-poçtu:** dastanstudiommc@gmail.com. Məxfilik səhifəsində və mağazada hamıya görünür. Mağazada da eyni ünvanı yaz.
3. **Məxfilik səhifəsi saytda açılmalıdır:** `https://vezirai.github.io/neft-ve-kulek/mexfilik.html`
4. **Yükləniləcək fayl:** `npm run aab` → `android/app/build/outputs/bundle/release/app-release.aab`

### Hamı nəyi görəcək

Şəxsi hesabda Google Play-də **adın, ölkən və e-poçtun** görünür. Oyunda pullu nəsə olsa (məsələn, Almaz satışı),
**tam ünvanın da** görünəcək. Buna görə pulla satış sualına indi "No" cavabı ver.

## 1. Tətbiqi yarat

**Home → Create app**

| Sahə                 | Cavab                                       |
| -------------------- | ------------------------------------------- |
| App name             | `store/az/title.txt`                        |
| Default language     | Azerbaijani                                 |
| App or game          | Game                                        |
| Free or paid         | Free (sonra pullu etmək olmur)              |
| Declarations         | İkisini də oxu və qəbul et                  |

## 2. App content (Policy and programs → App content)

| Bölmə                | Cavab                                                                          |
| -------------------- | ------------------------------------------------------------------------------ |
| Privacy policy       | `https://vezirai.github.io/neft-ve-kulek/mexfilik.html`                        |
| Ads                  | No                                                                             |
| App access           | All functionality is available without special access                           |
| Target audience      | 13–15, 16–17, 18+ (13-dən aşağı **seçmə**: uşaq tətbiqlərinin qaydaları ağırdır) |
| Appeals to children  | No                                                                             |
| News app             | No                                                                             |
| Government app       | No                                                                             |
| Financial features   | My app doesn't provide any financial features                                  |
| Health               | My app does not have any health features                                       |
| Advertising ID       | No                                                                             |

### Data safety

- **Does your app collect or share any of the required user data types?** → **No**

Səbəb: irəliləyiş yalnız telefonda saxlanır, serverə heç nə getmir. Telefonun öz Google ehtiyat surəti bizim yığdığımız
məlumat sayılmır.

### Content rating

Kateqoriya: **Game**. Suallar anketdə bir az fərqli yazıla bilər, həqiqət budur:

| Sual                                                   | Cavab                                                              |
| ------------------------------------------------------ | ------------------------------------------------------------------ |
| Zorakılıq varmı?                                       | **Bəli**: əsgər, tank və gəmilər bir-birinə atəş açır, partlayış var |
| İnsana oxşar personajlara qarşı?                       | Bəli (kiçik əsgər fiqurları, yuxarıdan görünüş)                    |
| Qan, parçalanma, işgəncə?                              | Yox                                                                |
| Qorxu, seks, çılpaqlıq, söyüş, narkotik, spirtli içki? | Yox                                                                |
| Qumar və ya qumar oyununun təqlidi?                    | Yox                                                                |
| Həqiqi pulla alış, o cümlədən təsadüfi əşya?           | Yox (sandıqlar yalnız oyunda qazanılan valyuta ilədir)             |
| Oyunçular bir-biri ilə yazışır, məlumat paylaşır?      | Yox                                                                |
| Yer (location) paylaşılır?                             | Yox                                                                |

## 3. Mağaza səhifəsi (Grow users → Store presence → Main store listing)

Əvvəl Azərbaycan dilində doldur, sonra **Manage translations → English (United States)** əlavə et.

| Sahə                        | Azərbaycan               | English                  |
| --------------------------- | ------------------------ | ------------------------ |
| App name                    | `store/az/title.txt`     | `store/en/title.txt`     |
| Short description           | `store/az/short.txt`     | `store/en/short.txt`     |
| Full description            | `store/az/full.txt`      | `store/en/full.txt`      |
| Feature graphic             | `store/az/feature.png`   | `store/en/feature.png`   |
| App icon                    | `store/icon-512.png`     | eyni                     |
| Phone screenshots           | `store/shots/` (8 şəkil) | eyni                     |
| 7-inch və 10-inch tablet    | eyni 8 şəkil             | eyni                     |

**Store settings:** App category → Game → **Strategy**. Contact details → əlaqə e-poçtu (telefon məcburi deyil).

## 4. Əvvəlcə özün üçün: Internal testing (istəyə bağlı)

**Test and release → Testing → Internal testing → Create new release**. Adətən bir neçə dəqiqəyə hazır olur; faylın qəbul
olunduğunu burada görürsən.

- Play App Signing təklif olunanda qəbul et.
- **Diqqət:** daxili testə qoşulmuş hesab bağlı testə düşmür. Bağlı testdən əvvəl həmin hesabı daxili testdən çıxar.
- **Diqqət:** telefonundakı indiki oyunun imzası başqadır. Play-dən qurmaq üçün əvvəl onu silmək lazımdır və
  **irəliləyişin silinəcək**.

## 5. Bağlı test: 12 nəfər, 14 gün

**Test and release → Testing → Closed testing → Manage track**

1. **Countries:** Azərbaycan və testçilərin yaşadığı ölkələr.
2. **Testers → Create email list:** testçilərin Google hesablarının e-poçtları. 15–18 nəfər yaz, çünki çıxan ola bilər.
3. **Feedback:** əlaqə e-poçtu.
4. **Create new release:** `app-release.aab`-ı yüklə, "Release notes"-a qısa yaz: `İlk sınaq versiyası.`
5. **Review → Start rollout.** Google yoxlayır, bəzən bir neçə gün.
6. Yoxlama bitəndə **Copy link** görünür. Linki testçilərə göndər.

Testçi nə edir: linki öz telefonunda açır → **Become a tester** → oyunu Play-dən qurur → **14 gün testdən çıxmır**. Çıxıb
qayıdanda onun 14 günü yenidən sayılır.

Rəyləri yığ: kim, nə vaxt, nə dedi. Sonda Google bunu soruşur.

## 6. Hamıya açmaq

Dashboard-da **Apply for production** açılanda Google üç şey soruşur: test necə keçdi, oyun kimlər üçündür, rəylərdən sonra nə
dəyişdi. Yoxlama adətən 7 günə qədər çəkir. Sonra **Production → Create new release**.

## Hər yeni versiya

1. `package.json` → `version` artır (1.2.0 → 1.2.1). Play eyni nömrəni ikinci dəfə qəbul etmir.
2. `npm run aab` → bağlı testdə **Create new release**.

## "Dostla oyna" açılanda

Əvvəl bunları dəyiş, sonra yeni versiyanı yüklə:

- **Data safety:** komandir adı və döyüş əmrləri serverdən keçir. Döyüşdən sonra silinir, bağlantı şifrələnir. Cavablara o vaxt
  birlikdə yenidən baxmaq lazımdır.
- **Content rating:** oyunçular bir-birinin yazdığı adı görür, yəni "users interact" cavabı dəyişir.
- **Mağaza mətni:** onlayn döyüşü əlavə et.
