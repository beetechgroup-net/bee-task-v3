import React, { useState, useRef, useEffect } from 'react'
import {
  Bot,
  MessageSquare,
  Sparkles,
  Link as LinkIcon,
  ExternalLink,
  FileText,
  Hash,
  ToggleLeft,
  Calendar,
  Clock,
  CheckCircle2,
  Flag,
  Star,
  Bookmark,
  Tag,
  Folder,
  Code2,
  GitBranch,
  Bug,
  Shield,
  Database,
  Globe,
  Mail,
  Phone,
  User,
  DollarSign,
  Layers,
  Paperclip,
  Info,
  Zap,
  ChevronDown,
  type LucideIcon,
} from 'lucide-react'
import type { TaskCustomFieldType } from '../types/task'

export interface IconOption {
  name: string
  label: string
  Icon: LucideIcon
}

export const CUSTOM_FIELD_ICONS: IconOption[] = [
  { name: 'Bot', label: 'Robô / IA', Icon: Bot },
  { name: 'MessageSquare', label: 'Conversa', Icon: MessageSquare },
  { name: 'Sparkles', label: 'IA / Destaque', Icon: Sparkles },
  { name: 'Link', label: 'Link', Icon: LinkIcon },
  { name: 'ExternalLink', label: 'Link externo', Icon: ExternalLink },
  { name: 'FileText', label: 'Texto / Doc', Icon: FileText },
  { name: 'Hash', label: 'Número', Icon: Hash },
  { name: 'ToggleLeft', label: 'Booleano', Icon: ToggleLeft },
  { name: 'Calendar', label: 'Data', Icon: Calendar },
  { name: 'Clock', label: 'Tempo', Icon: Clock },
  { name: 'CheckCircle2', label: 'Concluído', Icon: CheckCircle2 },
  { name: 'Flag', label: 'Bandeira', Icon: Flag },
  { name: 'Star', label: 'Estrela', Icon: Star },
  { name: 'Bookmark', label: 'Marcador', Icon: Bookmark },
  { name: 'Tag', label: 'Tag', Icon: Tag },
  { name: 'Folder', label: 'Pasta', Icon: Folder },
  { name: 'Code2', label: 'Código', Icon: Code2 },
  { name: 'GitBranch', label: 'Branch / Git', Icon: GitBranch },
  { name: 'Bug', label: 'Bug', Icon: Bug },
  { name: 'Shield', label: 'Segurança', Icon: Shield },
  { name: 'Database', label: 'Banco de dados', Icon: Database },
  { name: 'Globe', label: 'Web', Icon: Globe },
  { name: 'Mail', label: 'E-mail', Icon: Mail },
  { name: 'Phone', label: 'Telefone', Icon: Phone },
  { name: 'User', label: 'Usuário', Icon: User },
  { name: 'DollarSign', label: 'Valor', Icon: DollarSign },
  { name: 'Layers', label: 'Camadas', Icon: Layers },
  { name: 'Paperclip', label: 'Anexo', Icon: Paperclip },
  { name: 'Info', label: 'Informação', Icon: Info },
  { name: 'Zap', label: 'Rápido / Raio', Icon: Zap },
]

const ICON_MAP: Record<string, LucideIcon> = Object.fromEntries(
  CUSTOM_FIELD_ICONS.map((o) => [o.name, o.Icon])
)

export function getCustomFieldIconComponent(
  iconName: string | null | undefined,
  fallbackType: TaskCustomFieldType
): LucideIcon {
  if (iconName && ICON_MAP[iconName]) {
    return ICON_MAP[iconName]
  }
  switch (fallbackType) {
    case 'NUMBER':
      return Hash
    case 'BOOLEAN':
      return ToggleLeft
    case 'LINK':
      return LinkIcon
    case 'TEXT':
    default:
      return FileText
  }
}

export function getDefaultIconForType(type: TaskCustomFieldType): string {
  switch (type) {
    case 'NUMBER':
      return 'Hash'
    case 'BOOLEAN':
      return 'ToggleLeft'
    case 'LINK':
      return 'Link'
    case 'TEXT':
    default:
      return 'FileText'
  }
}

interface IconPickerProps {
  value: string
  onChange: (iconName: string) => void
  compact?: boolean
}

export const CustomFieldIconPicker: React.FC<IconPickerProps> = ({
  value,
  onChange,
  compact = false,
}) => {
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    if (open) {
      document.addEventListener('mousedown', handleClickOutside)
    }
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [open])

  const selected = CUSTOM_FIELD_ICONS.find((o) => o.name === value) ?? CUSTOM_FIELD_ICONS[0]
  const SelectedIcon = selected.Icon

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        title={`Ícone: ${selected.label}`}
        className={`w-full inline-flex items-center justify-between gap-2 rounded-xl border border-border-soft bg-surface text-foreground hover:border-brand/40 focus:outline-none focus:ring-2 focus:ring-brand/40 transition-colors cursor-pointer ${
          compact ? 'px-2.5 py-1.5 text-xs' : 'px-3 py-2.5 text-sm'
        }`}
      >
        <span className="inline-flex items-center gap-2 min-w-0">
          <SelectedIcon className="w-4 h-4 text-brand shrink-0" />
          {!compact && <span className="truncate text-xs">{selected.label}</span>}
        </span>
        <ChevronDown className="w-3.5 h-3.5 text-muted shrink-0" />
      </button>

      {open && (
        <div className="absolute right-0 sm:left-0 mt-1.5 z-50 w-64 rounded-2xl border border-border bg-surface-raised p-2.5 shadow-xl">
          <div className="grid grid-cols-6 gap-1.5">
            {CUSTOM_FIELD_ICONS.map(({ name, label, Icon }) => {
              const isSelected = name === selected.name
              return (
                <button
                  key={name}
                  type="button"
                  title={label}
                  onClick={() => {
                    onChange(name)
                    setOpen(false)
                  }}
                  className={`flex items-center justify-center p-2 rounded-xl transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-brand text-white shadow-xs'
                      : 'text-muted hover:text-foreground hover:bg-surface-sunken'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}
