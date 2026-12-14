import { apiFetch } from '../lib/api'
import type { TaskCustomField, TaskCustomFieldType } from '../types/task'

export interface TaskCustomFieldPayload {
  name: string
  fieldType: TaskCustomFieldType
  position?: number
  icon?: string | null
}

export const taskCustomFieldService = {
  async list(orgId: number): Promise<TaskCustomField[]> {
    return apiFetch<TaskCustomField[]>(`/organizations/${orgId}/task-custom-fields`)
  },

  async create(orgId: number, payload: TaskCustomFieldPayload): Promise<TaskCustomField> {
    return apiFetch<TaskCustomField>(`/organizations/${orgId}/task-custom-fields`, {
      method: 'POST',
      body: payload,
    })
  },

  async update(orgId: number, id: number, payload: TaskCustomFieldPayload): Promise<TaskCustomField> {
    return apiFetch<TaskCustomField>(`/organizations/${orgId}/task-custom-fields/${id}`, {
      method: 'PUT',
      body: payload,
    })
  },

  async delete(orgId: number, id: number): Promise<void> {
    return apiFetch<void>(`/organizations/${orgId}/task-custom-fields/${id}`, {
      method: 'DELETE',
    })
  },
}
