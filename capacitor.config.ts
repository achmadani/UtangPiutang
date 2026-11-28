import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'id.biz.sinau.utangpiutang',
  appName: 'Utang Piutang',
  webDir: 'dist',
  plugins: {
    FirebaseAuthentication: {
      // Sesi utama = Firebase JS SDK (signInWithCredential). Override per panggilan
      // ke false hanya untuk re-login hapus akun (docs/architecture.md §5.6).
      skipNativeAuth: true,
      providers: ['google.com'], // 'apple.com' dinonaktifkan sementara (butuh Apple Developer Program berbayar)
    },
    LocalNotifications: {
      // android/app/src/main/res/drawable/ic_stat_notify.xml (monokrom, placeholder)
      smallIcon: 'ic_stat_notify',
      iconColor: '#0F766E',
    },
  },
  experimental: {
    ios: {
      spm: {
        // Hindari tabrakan identitas paket SwiftPM (README plugin, issue #959).
        packageOptions: {
          '@capacitor-firebase/authentication': { symlink: true },
        },
        // Hanya GoogleSignIn; Facebook SDK tidak di-link. Butuh Xcode 16.3+.
        swiftToolsVersion: '6.1',
        packageTraits: {
          '@capacitor-firebase/authentication': ['Google'],
        },
      },
    },
  },
};

export default config;
