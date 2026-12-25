import type { ExpoConfig } from 'expo/config';
import { withAndroidManifest, type ConfigPlugin } from 'expo/config-plugins';

// Build-time settings come from the environment (CLAUDE.md: nothing account-specific in code):
//   GOOGLE_IOS_URL_SCHEME  reversed iOS client id, needed by the Google sign-in plugin
//   SENTRY_ORG, SENTRY_PROJECT  turn on source-map upload during builds (needs SENTRY_AUTH_TOKEN
//                               as an EAS secret); without them the Sentry plugin is left out
//   EAS_PROJECT_ID          the EAS project; push tokens need it (ADR-0055). Without it the app
//                           skips push registration
//   GOOGLE_SERVICES_FILE    path to google-services.json (an EAS file variable): Android push
//                           goes through Firebase Cloud Messaging (R-expo-notifications-sdk57)
// Runtime settings are EXPO_PUBLIC_* (see .env.example); the app reads them in src/config/env.ts.

const googleIosScheme = process.env.GOOGLE_IOS_URL_SCHEME;
const sentryOrg = process.env.SENTRY_ORG;
const sentryProject = process.env.SENTRY_PROJECT;
// Public id, not a secret: fixed default so no shell variable is needed; env can still override.
const easProjectId = process.env.EAS_PROJECT_ID ?? '6d5fda6b-d20a-4256-838e-32976f4c0358';
const googleServicesFile = process.env.GOOGLE_SERVICES_FILE;

const plugins: NonNullable<ExpoConfig['plugins']> = [
  'expo-router',
  'expo-secure-store',
  'expo-image',
  // Audio (ADR-0032): background playback on (Android media foreground service, iOS `audio` mode).
  // The app never records: no microphone permission on iOS, no RECORD_AUDIO on Android.
  [
    'expo-audio',
    { enableBackgroundPlayback: true, microphonePermission: false, recordAudioAndroid: false },
  ],
  // Video episodes (ADR-0038, option A of open question #17): the sound keeps playing in the
  // background with lock-screen controls. No picture in picture.
  ['expo-video', { supportsBackgroundPlayback: true, supportsPictureInPicture: false }],
  // Portrait from the first frame on iOS; src/video/orientation.ts keeps it portrait at runtime
  // and turns a fullscreen video to landscape.
  ['expo-screen-orientation', { initialOrientation: 'PORTRAIT_UP' }],
  // Push (ADR-0055): the Android channel the app creates before it asks. iOS gets the
  // aps-environment entitlement in the plugin's default mode "development"; what a store build
  // needs is TO-VERIFY (R-expo-notifications-sdk57).
  ['expo-notifications', { defaultChannel: 'default' }],
];
if (googleIosScheme) {
  plugins.push(['@react-native-google-signin/google-signin', { iosUrlScheme: googleIosScheme }]);
}
if (sentryOrg && sentryProject) {
  plugins.push([
    '@sentry/react-native/expo',
    {
      url: process.env.SENTRY_URL ?? 'https://sentry.io/',
      organization: sentryOrg,
      project: sentryProject,
    },
  ]);
}

const config: ExpoConfig = {
  // ADR-0081: no question marks towards the stores and under the icon.
  name: 'Зөв үү Тав уу',
  slug: 'zuvuutavuu',
  scheme: 'zuvuutavuu',
  // 0.2.0: the native recording guard and the in-app browser (ADR-0093, ADR-0094). The runtime
  // version follows it, so over-the-air updates never reach a build without those native parts.
  // 0.3.0: the iPhone build with in-app QPay (ADR-0113); a new runtime, so its updates and the
  // payment-free builds' updates never mix.
  // 1.13.0: above the App Store's 1.12; raise it for every store release (ADR-0132). The iOS build
  // number and the Android version code are counted by EAS (eas.json: remote, autoIncrement).
  version: '1.13.0',
  // 'default' so a fullscreen video can turn to landscape on iOS (R-expo-video-sdk57); every
  // screen is locked to portrait at runtime (src/video/orientation.ts).
  orientation: 'default',
  // ADR-0106: the client's logo. The store copy of the icon is the same file (1024 x 1024, no alpha).
  icon: './assets/icon.png',
  userInterfaceStyle: 'dark',
  backgroundColor: '#021512', // themes.dark.bg (app.config cannot import the workspace package)
  ios: {
    bundleIdentifier: 'mn.zuvuutavuu.app',
    supportsTablet: false,
    // Required when Google sign-in is offered on iOS (App Review 4.8, see R-apple-login-services-4-8).
    usesAppleSignIn: true,
    infoPlist: {
      // UIBackgroundModes "audio" comes from the expo-audio plugin (enableBackgroundPlayback).
      // Lets the system "Sign in with Apple" button use the device language.
      CFBundleAllowMixedLocalizations: true,
    },
  },
  android: {
    package: 'mn.zuvuutavuu.app',
    // expo-screen-capture adds it for screenshot detection, which the app does not use; Google
    // Play's photo permission policy would ask us to justify it.
    blockedPermissions: ['android.permission.READ_MEDIA_IMAGES'],
    // The logo sits inside the central safe zone; the black matches the picture's own edge.
    adaptiveIcon: {
      foregroundImage: './assets/adaptive-icon.png',
      backgroundColor: '#000000',
    },
    ...(googleServicesFile ? { googleServicesFile } : {}),
  },
  ...(easProjectId ? { extra: { eas: { projectId: easProjectId } } } : {}),
  // EAS Update (the eas.json channels need it); a new store version = a new runtime, so OTA never hits an incompatible binary.
  updates: { url: `https://u.expo.dev/${easProjectId}` },
  runtimeVersion: { policy: 'appVersion' },
  plugins,
  experiments: {
    typedRoutes: true,
  },
  web: {
    bundler: 'metro',
    output: 'single',
  },
};

/**
 * ADR-0094: other apps may not record what this app plays (Android 10+). The local module
 * `modules/capture-guard` sets the stricter runtime policy too; this manifest flag also covers the
 * moment before the module loads.
 */
const withNoAudioCapture: ConfigPlugin = (expoConfig) =>
  withAndroidManifest(expoConfig, (mod) => {
    const application = mod.modResults.manifest.application?.[0];
    if (application) application.$['android:allowAudioPlaybackCapture'] = 'false';
    return mod;
  });

export default withNoAudioCapture(config);
