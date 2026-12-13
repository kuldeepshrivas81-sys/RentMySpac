import React, { useState } from 'react';
import { ArrowLeft, LogOut, Menu, X } from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { useSettings } from '@/src/contexts/SettingsContext';

export interface SidebarNavItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  badge?: number;
}

interface DashboardLayoutProps {
  title: string;
  subtitle: string;
  navItems: SidebarNavItem[];
  activeTab: string;
  onSelectTab: (id: string) => void;
  onBackHome: () => void;
  children: React.ReactNode;
}

export function DashboardLayout({
  title,
  subtitle,
  navItems,
  activeTab,
  onSelectTab,
  onBackHome,
  children,
}: DashboardLayoutProps) {
  const { profile, logout } = useAuth();
  const { settings } = useSettings();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full">
      <div className="px-5 py-5 border-b border-slate-800">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-lg bg-blue-600/20 border border-blue-400/30 flex items-center justify-center text-amber-400 font-bold text-sm">
            {(profile?.displayName || 'U').slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-white truncate">{title}</p>
            <p className="text-xs text-slate-400 truncate">{profile?.displayName || subtitle}</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectTab(item.id);
                setMobileNavOpen(false);
              }}
              className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                active
                  ? 'bg-blue-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
              }`}
            >
              <span className="flex items-center gap-2.5 truncate">
                {item.icon}
                <span className="truncate">{item.label}</span>
              </span>
              {typeof item.badge === 'number' && item.badge > 0 && (
                <span className="px-2 py-0.5 rounded-md bg-amber-400 text-slate-950 text-[11px] font-bold tabular-nums">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-800 space-y-1">
        <button
          type="button"
          onClick={onBackHome}
          className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to {settings.brandName || 'RentMySpace'}</span>
        </button>
        <button
          type="button"
          onClick={logout}
          className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-lg text-sm font-medium text-rose-300 hover:bg-rose-950/60 hover:text-rose-200 transition-colors"
        >
          <LogOut className="w-4 h-4" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  const activeItem = navItems.find((i) => i.id === activeTab);

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 bg-[#0F1E36] text-white shrink-0 sticky top-0 h-screen">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Sidebar */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/60" onClick={() => setMobileNavOpen(false)} />
          <aside className="relative z-10 w-64 bg-[#0F1E36] text-white h-full shadow-2xl">
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="absolute top-4 right-3 p-1.5 rounded-lg text-slate-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
            {renderSidebarContent()}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-[#efe2d3] dark:bg-[#07181f] border-b border-amber-900/20 dark:border-teal-900/60 sticky top-0 z-30">
          <div className="h-14 sm:h-16 px-3 sm:px-6 flex items-center justify-between gap-2 sm:gap-4">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                className="lg:hidden p-2 rounded-lg border border-[#04252e]/40 text-[#04252e] dark:text-slate-100 bg-[#f6ece0] dark:bg-slate-800 shrink-0"
                aria-label="Open menu"
              >
                <Menu className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
              <div className="min-w-0">
                <p className="text-[11px] sm:text-xs text-slate-600 dark:text-slate-400 truncate">{title}</p>
                <h1 className="font-display text-sm sm:text-lg font-bold text-[#04252e] dark:text-white truncate">
                  {activeItem?.label || 'Overview'}
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
              <button
                type="button"
                onClick={onBackHome}
                className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-lg border border-[#04252e]/35 bg-[#f7efe6] dark:bg-slate-800 text-[11px] sm:text-xs font-bold text-[#04252e] dark:text-slate-100 hover:bg-white"
              >
                <ArrowLeft className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden xs:inline sm:inline">Marketplace</span>
              </button>
              <button
                type="button"
                onClick={logout}
                className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1.5 rounded-lg bg-[#04252e] text-white text-[11px] sm:text-xs font-bold hover:bg-teal-900"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                <span>Logout</span>
              </button>
            </div>
          </div>

          {/* Always-Visible Mobile & Tablet Dashboard Tab Strip */}
          <div className="lg:hidden px-3 sm:px-6 pb-2">
            <div className="rounded-xl border-[1.5px] border-[#04252e]/70 dark:border-teal-400/50 bg-[#f6ece0] dark:bg-[#031920] p-1">
              <div className="flex items-center gap-1 overflow-x-auto no-scrollbar md:flex-wrap">
                {navItems.map((item) => {
                  const active = activeTab === item.id;
                  return (
                    <button
                      key={`dash_mob_${item.id}`}
                      type="button"
                      onClick={() => onSelectTab(item.id)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 transition-all ${
                        active
                          ? 'bg-[#04252e] border border-amber-300/70 shadow-xs'
                          : 'text-[#1e2427] dark:text-slate-200 hover:bg-[#e6d5c2] dark:hover:bg-teal-900/60'
                      }`}
                    >
                      <span className={active ? 'text-amber-300' : 'text-[#04252e] dark:text-teal-300'}>
                        {item.icon}
                      </span>
                      <span className={active ? 'nav-active-outline-text' : ''}>{item.label}</span>
                      {typeof item.badge === 'number' && item.badge > 0 && (
                        <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-extrabold tabular-nums">
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-3.5 sm:p-6 pb-20 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
