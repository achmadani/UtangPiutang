export interface Contact {
  id: string
  /** 1..100 karakter setelah trim. */
  name: string
  /** '' jika kosong. Maks 30 karakter, hanya 0-9 + - ( ) spasi. */
  phone: string
  /** '' jika kosong. Maks 500 karakter. */
  note: string
  createdAt: Date
  updatedAt: Date
  /** true jika dokumen punya perubahan lokal yang belum tersinkron. */
  pending: boolean
}

/** Data form kontak. Semua field wajib ada (string kosong untuk field opsional). */
export interface ContactInput {
  name: string
  phone: string
  note: string
}

export type ContactCreateInput = ContactInput
export type ContactUpdateInput = Partial<ContactInput>
export type ContactField = keyof ContactInput
