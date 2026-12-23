/*
 * Android APK (Capacitor): veb build → android/-ə köçürmə → Gradle → (istəyə görə) qoşulu telefona quraşdırma.
 *
 *   npm run apk              debug APK: android/app/build/outputs/apk/debug/app-debug.apk
 *   npm run apk -- --install həm də USB ilə qoşulu telefona quraşdırıb açır (adb)
 *   npm run aab              Play üçün imzalı release (AAB); açar: npm run key
 *   npm run apk -- --release --suffix=.yoxla --install   release yığımını telefonda ayrıca tətbiq kimi yoxlamaq
 *
 * Capacitor 9 Java 21 istəyir: sistemin JAVA_HOME-u 17-dirsə, Android Studio-nun öz JDK-sı (jbr) işlədilir.
 */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const has = f => process.argv.includes('--' + f);
const install = has('install'),
  bundle = has('bundle'),
  release = bundle || has('release'),
  suffix = (process.argv.find(a => a.startsWith('--suffix=')) || '').slice(9);
const { version } = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const keyDir = process.env.NEFT_KEY_DIR || path.resolve(root, '../neft-acar');
if (release && !fs.existsSync(path.join(keyDir, 'keystore.properties'))) {
  console.error('İmza açarı yoxdur (' + keyDir + '). Əvvəl: npm run key');
  process.exit(1);
}
const jbr = [
  'C:/Program Files/Android/Android Studio/jbr',
  '/Applications/Android Studio.app/Contents/jbr/Contents/Home'
].find(p => fs.existsSync(p));
const env = { ...process.env, ...(jbr ? { JAVA_HOME: jbr } : {}) };
const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || 'C:/Android/SDK';
// Məxfilik siyasətində əlaqə ünvanı yazılmayıbsa, Play üçün yığım çıxmasın.
if (
  bundle &&
  !process.env.NEFT_TEST &&
  fs.readFileSync(path.join(root, 'public/mexfilik.html'), 'utf8').includes('[ELAQE')
) {
  console.error('public/mexfilik.html: əlaqə e-poçtu yazılmayıb.');
  process.exit(1);
}
const adb = path.join(sdk, 'platform-tools', process.platform === 'win32' ? 'adb.exe' : 'adb');
const run = (cmd, cwd = root) => execSync(cmd, { cwd, env, stdio: 'inherit' });

run('npm run build');
run('npx cap sync android');
// Tam yol: Windows-da NoDefaultCurrentDirectoryInExePath olanda cmd cari qovluqdakı .bat-ı tapmır.
const andr = path.join(root, 'android');
const task = bundle ? 'bundleRelease' : release ? 'assembleRelease' : 'assembleDebug';
run(
  `"${path.join(andr, process.platform === 'win32' ? 'gradlew.bat' : 'gradlew')}" ${task}` +
    (suffix ? ` -PidSuffix=${suffix}` : ''),
  andr
);
const out = path.join(root, 'android/app/build/outputs');
const file = bundle
  ? path.join(out, 'bundle/release/app-release.aab')
  : path.join(out, release ? 'apk/release/app-release.apk' : 'apk/debug/app-debug.apk');
console.log(
  (bundle ? 'AAB' : 'APK') + ' ' + version + ':',
  path.relative(root, file),
  (fs.statSync(file).size / 1048576).toFixed(1) + ' MB'
);
if (install && !bundle) {
  run(`"${adb}" install -r "${file}"`);
  run(`"${adb}" shell monkey -p az.vezirai.neftvekulek${suffix} -c android.intent.category.LAUNCHER 1`);
}
