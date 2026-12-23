/*
 * Play üçün yükləmə (upload) açarını yaradır: npm run key
 *
 * Parolu yalnız istifadəçi terminalda yazır (ekranda görünmür). Açar və parol layihədən kənarda saxlanılır:
 * C:/Dev/neft-acar (upload.jks + keystore.properties). Hər ikisinin surəti etibarlı yerdə (USB, bulud) olmalıdır.
 * Mövcud açarın üstündən heç vaxt yazmır.
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const dir = process.env.NEFT_KEY_DIR || path.resolve(root, '../neft-acar');
const jks = path.join(dir, 'upload.jks'),
  props = path.join(dir, 'keystore.properties'),
  ALIAS = 'upload';
const keytool = [
  'C:/Program Files/Android/Android Studio/jbr/bin/keytool.exe',
  '/Applications/Android Studio.app/Contents/jbr/Contents/Home/bin/keytool'
].find(p => fs.existsSync(p));

const stop = t => {
  console.error('\n' + t);
  process.exit(1);
};
if (fs.existsSync(jks) || fs.existsSync(props)) stop('Açar artıq var: ' + dir + '\nÜstündən yazılmır.');
if (!keytool) stop('Android Studio tapılmadı (keytool lazımdır).');

/** Gizli yazı: hərflərin yerinə ulduz görünür. */
function ask(q) {
  return new Promise(done => {
    const i = process.stdin;
    process.stdout.write(q);
    if (i.isTTY) i.setRawMode(true);
    i.setEncoding('utf8');
    i.resume();
    let s = '';
    const on = d => {
      for (const c of d) {
        if (c === '\r' || c === '\n') {
          i.off('data', on);
          if (i.isTTY) i.setRawMode(false);
          i.pause();
          process.stdout.write('\n');
          return done(s);
        }
        if (c === '\u0003') stop('Ləğv edildi.');
        if (c === '\b' || c === '\u007f') {
          if (s) process.stdout.write('\b \b');
          s = s.slice(0, -1);
        } else {
          s += c;
          process.stdout.write('*');
        }
      }
    };
    i.on('data', on);
  });
}

if (!process.stdin.isTTY) stop('Bu əmri terminal pəncərəsində işə sal: npm run key');
console.log('Neft və Külək: Play üçün imza açarı.');
console.log(
  'Parol ən azı 10 işarə olsun: ingilis hərfləri, rəqəm və - _ . ! işarələri. Onu heç kimə göndərmə.\n'
);
let pw = '';
for (;;) {
  pw = await ask('Parol: ');
  if (!/^[A-Za-z0-9\-_.!]{10,}$/.test(pw)) {
    console.log('Uyğun deyil: ən azı 10 işarə, yalnız ingilis hərfləri, rəqəm və - _ . !\n');
    continue;
  }
  if ((await ask('Təkrar yaz: ')) === pw) break;
  console.log('Parollar fərqlidir, yenidən.\n');
}

fs.mkdirSync(dir, { recursive: true });
execFileSync(
  keytool,
  [
    ...['-genkeypair', '-keystore', jks, '-storetype', 'PKCS12', '-alias', ALIAS],
    ...['-keyalg', 'RSA', '-keysize', '4096', '-validity', '10950'],
    // Şəxsi məlumat yazılmır: yalnız oyunun adı.
    ...['-dname', 'CN=Neft ve Kulek, C=AZ', '-storepass:env', 'NEFT_PW']
  ],
  { env: { ...process.env, NEFT_PW: pw }, stdio: 'inherit' }
);
fs.writeFileSync(props, `storeFile=upload.jks\nkeyAlias=${ALIAS}\nstorePassword=${pw}\n`, { mode: 0o600 });
console.log('\nHazırdır: ' + dir);
console.log('İndi bu qovluğun surətini USB-yə və ya öz bulud yaddaşına köçür, parolu da ayrıca yaz.');
console.log('Qovluğu GitHub-a, mesajlara və başqa adama göndərmə.');
