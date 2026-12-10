import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'ai.crove.app',
  appName: 'CROVE AI',
  webDir: 'dist',
  server: {
    url: 'https://croveai.pages.dev',
    cleartext: false
  },
  android: {
    allowMixedContent: false
  }
};

export default config;