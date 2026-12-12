import React, { useState } from 'react';
import { Bell, Check, Globe, Home, LayoutDashboard, LogOut, MapPin, Menu, Package, X } from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLanguage } from '@/src/contexts/LanguageContext';
import { useSettings } from '@/src/contexts/SettingsContext';
import { markNotificationRead } from '@/src/services/firebase/firestoreService';

export type AppRoute =
  | 'home'
  | 'properties'
  | 'map_explorer'
  | 'items'
  | 'property_detail'
  | 'for_owners'
  | 'for_tenants'
  | 'privacy'
  | 'about'
  | 'contact'
  | 'owner_dashboard'
  | 'tenant_dashboard'
  | 'admin_dashboard';

interface NavbarProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  onOpenAuth: () => void;
}

export function Navbar({ currentRoute, onNavigate, onOpenAuth }: NavbarProps) {
  const { firebaseUser, profile, effectiveRole, notifications, logout } = useAuth();
  const { lang, toggleLang, t } = useLanguage();
  const { settings } = useSettings();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const dashboardRoute: AppRoute =
    effectiveRole === 'admin'
      ? 'admin_dashboard'
      : effectiveRole === 'owner'
      ? 'owner_dashboard'
      : 'tenant_dashboard';

  const navItems: Array<{ route: AppRoute; label: string }> = [
    { route: 'home', label: t('navHome') },
    { route: 'properties', label: t('navProperties') },
    { route: 'map_explorer', label: t('navMap') },
    { route: 'items', label: t('navItems') },
    { route: 'for_owners', label: t('navOwners') },
    { route: 'for_tenants', label: t('navTenants') },
    { route: 'privacy', label: t('navPrivacy') },
    { route: 'about', label: t('navAbout') },
    { route: 'contact', label: t('navContact') },
  ];

  const go = (route: AppRoute) => {
    setMobileOpen(false);
    setNotifOpen(false);
    onNavigate(route);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Brand Zone */}
        <button
          type="button"
          onClick={() => go('home')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 rounded-lg"
        >
          <svg width="32" height="32" viewBox="0 0 36 36" fill="none" aria-hidden="true">
            <path d="M4 16L18 5L32 16" stroke="#1E3A8A" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M8 14V29H28V14" stroke="#2563EB" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
            <rect x="14" y="19" width="8" height="10" rx="1.5" fill="#FACC15" />
          </svg>
          <span className="font-display text-xl font-extrabold tracking-tight text-slate-900">
            {settings.brandName || 'RentMySpace'}
          </span>
        </button>

        {/* Nav Links Zone */}
        <nav className="hidden lg:flex items-center gap-1.5">
          {navItems.map((item) => {
            const active = currentRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => go(item.route)}
                className={`inline-flex items-center gap-1.5 px-2.5 xl:px-3 py-1.5 rounded-lg border text-[13px] xl:text-xs whitespace-nowrap shrink-0 transition-all ${
                  active
                    ? 'bg-blue-600 border-blue-700 text-white font-bold shadow-sm ring-2 ring-blue-600/20'
                    : 'bg-white border-slate-700 text-slate-900 font-semibold hover:bg-slate-100 hover:border-slate-950 hover:text-slate-950'
                }`}
              >
                {item.route === 'home' && (
                  <Home className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-white' : 'text-slate-800'}`} />
                )}
                {item.route === 'map_explorer' && (
                  <MapPin className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-emerald-300' : 'text-emerald-600'}`} />
                )}
                {item.route === 'items' && (
                  <Package className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-amber-300' : 'text-amber-600'}`} />
                )}
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Actions Zone */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleLang}
            title="Switch Language (English / Hindi)"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0"
          >
            <Globe className="w-3.5 h-3.5 text-blue-600" />
            <span>{lang === 'en' ? 'EN / हिं' : 'हिं / EN'}</span>
          </button>

          {firebaseUser && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label="Notifications"
                className="relative p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 transition-colors"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white border border-slate-200 rounded-xl shadow-lg p-3 z-50">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
                    <span className="text-xs font-semibold text-slate-900">Notifications</span>
                    <span className="text-xs text-slate-500 tabular-nums">{unreadCount} unread</span>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4 text-center">No notifications yet.</p>
                  ) : (
                    <div className="max-h-72 overflow-y-auto space-y-2">
                      {notifications.slice(0, 8).map((ntf) => (
                        <div
                          key={ntf.notificationId}
                          className={`p-2.5 rounded-lg border text-xs ${
                            ntf.isRead
                              ? 'bg-white border-slate-100 text-slate-600'
                              : 'bg-blue-50/70 border-blue-200 text-slate-900'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-semibold">{ntf.title}</p>
                            {!ntf.isRead && (
                              <button
                                type="button"
                                onClick={() => markNotificationRead(ntf.notificationId)}
                                className="text-blue-600 hover:text-blue-800 shrink-0"
                                title="Mark read"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                          <p className="mt-0.5 text-slate-600">{ntf.body}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {firebaseUser ? (
            <div className="hidden sm:flex items-center gap-2">
              <button
                type="button"
                onClick={() => go(dashboardRoute)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>
                  {effectiveRole === 'admin'
                    ? 'Admin Panel'
                    : effectiveRole === 'owner'
                    ? 'Owner Panel'
                    : profile
                    ? 'Tenant Panel'
                    : 'Finish Setup'}
                </span>
              </button>
              <button
                type="button"
                onClick={logout}
                title={t('logout')}
                className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900 transition-colors"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="hidden sm:inline-flex items-center px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 transition-colors whitespace-nowrap shrink-0"
            >
              {t('navLogin')} / {t('navRegister')}
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle menu"
            className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-1.5">
          {navItems.map((item) => {
            const active = currentRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => go(item.route)}
                className={`flex items-center gap-2 w-full text-left px-3.5 py-2.5 rounded-lg border text-sm transition-all ${
                  active
                    ? 'bg-blue-600 border-blue-700 text-white font-bold shadow-sm'
                    : 'bg-white border-slate-700 text-slate-900 font-semibold hover:bg-slate-100 hover:border-slate-950'
                }`}
              >
                {item.route === 'home' && (
                  <Home className={`w-4 h-4 shrink-0 ${active ? 'text-white' : 'text-slate-800'}`} />
                )}
                {item.route === 'map_explorer' && (
                  <MapPin className={`w-4 h-4 shrink-0 ${active ? 'text-emerald-300' : 'text-emerald-600'}`} />
                )}
                {item.route === 'items' && (
                  <Package className={`w-4 h-4 shrink-0 ${active ? 'text-amber-300' : 'text-amber-600'}`} />
                )}
                <span>{item.label}</span>
              </button>
            );
          })}
          <div className="pt-2 border-t border-slate-100 flex flex-col gap-2">
            {firebaseUser ? (
              <>
                <button
                  type="button"
                  onClick={() => go(dashboardRoute)}
                  className="w-full py-2.5 px-4 rounded-lg bg-blue-600 text-white text-sm font-semibold text-center"
                >
                  {t('dashboard')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    logout();
                  }}
                  className="w-full py-2.5 px-4 rounded-lg border border-slate-200 text-slate-700 text-sm font-medium"
                >
                  {t('logout')}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenAuth();
                }}
                className="w-full py-2.5 px-4 rounded-lg bg-blue-600 text-white text-sm font-semibold text-center"
              >
                {t('navLogin')} / {t('navRegister')}
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
