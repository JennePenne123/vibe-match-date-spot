import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'app.hioutz',
  appName: 'hioutz',
  webDir: 'dist',
  server: {
    url: 'https://4f7c4b2f-eda1-456f-9ad5-810c6a818ded.lovableproject.com?forceHideBadge=true',
    cleartext: true
  }
};

export default config;
