import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react'
import type { Task } from '../types/task'
import { taskService } from '../services/taskService'
import { isTaskRunning, calculateBaseSeconds } from '../lib/timeUtils'
import { useAuth } from './AuthContext'
import {
  enqueueSyncAction,
  getOfflineTimerState,
  saveOfflineTimerState,
} from '../lib/offlineDb'

interface TimerContextType {
  activeTask: Task | null
  activeSeconds: number
  startTimer: (task: Task) => Promise<Task>
  stopTimer: (task?: Task) => Promise<Task | null>
  syncWithTasks: (tasks: Task[]) => void
}

const TimerContext = createContext<TimerContextType | undefined>(undefined)

export const TimerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, activeOrg } = useAuth()
  const [activeTask, setActiveTask] = useState<Task | null>(null)
  const [activeSeconds, setActiveSeconds] = useState<number>(0)

  // Track the baseline seconds and client-side timestamp when task data was fetched/started
  const baseSecondsRef = useRef<number>(0)
  const receivedAtRef = useRef<number>(Date.now())
  const activeTaskRef = useRef<Task | null>(null)

  useEffect(() => {
    activeTaskRef.current = activeTask
  }, [activeTask])

  // Check if task belongs to the logged-in user (as assignee or creator)
  const isMyTask = useCallback(
    (t: Task) => {
      if (!user?.email) return false
      const userEmail = user.email.toLowerCase()
      const matchesAssignee = t.user?.email && t.user.email.toLowerCase() === userEmail
      const matchesCreator = t.createdBy?.email && t.createdBy.email.toLowerCase() === userEmail
      return Boolean(matchesAssignee || matchesCreator)
    },
    [user?.email]
  )

  // Sync state whenever tasks list updates
  const syncWithTasks = useCallback(
    (tasks: Task[]) => {
      // ONLY consider tasks assigned to the current logged-in user
      const running = tasks.find((t) => isTaskRunning(t) && isMyTask(t))
      if (running) {
        activeTaskRef.current = running
        setActiveTask((prev) => {
          if (prev?.id === running.id && prev.status === running.status) {
            const prevRunningItem = prev.history?.find((h) => !h.endAt)
            const currRunningItem = running.history?.find((h) => !h.endAt)
            if (prevRunningItem?.id === currRunningItem?.id && prevRunningItem?.startAt === currRunningItem?.startAt) {
              return prev
            }
          }
          return running
        })
        const base = calculateBaseSeconds(running)
        baseSecondsRef.current = base
        receivedAtRef.current = Date.now()
        setActiveSeconds(base)
      } else {
        // If syncing a single task and it's not the active task, don't accidentally clear
        if (tasks.length === 1 && activeTaskRef.current && tasks[0].id !== activeTaskRef.current.id) {
          return
        }
        activeTaskRef.current = null
        setActiveTask(null)
        baseSecondsRef.current = 0
        setActiveSeconds(0)
      }
    },
    [isMyTask]
  )

  // Restore offline timer state on mount (survives F5/tab close even offline)
  useEffect(() => {
    let isMounted = true
    getOfflineTimerState().then((saved) => {
      if (!isMounted || !saved || !saved.isRunning) return
      activeTaskRef.current = saved.task
      setActiveTask(saved.task)
      const base = Math.floor(saved.accumulatedMs / 1000)
      baseSecondsRef.current = base
      receivedAtRef.current = saved.startedAt
      const elapsed = Math.max(0, Math.floor((Date.now() - saved.startedAt) / 1000))
      setActiveSeconds(base + elapsed)
    })
    return () => {
      isMounted = false
    }
  }, [])

  // Auto-fetch active running task on mount or workspace change
  useEffect(() => {
    if (!activeOrg?.id) return
    let isMounted = true

    taskService
      .listMyTasks({ organizationId: activeOrg.id })
      .then((tasks) => {
        if (!isMounted) return
        const running = tasks.find((t) => isTaskRunning(t) && isMyTask(t))
        if (running) {
          syncWithTasks(tasks)
        }
      })
      .catch((err) => {
        console.warn('Could not auto-fetch running task on init', err)
      })

    return () => {
      isMounted = false
    }
  }, [activeOrg?.id, syncWithTasks])

  // Live timer interval: uses wall-clock Date.now() and visibilitychange/focus
  // This guarantees that switching tabs or minimizing the browser NEVER freezes or drifts the timer
  useEffect(() => {
    if (!activeTask) return

    const updateSeconds = () => {
      const elapsedSinceReceived = Math.max(0, Math.floor((Date.now() - receivedAtRef.current) / 1000))
      setActiveSeconds(baseSecondsRef.current + elapsedSinceReceived)
    }

    // Immediate initial sync
    updateSeconds()

    // 1-second interval
    const interval = setInterval(updateSeconds, 1000)

    // Instantly catch up when user returns from another tab or focuses window
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        updateSeconds()
      }
    }

    const handleFocus = () => {
      updateSeconds()
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)
    window.addEventListener('focus', handleFocus)

    return () => {
      clearInterval(interval)
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      window.removeEventListener('focus', handleFocus)
    }
  }, [activeTask])

  const startTimer = useCallback(
    async (task: Task): Promise<Task> => {
      const now = Date.now()
      const nowIso = new Date(now).toISOString()

      // If there was an active task running different from this one, stop it first
      if (activeTaskRef.current && activeTaskRef.current.id !== task.id) {
        const prevId = activeTaskRef.current.id
        if (!navigator.onLine) {
          await enqueueSyncAction('STOP_TIMER', { taskId: prevId, timestamp: nowIso })
        } else {
          try {
            await taskService.stopTask(prevId)
          } catch (e) {
            if (e instanceof TypeError) {
              await enqueueSyncAction('STOP_TIMER', { taskId: prevId, timestamp: nowIso })
            } else {
              console.warn('Could not stop previously running task', e)
            }
          }
        }
      }

      const base = calculateBaseSeconds(task)
      const persistLocalTimer = async (t: Task, b: number) => {
        activeTaskRef.current = t
        setActiveTask(t)
        baseSecondsRef.current = b
        receivedAtRef.current = now
        setActiveSeconds(b)
        await saveOfflineTimerState({
          id: 'active',
          task: t,
          startedAt: now,
          accumulatedMs: b * 1000,
          isRunning: true,
        })
      }

      if (!navigator.onLine) {
        await enqueueSyncAction('START_TIMER', { taskId: task.id, timestamp: nowIso })
        await persistLocalTimer(task, base)
        return task
      }

      try {
        const updated = await taskService.startTask(task.id)
        await persistLocalTimer(updated, calculateBaseSeconds(updated))
        return updated
      } catch (e) {
        if (e instanceof TypeError) {
          await enqueueSyncAction('START_TIMER', { taskId: task.id, timestamp: nowIso })
          await persistLocalTimer(task, base)
          return task
        }
        throw e
      }
    },
    []
  )

  const stopTimer = useCallback(
    async (task?: Task): Promise<Task | null> => {
      const targetId = task ? task.id : activeTaskRef.current?.id
      if (!targetId) return null

      const nowIso = new Date().toISOString()
      const clearLocalTimer = async () => {
        activeTaskRef.current = null
        setActiveTask(null)
        baseSecondsRef.current = 0
        setActiveSeconds(0)
        await saveOfflineTimerState(null)
      }

      if (!navigator.onLine) {
        await enqueueSyncAction('STOP_TIMER', { taskId: targetId, timestamp: nowIso })
        await clearLocalTimer()
        return task ?? activeTaskRef.current
      }

      try {
        const updated = await taskService.stopTask(targetId)
        await clearLocalTimer()
        return updated
      } catch (e) {
        if (e instanceof TypeError) {
          await enqueueSyncAction('STOP_TIMER', { taskId: targetId, timestamp: nowIso })
          await clearLocalTimer()
          return task ?? activeTaskRef.current
        }
        throw e
      }
    },
    []
  )

  return (
    <TimerContext.Provider
      value={{
        activeTask,
        activeSeconds,
        startTimer,
        stopTimer,
        syncWithTasks,
      }}
    >
      {children}
    </TimerContext.Provider>
  )
}

export const useTimer = (): TimerContextType => {
  const ctx = useContext(TimerContext)
  if (!ctx) {
    throw new Error('useTimer must be used within a TimerProvider')
  }
  return ctx
}
