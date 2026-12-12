import { openDB, type DBSchema, type IDBPDatabase } from 'idb'
import type { Task } from '../types/task'

export type SyncActionType = 'START_TIMER' | 'STOP_TIMER' | 'COMPLETE_TASK'

export interface SyncQueueItem {
  id: string
  type: SyncActionType
  payload: {
    taskId: number
    timestamp: string // ISO string of when the action happened on client
    status?: string
    statusId?: number
  }
  createdAt: number
  retries: number
  status: 'pending' | 'syncing' | 'failed'
}

export interface OfflineTimerState {
  id: 'active'
  task: Task
  startedAt: number // epoch ms
  accumulatedMs: number
  isRunning: boolean
}

interface BeeTaskOfflineDB extends DBSchema {
  cache_entities: {
    key: string
    value: {
      key: string
      data: unknown
      updatedAt: number
    }
  }
  sync_queue: {
    key: string
    value: SyncQueueItem
    indexes: { 'by-created': number }
  }
  timer_state: {
    key: 'active'
    value: OfflineTimerState
  }
}

const DB_NAME = 'beetask-offline-db'
const DB_VERSION = 1
const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000

let dbPromise: Promise<IDBPDatabase<BeeTaskOfflineDB>> | null = null

export function getOfflineDb(): Promise<IDBPDatabase<BeeTaskOfflineDB>> {
  if (!dbPromise) {
    dbPromise = openDB<BeeTaskOfflineDB>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('cache_entities')) {
          db.createObjectStore('cache_entities', { keyPath: 'key' })
        }
        if (!db.objectStoreNames.contains('sync_queue')) {
          const store = db.createObjectStore('sync_queue', { keyPath: 'id' })
          store.createIndex('by-created', 'createdAt')
        }
        if (!db.objectStoreNames.contains('timer_state')) {
          db.createObjectStore('timer_state', { keyPath: 'id' })
        }
      },
    })
  }
  return dbPromise
}

/**
 * Caches tasks updated within the last 30 days.
 */
export async function cacheRecentTasks(orgId: string, tasks: Task[]): Promise<void> {
  const cutoff = Date.now() - THIRTY_DAYS_MS
  const recent = tasks.filter((t) => {
    const withDates = t as Task & { updatedAt?: string; createdAt?: string }
    const lastHistory = t.history?.[t.history.length - 1]
    const ref = withDates.updatedAt || withDates.createdAt || lastHistory?.endAt || lastHistory?.startAt
    if (!ref) return true
    return new Date(ref).getTime() >= cutoff
  })
  const db = await getOfflineDb()
  await db.put('cache_entities', {
    key: `tasks:${orgId}`,
    data: recent,
    updatedAt: Date.now(),
  })
}

export async function getCachedTasks(orgId: string): Promise<Task[] | null> {
  const db = await getOfflineDb()
  const entry = await db.get('cache_entities', `tasks:${orgId}`)
  return (entry?.data as Task[]) ?? null
}

export async function enqueueSyncAction(
  type: SyncActionType,
  payload: SyncQueueItem['payload']
): Promise<SyncQueueItem> {
  const db = await getOfflineDb()
  const item: SyncQueueItem = {
    id: crypto.randomUUID(),
    type,
    payload,
    createdAt: Date.now(),
    retries: 0,
    status: 'pending',
  }
  await db.put('sync_queue', item)
  window.dispatchEvent(new CustomEvent('beetask:sync-queue-changed'))
  return item
}

export async function getPendingSyncActions(): Promise<SyncQueueItem[]> {
  const db = await getOfflineDb()
  const all = await db.getAllFromIndex('sync_queue', 'by-created')
  return all.filter((item) => item.status !== 'syncing' || item.retries < 5)
}

export async function removeSyncAction(id: string): Promise<void> {
  const db = await getOfflineDb()
  await db.delete('sync_queue', id)
  window.dispatchEvent(new CustomEvent('beetask:sync-queue-changed'))
}

export async function updateSyncAction(item: SyncQueueItem): Promise<void> {
  const db = await getOfflineDb()
  await db.put('sync_queue', item)
  window.dispatchEvent(new CustomEvent('beetask:sync-queue-changed'))
}

export async function saveOfflineTimerState(state: OfflineTimerState | null): Promise<void> {
  const db = await getOfflineDb()
  if (!state) {
    await db.delete('timer_state', 'active')
  } else {
    await db.put('timer_state', state)
  }
}

export async function getOfflineTimerState(): Promise<OfflineTimerState | null> {
  const db = await getOfflineDb()
  return (await db.get('timer_state', 'active')) ?? null
}
