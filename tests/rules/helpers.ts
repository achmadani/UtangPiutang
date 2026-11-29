/**
 * Helper test rules Firestore di emulator TANPA @firebase/rules-unit-testing:
 * - klien = Firebase JS SDK + connectFirestoreEmulator(mockUserToken) -> rules dievaluasi.
 * - seed/clear = REST emulator dengan "Authorization: Bearer owner" (melewati rules).
 * Hanya untuk project demo-* (tidak menyentuh project nyata).
 */
import { deleteApp, initializeApp, type FirebaseApp } from 'firebase/app'
import { connectFirestoreEmulator, getFirestore, terminate, type Firestore } from 'firebase/firestore'

export const PROJECT_ID = 'demo-utangpiutang'
const hostPort = process.env.FIRESTORE_EMULATOR_HOST ?? '127.0.0.1:8180'
const [HOST, PORT] = hostPort.split(':') as [string, string]
const BASE = `http://${HOST}:${PORT}/v1/projects/${PROJECT_ID}/databases/(default)/documents`

if (!PROJECT_ID.startsWith('demo-')) throw new Error('Test rules hanya boleh memakai project demo-*')

const apps: FirebaseApp[] = []
const dbs: Firestore[] = []
let counter = 0

/** Firestore klien sebagai user `uid` (null = tidak login). */
export function clientDb(uid: string | null): Firestore {
  const app = initializeApp({ projectId: PROJECT_ID, apiKey: 'demo-key' }, `rules-${counter++}`)
  const db = getFirestore(app)
  connectFirestoreEmulator(db, HOST, Number(PORT), uid ? { mockUserToken: { sub: uid, user_id: uid } } : {})
  apps.push(app)
  dbs.push(db)
  return db
}

export async function cleanupClients(): Promise<void> {
  await Promise.all(dbs.splice(0).map((db) => terminate(db)))
  await Promise.all(apps.splice(0).map((app) => deleteApp(app)))
}

export async function clearFirestore(): Promise<void> {
  const res = await fetch(`http://${HOST}:${PORT}/emulator/v1/projects/${PROJECT_ID}/databases/(default)/documents`, {
    method: 'DELETE',
  })
  if (!res.ok) throw new Error(`clearFirestore gagal: ${res.status}`)
}

type Value = string | number | null | Date
function toRest(v: Value): Record<string, unknown> {
  if (v === null) return { nullValue: null }
  if (v instanceof Date) return { timestampValue: v.toISOString() }
  if (typeof v === 'number') return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v }
  return { stringValue: v }
}

/** Seed banyak dokumen sekaligus melewati rules (path relatif dari root documents). */
export async function seed(docs: { path: string; data: Record<string, Value> }[]): Promise<void> {
  for (let i = 0; i < docs.length; i += 400) {
    const writes = docs.slice(i, i + 400).map(({ path, data }) => ({
      update: {
        name: `projects/${PROJECT_ID}/databases/(default)/documents/${path}`,
        fields: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, toRest(v)])),
      },
    }))
    const res = await fetch(`${BASE}:commit`, {
      method: 'POST',
      headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
      body: JSON.stringify({ writes }),
    })
    if (!res.ok) throw new Error(`seed gagal: ${res.status} ${await res.text()}`)
  }
}

/** Baca satu dokumen melewati rules; null jika tidak ada. Mengembalikan field mentah REST. */
export async function readRaw(path: string): Promise<Record<string, Record<string, string>> | null> {
  const res = await fetch(`${BASE}/${path}`, { headers: { Authorization: 'Bearer owner' } })
  if (res.status === 404) return null
  if (!res.ok) throw new Error(`readRaw gagal: ${res.status}`)
  const json = (await res.json()) as { fields?: Record<string, Record<string, string>> }
  return json.fields ?? {}
}

export async function countDocs(collectionPath: string): Promise<number> {
  let total = 0
  let pageToken = ''
  do {
    const url = `${BASE}/${collectionPath}?pageSize=300${pageToken ? `&pageToken=${pageToken}` : ''}`
    const res = await fetch(url, { headers: { Authorization: 'Bearer owner' } })
    if (!res.ok) throw new Error(`countDocs gagal: ${res.status}`)
    const json = (await res.json()) as { documents?: unknown[]; nextPageToken?: string }
    total += json.documents?.length ?? 0
    pageToken = json.nextPageToken ?? ''
  } while (pageToken)
  return total
}

export async function expectDenied(p: Promise<unknown>): Promise<void> {
  try {
    await p
  } catch (e) {
    const code = (e as { code?: string }).code
    if (code === 'permission-denied') return
    throw new Error(`Diharapkan permission-denied, dapat: ${code ?? String(e)}`)
  }
  throw new Error('Diharapkan permission-denied, tetapi tulis/baca diterima')
}

export async function expectAllowed<T>(p: Promise<T>): Promise<T> {
  return p
}

export const T0 = new Date('2026-01-01T00:00:00Z')
export function contactSeed(name = 'Budi'): Record<string, Value> {
  return { name, phone: '0812', note: '', createdAt: T0, updatedAt: T0 }
}
export function txSeed(contactId: string, over: Record<string, Value> = {}): Record<string, Value> {
  return {
    contactId,
    type: 'piutang',
    amount: 100000,
    paidAmount: 0,
    date: '2026-01-10',
    dueDate: null,
    note: '',
    status: 'belum_lunas',
    createdAt: T0,
    updatedAt: T0,
    ...over,
  }
}
export function paymentSeed(amount: number, date = '2026-01-11'): Record<string, Value> {
  return { amount, date, note: '', createdAt: T0 }
}
