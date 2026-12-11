import sharp from 'sharp';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const source = 'public/icons/cemel-mark.svg';
const densities = [
  ['mdpi', 48, 108], ['hdpi', 72, 162], ['xhdpi', 96, 216],
  ['xxhdpi', 144, 324], ['xxxhdpi', 192, 432]
];

for (const [density, size, foregroundSize] of densities) {
  const dir = join('android/app/src/main/res', `mipmap-${density}`);
  await mkdir(dir, { recursive: true });
  const png = await sharp(source).resize(size, size).png().toBuffer();
  const foreground = await sharp(source).resize(foregroundSize, foregroundSize).png().toBuffer();
  await writeFile(join(dir, 'ic_launcher.png'), png);
  await writeFile(join(dir, 'ic_launcher_round.png'), png);
  await writeFile(join(dir, 'ic_launcher_foreground.png'), foreground);
}

const adaptiveDir = 'android/app/src/main/res/mipmap-anydpi-v26';
await mkdir(adaptiveDir, { recursive: true });
const adaptive = `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/cemel_launcher_background" />
    <foreground android:drawable="@mipmap/ic_launcher_foreground" />
</adaptive-icon>
`;
await writeFile(join(adaptiveDir, 'ic_launcher.xml'), adaptive);
await writeFile(join(adaptiveDir, 'ic_launcher_round.xml'), adaptive);

const valuesDir = 'android/app/src/main/res/values';
await mkdir(valuesDir, { recursive: true });
const colorsPath = join(valuesDir, 'cemel_launcher_colors.xml');
await writeFile(colorsPath, `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <color name="cemel_launcher_background">#020805</color>
</resources>
`);

console.log('Installed CEMEL AI artwork as Android legacy and adaptive launcher icons for every density.');
