import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Building2,
  Shield,
  Users,
  FolderKanban,
  ExternalLink,
  Info,
  CheckCircle2,
  SlidersHorizontal,
} from 'lucide-react'
import { useAuth } from '../contexts/AuthContext'
import { TaskCustomFieldsSettings } from '../components/settings/TaskCustomFieldsSettings'

type SettingsTab = 'general' | 'tasks'

export const OrganizationSettingsPage: React.FC = () => {
  const { activeOrg, user } = useAuth()
  const navigate = useNavigate()
  const [activeTab, setActiveTab] = useState<SettingsTab>('general')

  if (!activeOrg) {
    return (
      <div className="p-8 text-center text-muted">
        Nenhuma organização ativa selecionada.
      </div>
    )
  }

  const isOwner = activeOrg.roles?.includes('OWNER') || false

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-1.5 flex-wrap">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight bg-gradient-to-r from-brand via-brand-strong to-accent bg-clip-text text-transparent">
            Configurações do Workspace
          </h1>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-brand/15 text-brand border border-brand/25 shadow-xs">
            <span className="w-1.5 h-1.5 rounded-full bg-brand animate-pulse" />
            {activeOrg.name}
          </span>
        </div>
        <p className="text-xs text-muted">
          Informações gerais, permissões e configurações personalizadas do seu espaço de trabalho.
        </p>
      </div>

      {/* Settings Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-border-soft pb-3 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('general')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 ${
            activeTab === 'general'
              ? 'bg-brand text-white shadow-sm shadow-brand/25'
              : 'bg-surface-raised/80 text-muted hover:text-foreground border border-border-soft'
          }`}
        >
          <Building2 className="w-3.5 h-3.5" />
          <span>Geral</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('tasks')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer shrink-0 ${
            activeTab === 'tasks'
              ? 'bg-brand text-white shadow-sm shadow-brand/25'
              : 'bg-surface-raised/80 text-muted hover:text-foreground border border-border-soft'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span>Configuração de Tarefas</span>
        </button>
      </div>

      {/* Main Settings Card */}
      <div className="rounded-3xl border border-border-soft bg-surface/90 backdrop-blur-md p-8 shadow-panel space-y-6">
        {activeTab === 'tasks' ? (
          <TaskCustomFieldsSettings orgId={activeOrg.id} />
        ) : (
          <>
        <div className="flex items-start justify-between gap-4 pb-6 border-b border-border-soft/60">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-brand to-teal-700 flex items-center justify-center text-white font-bold text-xl shadow-md shadow-brand/20">
              {activeOrg.name.slice(0, 2).toUpperCase()}
            </div>
            <div>
              <h2 className="text-lg font-bold text-foreground">{activeOrg.name}</h2>
              <p className="text-xs text-muted">Identificador Único: #{activeOrg.id}</p>
            </div>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border ${
              isOwner
                ? 'bg-amber-500/10 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300 border-amber-600/20 dark:border-amber-500/30'
                : 'bg-teal-500/10 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300 border-teal-600/20 dark:border-teal-500/30'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            {isOwner ? 'Proprietário (Owner)' : 'Colaborador (Member)'}
          </span>
        </div>

        {/* Workspace Details List */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-2xl bg-surface-raised/80 border border-border-soft">
            <span className="text-[11px] font-semibold text-muted block mb-1">
              Nome da Organização
            </span>
            <span className="text-sm font-bold text-foreground">{activeOrg.name}</span>
          </div>

          <div className="p-4 rounded-2xl bg-surface-raised/80 border border-border-soft">
            <span className="text-[11px] font-semibold text-muted block mb-1">
              Seu Perfil Conectado
            </span>
            <span className="text-sm font-bold text-foreground">
              {user?.name} ({user?.email})
            </span>
          </div>

          <div className="p-4 rounded-2xl bg-surface-raised/80 border border-border-soft">
            <span className="text-[11px] font-semibold text-muted block mb-1">
              Permissões Ativas
            </span>
            <div className="flex items-center gap-1.5 flex-wrap">
              {activeOrg.roles.map((r) => (
                <span
                  key={r}
                  className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-brand/15 text-brand border border-brand/25"
                >
                  {r}
                </span>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-surface-raised/80 border border-border-soft">
            <span className="text-[11px] font-semibold text-muted block mb-1">
              Status da Conexão
            </span>
            <div className="flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-400 font-semibold">
              <CheckCircle2 className="w-4 h-4" />
              <span>Sincronizado com Quarkus API</span>
            </div>
          </div>
        </div>

        {/* Quick Links */}
        <div className="pt-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-muted mb-3">
            Ações Rápidas do Workspace
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              type="button"
              onClick={() => navigate('/members')}
              className="p-4 rounded-2xl border border-border-soft bg-surface-raised/80 hover:border-brand/40 hover:-translate-y-0.5 hover:shadow-md transition-all text-left flex items-center justify-between"
            >
              <div className="flex items-center gap-2.5">
                <Users className="w-4 h-4 text-brand" />
                <span className="text-xs font-semibold text-foreground">Gerenciar Membros</span>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-muted" />
            </button>

            <button
              type="button"
              onClick={() => navigate('/projects')}
              className="p-4 rounded-2xl border border-border-soft bg-surface-raised/80 hover:border-brand/40 hover:-translate-y-0.5 hover:shadow-md transition-all text-left flex items-center justify-between"
            >
              <div className="flex items-center gap-2.5">
                <FolderKanban className="w-4 h-4 text-brand" />
                <span className="text-xs font-semibold text-foreground">Projetos do Time</span>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-muted" />
            </button>

            <button
              type="button"
              onClick={() => navigate('/organizations')}
              className="p-4 rounded-2xl border border-border-soft bg-surface-raised/80 hover:border-brand/40 hover:-translate-y-0.5 hover:shadow-md transition-all text-left flex items-center justify-between"
            >
              <div className="flex items-center gap-2.5">
                <Building2 className="w-4 h-4 text-brand" />
                <span className="text-xs font-semibold text-foreground">Trocar de Workspace</span>
              </div>
              <ExternalLink className="w-3.5 h-3.5 text-muted" />
            </button>
          </div>
        </div>

        {/* Security Note */}
        <div className="p-4 rounded-2xl bg-surface-sunken/60 border border-border-soft flex items-start gap-3 text-xs text-muted">
          <Info className="w-4 h-4 text-brand shrink-0 mt-0.5" />
          <p>
            As alterações nos dados cadastrais da organização respeitam a política de isolamento multi-tenant do BeeTask. Apenas os usuários autenticados e aprovados têm acesso aos dados deste workspace.
          </p>
        </div>
          </>
        )}
      </div>
    </div>
  )
}
