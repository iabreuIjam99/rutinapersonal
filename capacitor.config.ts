import type { CapacitorConfig } from '@capacitor/cli'

const config: CapacitorConfig = {
  appId: 'com.morningforge.app',
  appName: 'MorningForge',
  webDir: 'dist',
  android: {
    backgroundColor: '#08090b',
  },
  plugins: {
    CapacitorUpdater: {
      autoUpdate: false,
      appReadyTimeout: 10000,
    },
  },
}

export default config
