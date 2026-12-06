/*
 * Android APK (Capacitor): veb build → android/-ə köçürmə → Gradle → (istəyə görə) qoşulu telefona quraşdırma.
 *
 *   npm run apk              debug APK: android/app/build/outputs/apk/debug/app-debug.apk
 *   npm run apk -- --install həm də USB ilə qoşulu telefona quraşdırıb açır (adb)
 *
 * Capacitor 9 Java 21 istəyir: sistemin JAVA_HOME-u 17-dirsə, Android Studio-nun öz JDK-sı (jbr) işlədilir.
 */
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const install = process.argv.includes('--install');
const jbr = [
  'C:/Program Files/Android/Android Studio/jbr',
  '/Applications/Android Studio.app/Contents/jbr/Contents/Home'
].find(p => fs.existsSync(p));
const env = { ...process.env, ...(jbr ? { JAVA_HOME: jbr } : {}) };
const sdk = process.env.ANDROID_HOME || process.env.ANDROID_SDK_ROOT || 'C:/Android/SDK';
const adb = path.join(sdk, 'platform-tools', process.platform === 'win32' ? 'adb.exe' : 'adb');
const run = (cmd, cwd = root) => execSync(cmd, { cwd, env, stdio: 'inherit' });

run('npm run build');
run('npx cap sync android');
// Tam yol: Windows-da NoDefaultCurrentDirectoryInExePath olanda cmd cari qovluqdakı .bat-ı tapmır.
const andr = path.join(root, 'android');
run(`"${path.join(andr, process.platform === 'win32' ? 'gradlew.bat' : 'gradlew')}" assembleDebug`, andr);
const apk = path.join(root, 'android/app/build/outputs/apk/debug/app-debug.apk');
console.log('APK:', path.relative(root, apk), (fs.statSync(apk).size / 1048576).toFixed(1) + ' MB');
if (install) {
  run(`"${adb}" install -r "${apk}"`);
  run(`"${adb}" shell monkey -p az.vezirai.neftvekulek -c android.intent.category.LAUNCHER 1`);
}
