import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'fr.abecedetour.app',
  appName: 'Abécédétour',
  webDir: 'dist-appli',
  // Les marges (encoche, barre du bas) sont gérées par la feuille de style avec env(safe-area-inset-*).
  ios: { contentInset: 'never', backgroundColor: '#fff9ee' },
  plugins: {
    SplashScreen: { launchAutoHide: false, launchFadeOutDuration: 250 },
  },
};

export default config;
