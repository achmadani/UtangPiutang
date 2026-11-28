export type AuthProviderId = 'google.com' | 'apple.com'
export type AppPlatform = 'android' | 'ios' | 'web'

export interface AuthUser {
  uid: string
  displayName: string | null
  email: string | null
  photoURL: string | null
  providerIds: AuthProviderId[]
}

/** Hasil re-autentikasi sebelum hapus akun. */
export interface ReauthResult {
  providerId: AuthProviderId
  /** Hanya untuk Apple di iOS: authorizationCode untuk revoke token. null selain itu. */
  appleAuthorizationCode: string | null
}

export type DeleteAccountStep =
  | 'reauth'
  | 'deleting_data'
  | 'revoking_apple'
  | 'deleting_user'
  | 'cleanup'
  | 'done'
