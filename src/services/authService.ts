import type {
  AppPlatform,
  AuthProviderId,
  AuthUser,
  ReauthResult,
  Unsubscribe,
} from '../types'
import { notImplemented } from '../utils/notImplemented'

/**
 * Auth gabungan: plugin native @capacitor-firebase/authentication (skipNativeAuth: true)
 * + Firebase JS SDK (signInWithCredential). Sumber sesi = Firebase JS Auth.
 * Lihat docs/architecture.md bagian "Alur auth".
 */
export interface AuthService {
  /** Platform aktif (Capacitor.getPlatform()). */
  platform(): AppPlatform
  /** android: ['google.com']; ios: ['google.com','apple.com']; web: ['google.com']. */
  availableProviders(): AuthProviderId[]
  /** Resolve setelah emisi pertama onAuthStateChanged (dipanggil sekali di main.ts sebelum mount/guard). */
  ready(): Promise<AuthUser | null>
  currentUser(): AuthUser | null
  /** Dipanggil segera dengan nilai saat ini, lalu setiap perubahan. */
  onAuthChange(callback: (user: AuthUser | null) => void): Unsubscribe
  /** Throw AppError 'auth/cancelled' jika dibatalkan user, 'offline', atau 'auth/failed'. */
  signInWithGoogle(): Promise<AuthUser>
  /** Hanya iOS (web opsional). Platform lain: AppError 'auth/provider-unavailable'. */
  signInWithApple(): Promise<AuthUser>
  /** Sign out JS SDK + native plugin. Tidak membersihkan data lokal (itu tugas accountService.logout). */
  signOut(): Promise<void>
  /**
   * Login ulang dengan provider utama user untuk hapus akun.
   * Native: plugin dengan skipNativeAuth:false (sesi native diperlukan untuk revoke Apple & deleteUser).
   * Web: reauthenticateWithPopup.
   * WAJIB cek uid hasil == uid saat ini; jika beda -> signOut native & throw 'auth/user-mismatch'.
   */
  reauthenticate(): Promise<ReauthResult>
  /** iOS saja: FirebaseAuthentication.revokeAccessToken({ token: authorizationCode }). */
  revokeAppleToken(authorizationCode: string): Promise<void>
  /** Native: FirebaseAuthentication.deleteUser(); web: deleteUser(auth.currentUser). Lalu JS signOut. */
  deleteCurrentUser(): Promise<void>
}

export const authService: AuthService = {
  platform: () => notImplemented('authService.platform'),
  availableProviders: () => notImplemented('authService.availableProviders'),
  ready: () => notImplemented('authService.ready'),
  currentUser: () => notImplemented('authService.currentUser'),
  onAuthChange: (callback) => notImplemented('authService.onAuthChange', callback),
  signInWithGoogle: () => notImplemented('authService.signInWithGoogle'),
  signInWithApple: () => notImplemented('authService.signInWithApple'),
  signOut: () => notImplemented('authService.signOut'),
  reauthenticate: () => notImplemented('authService.reauthenticate'),
  revokeAppleToken: (code) => notImplemented('authService.revokeAppleToken', code),
  deleteCurrentUser: () => notImplemented('authService.deleteCurrentUser'),
}
