import { readFileSync, writeFileSync } from 'node:fs';

const manifestPath = 'android/app/src/main/AndroidManifest.xml';
let manifest = readFileSync(manifestPath, 'utf8');
const permission = '    <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" />';
if (!manifest.includes('android.permission.SCHEDULE_EXACT_ALARM')) {
  const manifestStart = manifest.indexOf('<manifest');
  const openingEnd = manifest.indexOf('>', manifestStart);
  if (manifestStart < 0 || openingEnd < 0) throw new Error('Android manifest opening tag not found.');
  manifest = manifest.slice(0, openingEnd + 1) + '\n' + permission + manifest.slice(openingEnd + 1);
  writeFileSync(manifestPath, manifest);
}
console.log('Exact alarm permission is present for annual birthday reminders.');
