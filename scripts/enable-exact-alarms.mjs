import { readFileSync, writeFileSync } from 'node:fs';

const manifestPath = 'android/app/src/main/AndroidManifest.xml';
let manifest = readFileSync(manifestPath, 'utf8');
const permission = '    <uses-permission android:name="android.permission.SCHEDULE_EXACT_ALARM" />';
if (!manifest.includes('android.permission.SCHEDULE_EXACT_ALARM')) {
  const opening = manifest.match(/<manifest\\b[^>]*>/);
  if (!opening) throw new Error('Android manifest opening tag not found.');
  manifest = manifest.replace(opening[0], opening[0] + '\\n' + permission);
  writeFileSync(manifestPath, manifest);
}
console.log('Exact alarm permission is present for annual birthday reminders.');
