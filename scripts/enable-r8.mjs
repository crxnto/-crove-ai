import { readFile, writeFile } from 'node:fs/promises';

const gradlePath = 'android/app/build.gradle';
let gradle = await readFile(gradlePath, 'utf8');
if (!gradle.includes('minifyEnabled false') || !gradle.includes('buildTypes {')) {
  throw new Error('Unexpected Android Gradle template; refusing to patch an unknown build configuration.');
}
gradle = gradle.replace(
  'buildTypes {',
  `buildTypes {
        debug {
            minifyEnabled true
            shrinkResources true
            proguardFiles getDefaultProguardFile('proguard-android-optimize.txt'), 'proguard-rules.pro'
        }`
);
gradle = gradle.replace('minifyEnabled false', 'minifyEnabled true\n            shrinkResources true');
await writeFile(gradlePath, gradle);
await writeFile('android/app/proguard-rules.pro', `-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod
-keep @com.getcapacitor.annotation.CapacitorPlugin class * { *; }
-keep class * extends com.getcapacitor.Plugin { *; }
`);
