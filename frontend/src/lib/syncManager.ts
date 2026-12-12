import { apiFetch } from './api'
import {
  getPendingSyncActions,
  removeSyncAction,
  updateSyncAction,
  type SyncQueueItem,
} from './offlineDb'

let isSyncing = false

async function processAction(item: SyncQueueItem): Promise<void> {
  const headers: Record<string, string> = {
    'X-Client-Mutation-Id': item.id,
    'X-Client-Timestamp': item.payload.timestamp,
  }

  switch (item.type) {
    case 'START_TIMER':
      await apiFetch(`/tasks/${item.payload.taskId}/start`, {
        method: 'PUT',
        headers,
      })
      break
    case 'STOP_TIMER':
      await apiFetch(`/tasks/${item.payload.taskId}/stop`, {
        method: 'PUT',
        headers,
      })
      break
    case 'COMPLETE_TASK':
      if (item.payload.statusId) {
        await apiFetch(`/tasks/${item.payload.taskId}/status/${item.payload.statusId}`, {
          method: 'PUT',
          headers,
        })
      } else {
        await apiFetch(`/tasks/${item.payload.taskId}/status`, {
          method: 'PUT',
          headers,
          body: item.payload.status ?? 'DONE',
        })
      }
      break
  }
}

export async function drainSyncQueue(): Promise<void> {
  if (isSyncing || !navigator.onLine) return
  isSyncing = true
  window.dispatchEvent(new CustomEvent('beetask:sync-status', { detail: { syncing: true } }))

  try {
    const pending = await getPendingSyncActions()
    for (const item of pending) {
      if (!navigator.onLine) break
      try {
        await updateSyncAction({ ...item, status: 'syncing' })
        await processAction(item)
        await removeSyncAction(item.id)
      } catch (err) {
        const retries = item.retries + 1
        await updateSyncAction({
          ...item,
          retries,
          status: retries >= 5 ? 'failed' : 'pending',
        })
        // Stop draining on network error to preserve FIFO order
        if (err instanceof TypeError) {
          break
        }
      }
    }
  } finally {
    isSyncing = false
    window.dispatchEvent(new CustomEvent('beetask:sync-status', { detail: { syncing: false } }))
  }
}

export function initSyncManager(): () => void {
  const handleOnline = () => {
    void drainSyncQueue()
  }

  window.addEventListener('online', handleOnline)
  if (navigator.onLine) {
    void drainSyncQueue()
  }

  return () => {
    window.removeEventListener('online', handleOnline)
  }
}
