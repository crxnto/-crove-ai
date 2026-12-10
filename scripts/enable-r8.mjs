import { readFile, writeFile } from 'node:fs/promises';

const gradlePath = 'android/app/build.gradle';
let gradle = await readFile(gradlePath, 'utf8');
if (!gradle.includes('minifyEnabled false')) {
  throw new Error('Expected Android Gradle minifyEnabled false setting was not found; refusing to patch an unknown template.');
}
gradle = gradle.replace('minifyEnabled false', 'minifyEnabled true\n            shrinkResources true');
await writeFile(gradlePath, gradle);
await writeFile('android/app/proguard-rules.pro', `-keepattributes *Annotation*,Signature,InnerClasses,EnclosingMethod
-keep @com.getcapacitor.annotation.CapacitorPlugin class * { *; }
-keep class * extends com.getcapacitor.Plugin { *; }
`);
