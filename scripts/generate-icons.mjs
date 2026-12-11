import sharp from 'sharp';
import { mkdir } from 'node:fs/promises';

await mkdir('assets', { recursive: true });
await mkdir('public/icons', { recursive: true });
const source = 'public/icons/cemel-mark.svg';
await sharp(source).resize(1024, 1024).png().toFile('assets/icon-only.png');
await sharp({ create: { width: 2732, height: 2732, channels: 4, background: '#090d0c' } })
  .composite([{ input: await sharp(source).resize(1100, 1100).png().toBuffer(), gravity: 'centre' }])
  .png().toFile('assets/splash.png');
await sharp(source).resize(192, 192).png().toFile('public/icons/cemel-192.png');
await sharp(source).resize(512, 512).png().toFile('public/icons/cemel-512.png');
