import React, { useEffect, useState } from 'react'
import { WifiOff, RefreshCw } from 'lucide-react'
import { getPendingSyncActions } from '../../lib/offlineDb'
import { drainSyncQueue } from '../../lib/syncManager'

export const OfflineSyncIndicator: React.FC = () => {
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine)
  const [pendingCount, setPendingCount] = useState<number>(0)
  const [isSyncing, setIsSyncing] = useState<boolean>(false)

  const refreshCount = async () => {
    const pending = await getPendingSyncActions()
    setPendingCount(pending.length)
  }

  useEffect(() => {
    void refreshCount()

    const onOnline = () => setIsOnline(true)
    const onOffline = () => setIsOnline(false)
    const onQueueChanged = () => void refreshCount()
    const onSyncStatus = (e: Event) => {
      const detail = (e as CustomEvent<{ syncing: boolean }>).detail
      setIsSyncing(detail.syncing)
      if (!detail.syncing) {
        void refreshCount()
      }
    }

    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    window.addEventListener('beetask:sync-queue-changed', onQueueChanged)
    window.addEventListener('beetask:sync-status', onSyncStatus)

    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
      window.removeEventListener('beetask:sync-queue-changed', onQueueChanged)
      window.removeEventListener('beetask:sync-status', onSyncStatus)
    }
  }, [])

  if (isOnline && pendingCount === 0 && !isSyncing) {
    return null
  }

  return (
    <button
      type="button"
      onClick={() => {
        if (isOnline && !isSyncing) void drainSyncQueue()
      }}
      title={
        !isOnline
          ? 'Você está offline. As ações serão enviadas automaticamente ao reconectar.'
          : 'Clique para sincronizar agora'
      }
      className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium transition-colors ${
        !isOnline
          ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30'
          : 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border border-blue-500/30'
      }`}
    >
      {!isOnline ? (
        <WifiOff className="h-3.5 w-3.5" />
      ) : (
        <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
      )}
      <span>
        {!isOnline ? 'Offline' : isSyncing ? 'Sincronizando' : 'Pendente'}
        {pendingCount > 0 ? ` — ${pendingCount} ${pendingCount === 1 ? 'ação' : 'ações'}` : ''}
      </span>
    </button>
  )
}
