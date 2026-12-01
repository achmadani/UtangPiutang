import { Capacitor } from '@capacitor/core'
import { FirebaseAuthentication } from '@capacitor-firebase/authentication'
import {
  GoogleAuthProvider,
  OAuthProvider,
  deleteUser,
  onAuthStateChanged,
  reauthenticateWithPopup,
  signInWithCredential,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth'
import type {
  AppPlatform,
  AuthProviderId,
  AuthUser,
  ReauthResult,
  Unsubscribe,
} from '../types'
import { AppError, toAppError } from '../utils/errors'
import { APPLE_SIGN_IN_ENABLED } from '../config/features'
import { getFirebaseAuth } from './firebase'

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
  /** JANGAN dipakai: user Auth dipakai bersama aplikasi lain (docs/firebase-shared.md). */
  deleteCurrentUser(): Promise<void>
}

const REVOKE_TIMEOUT_MS = 15_000

function isNative(): boolean {
  return Capacitor.isNativePlatform()
}

function platform(): AppPlatform {
  const p = Capacitor.getPlatform()
  return p === 'android' || p === 'ios' ? p : 'web'
}

function mapUser(user: User | null): AuthUser | null {
  if (!user) return null
  const providerIds: AuthProviderId[] = []
  for (const info of user.providerData) {
    if (info.providerId === 'google.com' || info.providerId === 'apple.com') {
      if (!providerIds.includes(info.providerId)) providerIds.push(info.providerId)
    }
  }
  return {
    uid: user.uid,
    displayName: user.displayName,
    email: user.email,
    photoURL: user.photoURL,
    providerIds,
  }
}

function failure(error: unknown): AppError {
  return toAppError(error)
}

/** Set sesi segera setelah signInWithCredential agar guard router tidak melihat user lama (race onAuthStateChanged). */
function adopt(user: User): AuthUser {
  current = mapUser(user)
  return current!
}

// --- state sesi (lazy: tidak menyentuh Firebase saat modul diimpor) ---
let readyPromise: Promise<AuthUser | null> | null = null
let emitted = false
let current: AuthUser | null = null
const listeners = new Set<(user: AuthUser | null) => void>()

function start(): Promise<AuthUser | null> {
  readyPromise ??= new Promise<AuthUser | null>((resolve) => {
    try {
      onAuthStateChanged(
        getFirebaseAuth(),
        (user) => {
          current = mapUser(user)
          emitted = true
          resolve(current)
          for (const cb of [...listeners]) cb(current)
        },
        (error) => {
          console.error('[auth] onAuthStateChanged error', error)
          emitted = true
          resolve(null)
        },
      )
    } catch (error) {
      // Firebase belum dikonfigurasi: anggap belum login; LoginView menampilkan pesan jelas.
      console.error('[auth] gagal memulai auth', error)
      emitted = true
      resolve(null)
    }
  })
  return readyPromise
}

async function signInNative(provider: 'google.com' | 'apple.com'): Promise<AuthUser> {
  const auth = getFirebaseAuth()
  if (provider === 'google.com') {
    const result = await FirebaseAuthentication.signInWithGoogle({ skipNativeAuth: true })
    const idToken = result.credential?.idToken
    if (!idToken) throw new AppError('auth/failed', 'Gagal masuk. Token Google tidak diterima.')
    const credential = GoogleAuthProvider.credential(idToken, result.credential?.accessToken)
    const cred = await signInWithCredential(auth, credential)
    return adopt(cred.user)
  }
  const result = await FirebaseAuthentication.signInWithApple({ skipNativeAuth: true })
  const idToken = result.credential?.idToken
  if (!idToken) throw new AppError('auth/failed', 'Gagal masuk. Token Apple tidak diterima.')
  const credential = new OAuthProvider('apple.com').credential({
    idToken,
    rawNonce: result.credential?.nonce,
  })
  const cred = await signInWithCredential(auth, credential)
  return adopt(cred.user)
}

export const authService: AuthService = {
  platform,

  availableProviders() {
    return APPLE_SIGN_IN_ENABLED && platform() === 'ios' ? ['google.com', 'apple.com'] : ['google.com']
  },

  ready: () => start(),

  currentUser: () => current,

  onAuthChange(callback) {
    void start()
    listeners.add(callback)
    if (emitted) callback(current)
    return () => {
      listeners.delete(callback)
    }
  },

  async signInWithGoogle() {
    try {
      if (isNative()) return await signInNative('google.com')
      const cred = await signInWithPopup(getFirebaseAuth(), new GoogleAuthProvider())
      return adopt(cred.user)
    } catch (error) {
      throw failure(error)
    }
  },

  async signInWithApple() {
    if (platform() !== 'ios') {
      throw new AppError('auth/provider-unavailable', 'Masuk dengan Apple hanya tersedia di iOS.')
    }
    try {
      return await signInNative('apple.com')
    } catch (error) {
      throw failure(error)
    }
  },

  async signOut() {
    const errors: unknown[] = []
    try {
      await firebaseSignOut(getFirebaseAuth())
    } catch (error) {
      errors.push(error)
    }
    if (isNative()) {
      try {
        await FirebaseAuthentication.signOut()
      } catch (error) {
        console.warn('[auth] signOut native gagal', error)
      }
    }
    if (errors.length > 0) throw toAppError(errors[0])
  },

  async reauthenticate() {
    const auth = getFirebaseAuth()
    const user = auth.currentUser
    if (!user) throw new AppError('auth/not-signed-in', 'Anda belum masuk.')
    const mine = mapUser(user)!
    const providerId: AuthProviderId =
      mine.providerIds.includes('apple.com') && platform() === 'ios' ? 'apple.com' : 'google.com'
    try {
      if (isNative()) {
        const result =
          providerId === 'apple.com'
            ? await FirebaseAuthentication.signInWithApple({ skipNativeAuth: false })
            : await FirebaseAuthentication.signInWithGoogle({ skipNativeAuth: false })
        if (result.user?.uid !== user.uid) {
          await FirebaseAuthentication.signOut().catch(() => undefined)
          throw new AppError('auth/user-mismatch', 'Akun yang dipilih berbeda dengan akun saat ini.')
        }
        return {
          providerId,
          appleAuthorizationCode:
            providerId === 'apple.com' ? (result.credential?.authorizationCode ?? null) : null,
        }
      }
      const cred = await reauthenticateWithPopup(user, new GoogleAuthProvider())
      if (cred.user.uid !== user.uid) {
        throw new AppError('auth/user-mismatch', 'Akun yang dipilih berbeda dengan akun saat ini.')
      }
      return { providerId: 'google.com', appleAuthorizationCode: null }
    } catch (error) {
      throw failure(error)
    }
  },

  async revokeAppleToken(authorizationCode) {
    if (platform() !== 'ios') {
      throw new AppError('auth/provider-unavailable', 'Pencabutan token Apple hanya tersedia di iOS.')
    }
    let timer: ReturnType<typeof setTimeout> | undefined
    try {
      await Promise.race([
        FirebaseAuthentication.revokeAccessToken({ token: authorizationCode }),
        new Promise<never>((_, reject) => {
          timer = setTimeout(
            () => reject(new AppError('unknown', 'Pencabutan token Apple melewati batas waktu.')),
            REVOKE_TIMEOUT_MS,
          )
        }),
      ])
    } catch (error) {
      throw toAppError(error)
    } finally {
      if (timer) clearTimeout(timer)
    }
  },

  async deleteCurrentUser() {
    try {
      if (isNative()) {
        // Hapus di native; sesi JS cukup di-sign out (user JS sudah tidak valid di server).
        await FirebaseAuthentication.deleteUser()
      } else {
        const user = getFirebaseAuth().currentUser
        if (user) await deleteUser(user)
      }
    } catch (error) {
      throw toAppError(error)
    }
    await firebaseSignOut(getFirebaseAuth()).catch(() => undefined)
  },
}
