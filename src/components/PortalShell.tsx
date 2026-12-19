import { useState, type ReactNode } from 'react';
import {
  Menu,
  X,
  Moon,
  Sun,
  MessageSquare,
  LogOut,
  ArrowLeftRight,
  Bell,
} from 'lucide-react';
import { HospitalLogoMark } from './HospitalLogoMark';
import type { DemoUserProfile } from '../types/carelink';

export interface NavTab {
  id: string;
  label: string;
  icon: ReactNode;
  badge?: number;
}

interface PortalShellProps {
  user: DemoUserProfile;
  tabs: NavTab[];
  activeTab: string;
  onSelectTab: (id: string) => void;
  title: string;
  subtitle?: string;
  darkMode: boolean;
  onToggleTheme: () => void;
  onOpenAssistant: () => void;
  onSwitchRole: () => void;
  onSignOut: () => void;
  unreadNotifications?: number;
  headerSlot?: ReactNode;
  sidebarFooterLabels?: {
    switchRole: string;
    exitWebsite: string;
    demoWorkspace: string;
  };
  children: ReactNode;
}

function getInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((p) => p && !p.toLowerCase().startsWith('dr.'));
  if (parts.length === 0) return 'CL';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function PortalShell({
  user,
  tabs,
  activeTab,
  onSelectTab,
  title,
  subtitle,
  darkMode,
  onToggleTheme,
  onOpenAssistant,
  onSwitchRole,
  onSignOut,
  unreadNotifications = 0,
  headerSlot,
  sidebarFooterLabels,
  children,
}: PortalShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const footerLabels = sidebarFooterLabels ?? {
    switchRole: 'Switch Role / Demo',
    exitWebsite: 'Exit to Website',
    demoWorkspace: 'Demo workspace',
  };
  const initials = getInitials(user.name);

  return (
    <div className="min-h-screen bg-[#F5F8FB] dark:bg-[#0B1D2A] text-[#172B3A] dark:text-slate-100 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-white dark:bg-[#102B42] border-r border-[#E3E9F0] dark:border-[#1E3A52]">
        <div className="h-16 px-5 flex items-center gap-2.5 border-b border-[#E3E9F0] dark:border-[#1E3A52]">
          <HospitalLogoMark className="w-7 h-7" />
          <span className="text-lg font-bold tracking-tight text-[#102B42] dark:text-white whitespace-nowrap">
            CareLink
          </span>
        </div>

        <div className="px-4 py-4 border-b border-[#E3E9F0] dark:border-[#1E3A52]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#102B42] to-[#0D9488] text-white text-xs font-bold flex items-center justify-center shrink-0 tracking-wide">
              {initials}
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-[#0D9488] truncate">{user.roleLabel}</p>
              <p className="text-sm font-semibold text-[#102B42] dark:text-white truncate">
                {user.name}
              </p>
            </div>
          </div>
          <p className="text-xs text-[#5B6B7F] dark:text-slate-300 truncate mt-2.5">
            {user.hospitalName}
          </p>
        </div>

        <nav aria-label="Portal Navigation" className="flex-1 overflow-y-auto care-scroll px-3 py-4 space-y-1">
          {tabs.map((tab) => {
            const active = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
                  active
                    ? 'bg-[#102B42] text-white dark:bg-[#0D9488] shadow-sm'
                    : 'text-[#5B6B7F] dark:text-slate-300 hover:bg-[#F5F8FB] dark:hover:bg-[#0B1D2A] hover:text-[#102B42] dark:hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <span className={`shrink-0 ${active ? 'text-[#5EEAD4] dark:text-white' : ''}`}>
                    {tab.icon}
                  </span>
                  <span className="truncate">{tab.label}</span>
                </span>
                {tab.badge !== undefined && tab.badge > 0 && (
                  <span
                    className={`font-mono text-xs tabular-nums ${
                      active ? 'text-[#5EEAD4] dark:text-white' : 'text-[#0D9488] font-semibold'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#E3E9F0] dark:border-[#1E3A52] space-y-1">
          <button
            type="button"
            onClick={onSwitchRole}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#5B6B7F] dark:text-slate-300 hover:bg-[#F5F8FB] dark:hover:bg-[#0B1D2A] hover:text-[#102B42] dark:hover:text-white transition-colors"
          >
            <ArrowLeftRight className="w-4 h-4 shrink-0" />
            <span className="truncate">{footerLabels.switchRole}</span>
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-[#5B6B7F] dark:text-slate-300 hover:text-red-600 dark:hover:text-red-300 hover:bg-[#F5F8FB] dark:hover:bg-[#0B1D2A] transition-colors"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span className="truncate">{footerLabels.exitWebsite}</span>
          </button>
        </div>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-[#0B1D2A]/55 backdrop-blur-[2px]" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-72 max-w-[85vw] bg-white dark:bg-[#102B42] h-full flex flex-col border-r border-[#E3E9F0] dark:border-[#1E3A52] shadow-xl">
            <div className="h-16 px-5 flex items-center justify-between border-b border-[#E3E9F0] dark:border-[#1E3A52]">
              <div className="flex items-center gap-2">
                <HospitalLogoMark className="w-6 h-6" />
                <span className="font-bold text-[#102B42] dark:text-white">CareLink</span>
              </div>
              <button
                type="button"
                onClick={() => setSidebarOpen(false)}
                aria-label="Close navigation menu"
                className="p-2 rounded-lg text-[#5B6B7F] dark:text-slate-300 hover:bg-[#F5F8FB] dark:hover:bg-[#0B1D2A]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="px-5 py-3.5 border-b border-[#E3E9F0] dark:border-[#1E3A52] flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#102B42] to-[#0D9488] text-white text-xs font-bold flex items-center justify-center shrink-0">
                {initials}
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-[#0D9488] truncate">{user.roleLabel}</p>
                <p className="text-sm font-semibold text-[#102B42] dark:text-white truncate">{user.name}</p>
              </div>
            </div>
            <nav className="flex-1 overflow-y-auto care-scroll px-3 py-3 space-y-1">
              {tabs.map((tab) => {
                const active = tab.id === activeTab;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      onSelectTab(tab.id);
                      setSidebarOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium ${
                      active
                        ? 'bg-[#102B42] text-white dark:bg-[#0D9488]'
                        : 'text-[#5B6B7F] dark:text-slate-300'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span className={`shrink-0 ${active ? 'text-[#5EEAD4] dark:text-white' : ''}`}>
                        {tab.icon}
                      </span>
                      <span className="truncate">{tab.label}</span>
                    </span>
                  </button>
                );
              })}
            </nav>
            <div className="p-3 border-t border-[#E3E9F0] dark:border-[#1E3A52] space-y-1">
              <button
                type="button"
                onClick={() => {
                  setSidebarOpen(false);
                  onSwitchRole();
                }}
                className="w-full text-left px-3 py-2 rounded-lg text-xs font-medium text-[#5B6B7F] dark:text-slate-300"
              >
                {footerLabels.switchRole}
              </button>
              <button
                type="button"
                onClick={onSignOut}
                className="w-full text-left px-3 py-2 rounded-lg text-xs font-medium text-[#5B6B7F] dark:text-slate-300"
              >
                {footerLabels.exitWebsite}
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-white/90 dark:bg-[#0B1D2A]/90 backdrop-blur-md border-b border-[#E3E9F0] dark:border-[#1E3A52] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="lg:hidden p-2 rounded-xl text-[#102B42] dark:text-white hover:bg-[#F5F8FB] dark:hover:bg-[#102B42]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold tracking-tight text-[#102B42] dark:text-white truncate">
                {title}
              </h1>
              {subtitle && (
                <p className="hidden sm:block text-xs text-[#5B6B7F] dark:text-slate-400 truncate">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {headerSlot}
            {!user.isLiveFirebase && (
              <span className="hidden xl:inline text-xs text-[#5B6B7F] dark:text-slate-400 mr-1 whitespace-nowrap">
                {footerLabels.demoWorkspace}
              </span>
            )}
            <button
              type="button"
              onClick={onOpenAssistant}
              aria-label="Open navigation assistant"
              className="p-2 rounded-xl border border-[#E3E9F0] dark:border-[#1E3A52] bg-white dark:bg-[#102B42] text-[#172B3A] dark:text-slate-200 hover:border-[#0D9488] transition-colors"
            >
              <MessageSquare className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              className="p-2 rounded-xl border border-[#E3E9F0] dark:border-[#1E3A52] bg-white dark:bg-[#102B42] text-[#172B3A] dark:text-slate-200 hover:border-[#0D9488] transition-colors"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            {unreadNotifications > 0 && (
              <button
                type="button"
                onClick={() => onSelectTab('notifications')}
                aria-label="View notifications"
                className="relative p-2 rounded-xl border border-[#E3E9F0] dark:border-[#1E3A52] bg-white dark:bg-[#102B42] text-[#172B3A] dark:text-slate-200 hover:border-[#0D9488] transition-colors"
              >
                <Bell className="w-4 h-4" />
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#0D9488] text-white text-[10px] font-mono flex items-center justify-center">
                  {unreadNotifications}
                </span>
              </button>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
