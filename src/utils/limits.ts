/** Batas nilai. HARUS sama dengan firestore.rules. */
export const MAX_AMOUNT = 1_000_000_000_000
export const NAME_MAX = 100
export const PHONE_MAX = 30
export const NOTE_MAX = 500
/** Karakter yang diizinkan untuk nomor HP. */
export const PHONE_PATTERN = /^[0-9+() -]*$/
/** Maks notifikasi terjadwal (batas iOS 64, sisakan ruang). */
export const MAX_SCHEDULED_REMINDERS = 60
/** Batas operasi per writeBatch (batas Firestore 500, sisakan ruang). */
export const BATCH_LIMIT = 450
