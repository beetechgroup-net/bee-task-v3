import { apiFetch } from '../lib/api'
import { cacheRecentTasks, enqueueSyncAction, getCachedTasks } from '../lib/offlineDb'
import type { Task, CreateTaskPayload, ListTasksFilter, ParsedAiTask } from '../types/task'

function buildQueryParams(filter?: ListTasksFilter): string {
  if (!filter) return ''
  const params = new URLSearchParams()

  if (filter.organizationId !== undefined) {
    params.set('organizationId', String(filter.organizationId))
  }
  if (filter.text && filter.text.trim()) {
    params.set('text', filter.text.trim())
  }
  if (filter.status && filter.status.length > 0) {
    filter.status.forEach((st) => params.append('status', st))
  }
  if (filter.projectId && filter.projectId.length > 0) {
    filter.projectId.forEach((pid) => params.append('projectId', String(pid)))
  }
  if (filter.categoryId && filter.categoryId.length > 0) {
    filter.categoryId.forEach((cid) => params.append('categoryId', String(cid)))
  }
  if (filter.userId && filter.userId.length > 0) {
    filter.userId.forEach((uid) => params.append('userId', String(uid)))
  }

  const query = params.toString()
  return query ? `?${query}` : ''
}

export const taskService = {
  async listTasks(filter?: ListTasksFilter): Promise<Task[]> {
    const qs = buildQueryParams(filter)
    const orgKey = String(filter?.organizationId ?? 'default')
    try {
      const tasks = await apiFetch<Task[]>(`/tasks${qs}`)
      void cacheRecentTasks(orgKey, tasks)
      return tasks
    } catch (err) {
      if (!navigator.onLine || err instanceof TypeError) {
        const cached = await getCachedTasks(orgKey)
        if (cached) return cached
      }
      throw err
    }
  },

  async listMyTasks(filter?: ListTasksFilter): Promise<Task[]> {
    const qs = buildQueryParams(filter)
    const orgKey = `mine:${filter?.organizationId ?? 'default'}`
    try {
      const tasks = await apiFetch<Task[]>(`/tasks/mine${qs}`)
      void cacheRecentTasks(orgKey, tasks)
      return tasks
    } catch (err) {
      if (!navigator.onLine || err instanceof TypeError) {
        const cached = await getCachedTasks(orgKey)
        if (cached) return cached
      }
      throw err
    }
  },

  async getTask(id: number): Promise<Task> {
    return apiFetch<Task>(`/tasks/${id}`)
  },

  async createTask(payload: CreateTaskPayload): Promise<Task> {
    return apiFetch<Task>('/tasks', {
      method: 'POST',
      body: payload,
    })
  },

  async updateTask(id: number, payload: Partial<CreateTaskPayload>): Promise<Task> {
    return apiFetch<Task>(`/tasks/${id}`, {
      method: 'PUT',
      body: payload,
    })
  },

  async updateStatus(id: number, status: string, statusId?: number): Promise<Task> {
    const mutationId = crypto.randomUUID()
    const headers = {
      'X-Client-Mutation-Id': mutationId,
      'X-Client-Timestamp': new Date().toISOString(),
    }

    if (!navigator.onLine) {
      await enqueueSyncAction('COMPLETE_TASK', {
        taskId: id,
        status,
        statusId,
        timestamp: headers['X-Client-Timestamp'],
      })
      return { id, status } as Task
    }

    try {
      if (statusId) {
        return await apiFetch<Task>(`/tasks/${id}/status/${statusId}`, {
          method: 'PUT',
          headers,
        })
      }
      return await apiFetch<Task>(`/tasks/${id}/status`, {
        method: 'PUT',
        headers,
        body: status,
      })
    } catch (err) {
      if (err instanceof TypeError) {
        await enqueueSyncAction('COMPLETE_TASK', {
          taskId: id,
          status,
          statusId,
          timestamp: headers['X-Client-Timestamp'],
        })
        return { id, status } as Task
      }
      throw err
    }
  },

  async startTask(id: number): Promise<Task> {
    return apiFetch<Task>(`/tasks/${id}/start`, {
      method: 'PUT',
    })
  },

  async stopTask(id: number): Promise<Task> {
    return apiFetch<Task>(`/tasks/${id}/stop`, {
      method: 'PUT',
    })
  },

  async deleteTask(id: number): Promise<void> {
    return apiFetch<void>(`/tasks/${id}`, {
      method: 'DELETE',
    })
  },

  async parseTaskWithAi(organizationId: number, prompt: string): Promise<ParsedAiTask> {
    return apiFetch<ParsedAiTask>('/tasks/ai/parse', {
      method: 'POST',
      body: { organizationId, prompt },
    })
  },

  async enrichTaskDescription(payload: {
    organizationId: number
    title: string
    currentDescription?: string
    projectId?: number
    categoryId?: number
  }): Promise<{ description: string }> {
    return apiFetch<{ description: string }>('/tasks/ai/enrich', {
      method: 'POST',
      body: payload,
    })
  },
}
