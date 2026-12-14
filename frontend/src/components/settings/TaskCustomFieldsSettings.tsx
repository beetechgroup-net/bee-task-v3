import React, { useEffect, useState } from 'react'
import {
  Plus,
  Trash2,
  Pencil,
  Check,
  X,
  Type,
  Hash,
  ToggleLeft,
  Link as LinkIcon,
  SlidersHorizontal,
  Loader2,
} from 'lucide-react'
import { taskCustomFieldService } from '../../services/taskCustomFieldService'
import type { TaskCustomField, TaskCustomFieldType } from '../../types/task'
import {
  CustomFieldIconPicker,
  getCustomFieldIconComponent,
  getDefaultIconForType,
} from '../../lib/customFieldIcons'

interface TaskCustomFieldsSettingsProps {
  orgId: number
}

const FIELD_TYPE_OPTIONS: { value: TaskCustomFieldType; label: string; icon: React.ReactNode }[] = [
  { value: 'TEXT', label: 'Texto', icon: <Type className="w-3.5 h-3.5" /> },
  { value: 'NUMBER', label: 'Número', icon: <Hash className="w-3.5 h-3.5" /> },
  { value: 'BOOLEAN', label: 'Booleano (Sim/Não)', icon: <ToggleLeft className="w-3.5 h-3.5" /> },
  { value: 'LINK', label: 'Link (URL clicável)', icon: <LinkIcon className="w-3.5 h-3.5" /> },
]

export const getFieldTypeLabel = (type: TaskCustomFieldType): string => {
  return FIELD_TYPE_OPTIONS.find((opt) => opt.value === type)?.label ?? type
}

export const getFieldTypeIcon = (type: TaskCustomFieldType): React.ReactNode => {
  return FIELD_TYPE_OPTIONS.find((opt) => opt.value === type)?.icon ?? <Type className="w-3.5 h-3.5" />
}

export const TaskCustomFieldsSettings: React.FC<TaskCustomFieldsSettingsProps> = ({ orgId }) => {
  const [fields, setFields] = useState<TaskCustomField[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [newName, setNewName] = useState('')
  const [newType, setNewType] = useState<TaskCustomFieldType>('TEXT')
  const [newIcon, setNewIcon] = useState<string>('FileText')

  const [editingId, setEditingId] = useState<number | null>(null)
  const [editName, setEditName] = useState('')
  const [editType, setEditType] = useState<TaskCustomFieldType>('TEXT')
  const [editIcon, setEditIcon] = useState<string>('FileText')

  const loadFields = async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await taskCustomFieldService.list(orgId)
      setFields(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao carregar informações adicionais.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadFields()
  }, [orgId])

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!newName.trim()) return
    setSaving(true)
    setError(null)
    try {
      const created = await taskCustomFieldService.create(orgId, {
        name: newName.trim(),
        fieldType: newType,
        icon: newIcon,
      })
      setFields((prev) => [...prev, created])
      setNewName('')
      setNewType('TEXT')
      setNewIcon('FileText')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao criar informação adicional.')
    } finally {
      setSaving(false)
    }
  }

  const startEdit = (field: TaskCustomField) => {
    setEditingId(field.id)
    setEditName(field.name)
    setEditType(field.fieldType)
    setEditIcon(field.icon || getDefaultIconForType(field.fieldType))
    setError(null)
  }

  const cancelEdit = () => {
    setEditingId(null)
    setEditName('')
    setEditType('TEXT')
    setEditIcon('FileText')
  }

  const handleSaveEdit = async (field: TaskCustomField) => {
    if (!editName.trim()) return
    setSaving(true)
    setError(null)
    try {
      const updated = await taskCustomFieldService.update(orgId, field.id, {
        name: editName.trim(),
        fieldType: editType,
        position: field.position,
        icon: editIcon,
      })
      setFields((prev) => prev.map((f) => (f.id === field.id ? updated : f)))
      cancelEdit()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao atualizar informação adicional.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async (field: TaskCustomField) => {
    if (!window.confirm(`Deseja remover a informação adicional "${field.name}"?`)) return
    setSaving(true)
    setError(null)
    try {
      await taskCustomFieldService.delete(orgId, field.id)
      setFields((prev) => prev.filter((f) => f.id !== field.id))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Erro ao remover informação adicional.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4 pb-5 border-b border-border-soft/60">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-brand/15 border border-brand/25 flex items-center justify-center text-brand">
            <SlidersHorizontal className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-foreground">Informações Adicionais das Tarefas</h2>
            <p className="text-xs text-muted">
              Defina campos personalizados que aparecerão automaticamente ao criar ou editar tarefas desta organização.
            </p>
          </div>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-xs font-medium text-rose-600 dark:text-rose-400">
          {error}
        </div>
      )}

      {/* Formulário para nova informação adicional */}
      <form
        onSubmit={handleCreate}
        className="p-4 rounded-2xl bg-surface-raised/80 border border-border-soft space-y-3"
      >
        <h3 className="text-xs font-bold uppercase tracking-wider text-muted">
          Adicionar Nova Informação
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
          <div className="sm:col-span-4">
            <label className="block text-[11px] font-semibold text-muted mb-1">
              Nome do Campo
            </label>
            <input
              type="text"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="Ex: Conversa da IA, Estimativa..."
              maxLength={120}
              required
              className="w-full rounded-xl border border-border-soft bg-surface px-3.5 py-2.5 text-sm text-foreground placeholder:text-muted/60 focus:outline-none focus:ring-2 focus:ring-brand/40"
            />
          </div>

          <div className="sm:col-span-3">
            <label className="block text-[11px] font-semibold text-muted mb-1">
              Tipo do Campo
            </label>
            <select
              value={newType}
              onChange={(e) => {
                const nextType = e.target.value as TaskCustomFieldType
                setNewType(nextType)
                setNewIcon(getDefaultIconForType(nextType))
              }}
              className="w-full rounded-xl border border-border-soft bg-surface px-3.5 py-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand/40"
            >
              {FIELD_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <label className="block text-[11px] font-semibold text-muted mb-1">
              Ícone
            </label>
            <CustomFieldIconPicker value={newIcon} onChange={setNewIcon} />
          </div>

          <div className="sm:col-span-2 flex items-end">
            <button
              type="submit"
              disabled={saving || !newName.trim()}
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-brand px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-brand-strong disabled:opacity-50 transition-colors cursor-pointer"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
              <span>Criar</span>
            </button>
          </div>
        </div>
      </form>

      {/* Listagem */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted">
            Campos Cadastrados ({fields.length})
          </h3>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-10 text-muted text-sm gap-2">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Carregando campos...</span>
          </div>
        ) : fields.length === 0 ? (
          <div className="p-8 rounded-2xl border border-dashed border-border-soft bg-surface-sunken/40 text-center text-xs text-muted">
            Nenhuma informação adicional cadastrada ainda. Crie a primeira acima para exibi-la nas tarefas.
          </div>
        ) : (
          <div className="space-y-2">
            {fields.map((field) => {
              const isEditing = editingId === field.id
              return (
                <div
                  key={field.id}
                  className="p-3.5 rounded-2xl border border-border-soft bg-surface-raised/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  {isEditing ? (
                    <div className="flex-1 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        maxLength={120}
                        className="sm:col-span-4 rounded-xl border border-border-soft bg-surface px-3 py-1.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand/40"
                      />
                      <select
                        value={editType}
                        onChange={(e) => setEditType(e.target.value as TaskCustomFieldType)}
                        className="sm:col-span-4 rounded-xl border border-border-soft bg-surface px-3 py-1.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-brand/40"
                      >
                        {FIELD_TYPE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                      <div className="sm:col-span-2">
                        <CustomFieldIconPicker value={editIcon} onChange={setEditIcon} compact />
                      </div>
                      <div className="sm:col-span-2 flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleSaveEdit(field)}
                          disabled={saving || !editName.trim()}
                          title="Salvar"
                          className="p-2 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/25 transition-colors cursor-pointer"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={cancelEdit}
                          title="Cancelar"
                          className="p-2 rounded-xl bg-surface-sunken text-muted hover:text-foreground transition-colors cursor-pointer"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-8 h-8 rounded-xl bg-brand/10 border border-brand/20 flex items-center justify-center text-brand shrink-0">
                          {React.createElement(getCustomFieldIconComponent(field.icon, field.fieldType), { className: 'w-4 h-4' })}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-foreground truncate">{field.name}</p>
                          <p className="text-[11px] text-muted">
                            Tipo: <span className="font-semibold text-foreground/80">{getFieldTypeLabel(field.fieldType)}</span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => startEdit(field)}
                          title="Editar campo"
                          className="p-2 rounded-xl border border-border-soft bg-surface hover:border-brand/40 text-muted hover:text-brand transition-colors cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(field)}
                          title="Remover campo"
                          className="p-2 rounded-xl border border-border-soft bg-surface hover:border-rose-500/40 text-muted hover:text-rose-500 transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
