import { useSyncStore } from '../stores/sync'
import type { WriteHandle } from '../types'
import { toAppError } from '../utils/errors'

/** track(handle): kegagalan `committed` (ditolak server) dilaporkan ke SyncBanner. Tidak menunggu. */
export function useWriteTracker(): (handle: WriteHandle) => WriteHandle {
  const sync = useSyncStore()
  return (handle) => {
    handle.committed.catch((e) => sync.reportWriteError(toAppError(e)))
    return handle
  }
}
