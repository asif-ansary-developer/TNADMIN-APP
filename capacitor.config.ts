import { CapacitorConfig } from '@capacitor/cli';
import { KeyboardResize, KeyboardStyle } from '@capacitor/keyboard';

const config: CapacitorConfig = {
  appId: 'com.rimes.tnsmartadmin',
  appName: 'TN-ADMIN',
  webDir: 'www',
  server: {
    androidScheme: 'http',
  },
  plugins: {
    Keyboard: {
      resize: KeyboardResize.None, // Stops iOS from resizing the webview
      resizeOnFullScreen: false,
      style: KeyboardStyle.Light,
    },
    SplashScreen: {
      launchAutoHide: true,
      splashFullScreen: true,
      splashImmersive: true,
      showSpinner: true,
    },

    PushNotifications: {
      presentationOptions: ['badge', 'sound', 'alert'],
    },
    android: {
      useLegacyBridge: true,
    },
  },
};

export default config;
