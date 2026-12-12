import { useState, useRef, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  Card,
  Button,
  Chip,
  ChipLabel,
} from '@heroui/react'
import {
  Building2,
  ChevronDown,
  Plus,
  Clock,
  User,
  LogOut,
  Settings,
  PlusCircle,
  Menu as MenuIcon,
  Check,
  Square,
  Sun,
  Moon,
  Lock,
} from 'lucide-react'
import { useAuth } from '../../contexts/AuthContext'
import { useTheme } from '../../contexts/ThemeContext'
import { useTimer } from '../../contexts/TimerContext'
import { formatSecondsToTimer } from '../../lib/timeUtils'
import { OfflineSyncIndicator } from './OfflineSyncIndicator'

interface HeaderProps {
  onToggleMobileSidebar: () => void
}

export const Header = ({ onToggleMobileSidebar }: HeaderProps) => {
  const { user, activeOrg, setActiveOrg, logout } = useAuth()
  const { theme, toggleTheme } = useTheme()
  const { activeTask, activeSeconds, stopTimer } = useTimer()
  const [showOrgDropdown, setShowOrgDropdown] = useState(false)
  const [showUserDropdown, setShowUserDropdown] = useState(false)

  const orgRef = useRef<HTMLDivElement>(null)
  const userRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()

  // Fechar dropdowns ao clicar fora
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (orgRef.current && !orgRef.current.contains(e.target as Node)) {
        setShowOrgDropdown(false)
      }
      if (userRef.current && !userRef.current.contains(e.target as Node)) {
        setShowUserDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const userInitials = user?.name
    ? user.name
        .split(' ')
        .slice(0, 2)
        .map((n) => n[0])
        .join('')
        .toUpperCase()
    : 'U'

  const isMyActiveTask = Boolean(
    activeTask &&
    user?.email &&
    ((activeTask.user?.email && activeTask.user.email.toLowerCase() === user.email.toLowerCase()) ||
     (activeTask.createdBy?.email && activeTask.createdBy.email.toLowerCase() === user.email.toLowerCase()))
  )

  return (
    <header className="sticky top-0 z-40 h-18 border-b border-border-soft bg-surface/85 backdrop-blur-md px-4 sm:px-6 lg:px-8 flex items-center justify-between transition-all">
      {/* Left Area: Mobile Menu Trigger + Workspace Switcher */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onToggleMobileSidebar}
          className="lg:hidden p-2 rounded-xl text-text-muted hover:text-text-main hover:bg-surface-muted transition-colors"
          aria-label="Abrir menu"
        >
          <MenuIcon className="w-5 h-5" />
        </button>

        {/* Workspace Selector Dropdown */}
        <div ref={orgRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setShowOrgDropdown(!showOrgDropdown)
              setShowUserDropdown(false)
            }}
            className="flex items-center gap-2.5 px-3 py-1.5 rounded-xl border border-border-soft bg-surface-muted/60 hover:bg-surface-muted text-text-main transition-all group"
          >
            <div className="w-7 h-7 rounded-lg bg-brand-soft text-brand flex items-center justify-center font-bold text-xs shadow-xs">
              <Building2 className="w-4 h-4 text-brand" />
            </div>
            <div className="text-left hidden sm:block max-w-[140px] md:max-w-[180px]">
              <span className="block text-xs font-bold truncate leading-tight">
                {activeOrg?.name || 'Selecione a Org'}
              </span>
              <span className="block text-[10px] font-semibold text-text-muted uppercase tracking-wider leading-none truncate">
                {activeOrg?.roles[0] || 'Membro'}
              </span>
            </div>
            <ChevronDown
              className={`w-3.5 h-3.5 text-text-muted transition-transform duration-200 ${
                showOrgDropdown ? 'rotate-180 text-brand' : ''
              }`}
            />
          </button>

          {/* Org Dropdown Menu */}
          {showOrgDropdown && (
            <Card className="absolute left-0 mt-2 w-64 bg-surface border border-border-soft rounded-2xl p-2 shadow-panel z-50">
              <div className="px-3 py-2 border-b border-border-soft mb-1 flex items-center justify-between">
                <span className="text-[11px] font-extrabold uppercase tracking-widest text-text-muted">
                  Workspaces
                </span>
                <Chip className="bg-brand-soft text-brand text-[10px] font-bold px-1.5 py-0.2">
                  <ChipLabel>{user?.organizations?.length || 0}</ChipLabel>
                </Chip>
              </div>

              <div className="max-h-56 overflow-y-auto space-y-1 py-1">
                {user?.organizations?.map((org) => {
                  const isActive = org.id === activeOrg?.id
                  return (
                    <button
                      key={org.id}
                      type="button"
                      onClick={() => {
                        setActiveOrg(org.id)
                        setShowOrgDropdown(false)
                      }}
                      className={`w-full flex items-center justify-between p-2 rounded-xl text-left text-xs transition-colors ${
                        isActive
                          ? 'bg-brand-soft text-brand font-bold'
                          : 'text-text-muted hover:text-text-main hover:bg-surface-muted'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 truncate">
                        <div
                          className={`w-7 h-7 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 ${
                            isActive
                              ? 'bg-brand text-white'
                              : 'bg-surface-muted text-text-muted border border-border-soft'
                          }`}
                        >
                          {org.name.slice(0, 2).toUpperCase()}
                        </div>
                        <div className="truncate">
                          <p className="truncate leading-tight flex items-center gap-1">
                            <span>{org.name}</span>
                            {org.isPrivate && <Lock className="w-2.5 h-2.5 text-amber-500/80 shrink-0" />}
                          </p>
                          <p className="text-[10px] opacity-75 font-medium">
                            {org.roles.join(', ')}
                          </p>
                        </div>
                      </div>
                      {isActive && <Check className="w-4 h-4 text-brand shrink-0" />}
                    </button>
                  )
                })}
              </div>

              <div className="border-t border-border-soft pt-1.5 mt-1">
                <Link
                  to="/organizations"
                  onClick={() => setShowOrgDropdown(false)}
                  className="flex items-center gap-2 p-2 rounded-xl text-xs font-semibold text-brand hover:bg-brand-soft/50 transition-colors"
                >
                  <PlusCircle className="w-4 h-4" />
                  Gerenciar / Criar Workspace
                </Link>
              </div>
            </Card>
          )}
        </div>
      </div>

      {/* Right Area: Active Tracker Pill + Action Button + User Profile */}
      <div className="flex items-center gap-3">
        <OfflineSyncIndicator />
        {/* Active Timer Pill Banner */}
        {isMyActiveTask && activeTask ? (
          <div className="hidden md:flex items-center gap-2.5 px-3 py-1.5 rounded-xl bg-teal-500/10 border border-teal-500/30 text-xs text-teal-300">
            <div className="w-2 h-2 rounded-full bg-teal-400 animate-ping" />
            <Clock className="w-3.5 h-3.5 text-teal-400 animate-pulse" />
            <span className="font-mono font-bold text-teal-200">
              {formatSecondsToTimer(activeSeconds)}
            </span>
            <span className="text-[11px] text-muted max-w-[120px] truncate">
              {activeTask.title}
            </span>
            <button
              type="button"
              onClick={() => stopTimer(activeTask)}
              title="Pausar cronômetro"
              className="p-1 rounded-md bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 transition-colors ml-1"
            >
              <Square className="w-3 h-3 fill-rose-300" />
            </button>
          </div>
        ) : (
          <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-surface-muted border border-border-soft text-xs text-text-muted">
            <Clock className="w-3.5 h-3.5 text-text-muted" />
            <span className="text-[11px]">Nenhuma tarefa em execução</span>
          </div>
        )}

        {/* Create Task Button */}
        <Button
          onClick={() => navigate('/tasks')}
          className="bg-brand hover:bg-brand-strong text-white font-bold text-xs px-3.5 py-2 rounded-xl shadow-md shadow-brand/20 transition-all flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4" />
          <span className="hidden sm:inline">Tarefas</span>
        </Button>

        {/* Theme Toggle Button */}
        <button
          type="button"
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Mudar para modo claro' : 'Mudar para modo escuro'}
          className="p-2 rounded-xl border border-border bg-surface text-muted hover:text-foreground hover:bg-surface-raised transition-colors shadow-xs flex items-center justify-center"
          aria-label="Alternar tema claro e escuro"
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 text-amber-400 hover:rotate-45 transition-transform" />
          ) : (
            <Moon className="w-4 h-4 text-brand hover:-rotate-12 transition-transform" />
          )}
        </button>

        {/* User Profile Menu Dropdown */}
        <div ref={userRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setShowUserDropdown(!showUserDropdown)
              setShowOrgDropdown(false)
            }}
            className="flex items-center gap-2 p-0.5 rounded-full hover:ring-2 hover:ring-brand/30 transition-all focus:outline-none"
            aria-label="Menu do usuário"
          >
            <div className="w-9 h-9 rounded-full overflow-hidden border border-border bg-surface-raised flex items-center justify-center shrink-0">
              {user?.photo ? (
                <img
                  src={user.photo}
                  alt={user.name || 'Avatar'}
                  className="w-full h-full object-cover rounded-full"
                />
              ) : (
                <span className="w-full h-full bg-brand/15 text-brand font-bold text-xs flex items-center justify-center uppercase select-none">
                  {userInitials}
                </span>
              )}
            </div>
          </button>

          {/* User Dropdown Menu */}
          {showUserDropdown && (
            <Card className="absolute right-0 mt-2 w-60 bg-surface border border-border-soft rounded-2xl p-2 shadow-panel z-50">
              <div className="p-3 border-b border-border-soft mb-1">
                <p className="text-sm font-bold text-text-main truncate">
                  {user?.name || 'Usuário'}
                </p>
                <p className="text-xs text-text-muted truncate mt-0.5">
                  {user?.email}
                </p>
                <div className="mt-2 flex items-center gap-1.5">
                  <Chip className="bg-accent-soft text-accent text-[10px] font-bold px-2 py-0.5">
                    <ChipLabel>{activeOrg?.roles[0] || 'MEMBRO'}</ChipLabel>
                  </Chip>
                  <span className="text-[10px] text-text-muted">
                    {activeOrg?.name}
                  </span>
                </div>
              </div>

              <div className="space-y-0.5 py-1">
                <Link
                  to="/profile"
                  onClick={() => setShowUserDropdown(false)}
                  className="flex items-center gap-2.5 p-2 rounded-xl text-xs font-semibold text-text-muted hover:text-text-main hover:bg-surface-muted transition-colors"
                >
                  <User className="w-4 h-4 text-brand" />
                  Meu Perfil & Avatar
                </Link>

                <Link
                  to="/organization/settings"
                  onClick={() => setShowUserDropdown(false)}
                  className="flex items-center gap-2.5 p-2 rounded-xl text-xs font-semibold text-text-muted hover:text-text-main hover:bg-surface-muted transition-colors"
                >
                  <Settings className="w-4 h-4 text-brand" />
                  Configurações do Workspace
                </Link>

                <button
                  type="button"
                  onClick={toggleTheme}
                  className="w-full flex items-center justify-between p-2 rounded-xl text-xs font-semibold text-text-muted hover:text-text-main hover:bg-surface-muted transition-colors text-left"
                >
                  <div className="flex items-center gap-2.5">
                    {theme === 'dark' ? (
                      <Sun className="w-4 h-4 text-amber-400" />
                    ) : (
                      <Moon className="w-4 h-4 text-brand" />
                    )}
                    <span>Tema {theme === 'dark' ? 'Claro' : 'Escuro'}</span>
                  </div>
                  <span className="text-[10px] uppercase font-bold text-muted bg-surface-raised px-1.5 py-0.5 rounded-md border border-border">
                    {theme}
                  </span>
                </button>
              </div>

              <div className="border-t border-border-soft pt-1 mt-1">
                <button
                  type="button"
                  onClick={() => {
                    setShowUserDropdown(false)
                    logout()
                  }}
                  className="w-full flex items-center gap-2.5 p-2 rounded-xl text-xs font-bold text-danger hover:bg-danger-soft transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  Sair da Conta
                </button>
              </div>
            </Card>
          )}
        </div>
      </div>
    </header>
  )
}
