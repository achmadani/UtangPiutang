import { writeBatch, type DocumentReference } from 'firebase/firestore'
import { BATCH_LIMIT } from '../utils/limits'
import { getDb } from './firebase'

function chunked(refs: readonly DocumentReference[]) {
  const db = getDb()
  const batches = []
  for (let i = 0; i < refs.length; i += BATCH_LIMIT) {
    const batch = writeBatch(db)
    for (const ref of refs.slice(i, i + BATCH_LIMIT)) batch.delete(ref)
    batches.push(batch)
  }
  return batches
}

/**
 * Hapus `refs` per BATCH_LIMIT, berurutan dan MENUNGGU ack server tiap batch.
 * Urutan `refs` dipertahankan: taruh dokumen induk di elemen TERAKHIR (batch terakhir).
 */
export async function commitInChunks(refs: readonly DocumentReference[]): Promise<void> {
  for (const batch of chunked(refs)) await batch.commit()
}

/**
 * Sama seperti commitInChunks tetapi tidak menunggu ack antar-batch (aman offline: semua batch
 * langsung masuk antrean tulis lokal sesuai urutan). Promise selesai saat semua terkonfirmasi.
 */
export function commitInChunksQueued(refs: readonly DocumentReference[]): Promise<void> {
  const commits = chunked(refs).map((b) => b.commit())
  const done = Promise.all(commits).then(() => undefined)
  done.catch(() => undefined) // cegah unhandled rejection; pemanggil menangani lewat handle
  return done
}
