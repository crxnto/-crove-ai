import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'ai.crove.app',
  appName: 'CEMEL AI',
  webDir: 'dist',
  android: {
    allowMixedContent: false
  }
};

export default config;
