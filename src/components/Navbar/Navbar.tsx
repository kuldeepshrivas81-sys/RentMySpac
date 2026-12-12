import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Bell,
  Check,
  ChevronDown,
  Globe,
  Home,
  LayoutDashboard,
  Lightbulb,
  LogOut,
  MapPin,
  Menu,
  Moon,
  Package,
  Sun,
  X,
} from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLanguage } from '@/src/contexts/LanguageContext';
import { useSettings } from '@/src/contexts/SettingsContext';
import { useTheme } from '@/src/contexts/ThemeContext';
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
  onOpenSuggestion: () => void;
}

export function Navbar({ currentRoute, onNavigate, onOpenAuth, onOpenSuggestion }: NavbarProps) {
  const { firebaseUser, profile, effectiveRole, notifications, logout } = useAuth();
  const { lang, toggleLang, t } = useLanguage();
  const { settings } = useSettings();
  const { isDark, toggleTheme } = useTheme();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [hoveredRoute, setHoveredRoute] = useState<string | null>(null);
  const moreRef = useRef<HTMLDivElement | null>(null);
  const moreCloseTimer = useRef<number | null>(null);

  const openMoreMenu = () => {
    if (moreCloseTimer.current) {
      window.clearTimeout(moreCloseTimer.current);
      moreCloseTimer.current = null;
    }
    setHoveredRoute('more');
    setMoreOpen(true);
  };

  const scheduleCloseMoreMenu = () => {
    if (moreCloseTimer.current) {
      window.clearTimeout(moreCloseTimer.current);
    }
    moreCloseTimer.current = window.setTimeout(() => {
      setMoreOpen(false);
      setHoveredRoute((prev) => (prev === 'more' ? null : prev));
    }, 140);
  };

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (moreRef.current && !moreRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      if (moreCloseTimer.current) {
        window.clearTimeout(moreCloseTimer.current);
      }
    };
  }, []);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const dashboardRoute: AppRoute =
    effectiveRole === 'admin'
      ? 'admin_dashboard'
      : effectiveRole === 'owner'
      ? 'owner_dashboard'
      : 'tenant_dashboard';

  const primaryNavItems: Array<{ route: AppRoute; label: string }> = [
    { route: 'home', label: t('navHome') },
    { route: 'properties', label: t('navProperties') },
    { route: 'map_explorer', label: t('navMap') },
    { route: 'items', label: t('navItems') },
    { route: 'for_owners', label: t('navOwners') },
  ];

  const secondaryNavItems: Array<{ route: AppRoute; label: string }> = [
    { route: 'for_tenants', label: t('navTenants') },
    { route: 'privacy', label: t('navPrivacy') },
    { route: 'about', label: t('navAbout') },
    { route: 'contact', label: t('navContact') },
  ];

  const allNavItems = [...primaryNavItems, ...secondaryNavItems];
  const isSecondaryActive = secondaryNavItems.some((item) => item.route === currentRoute);

  const go = (route: AppRoute) => {
    setMobileOpen(false);
    setNotifOpen(false);
    setMoreOpen(false);
    onNavigate(route);
  };

  const brandName = (settings.brandName || 'RentMySpace').trim();
  const isDefaultBrand = brandName.toLowerCase() === 'rentmyspace';

  return (
    <header className="sticky top-0 z-40 bg-sky-50/92 dark:bg-slate-900/92 backdrop-blur-md border-b border-sky-200/75 dark:border-slate-800/80 transition-colors">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3 sm:gap-5">
        {/* Zone 1: Stylish, Crystal-Clear Brand Wordmark */}
        <button
          type="button"
          onClick={() => go('home')}
          className="group flex items-center gap-2 text-left whitespace-nowrap shrink-0 rounded-xl px-2 py-1 -ml-2 transition-all hover:bg-white/80 dark:hover:bg-slate-800/70 active:scale-[0.98]"
        >
          <svg
            width="30"
            height="30"
            viewBox="0 0 36 36"
            fill="none"
            aria-hidden="true"
            className="transition-transform duration-200 group-hover:scale-105 shrink-0"
          >
            <path
              d="M4 16L18 5L32 16"
              stroke={isDark ? '#93C5FD' : '#1E3A8A'}
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M8 14V29H28V14"
              stroke={isDark ? '#60A5FA' : '#2563EB'}
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <rect x="14" y="19" width="8" height="10" rx="1.5" fill="#FACC15" />
          </svg>
          <span className="font-brand text-[21px] sm:text-[23px] font-extrabold tracking-[-0.02em] leading-none">
            {isDefaultBrand ? (
              <>
                <span className="text-slate-900 dark:text-white">Rent</span>
                <span className="bg-gradient-to-r from-blue-700 via-blue-600 to-sky-500 dark:from-blue-400 dark:via-sky-300 dark:to-amber-300 bg-clip-text text-transparent">
                  MySpace
                </span>
              </>
            ) : (
              <span className="text-slate-900 dark:text-white">{brandName}</span>
            )}
          </span>
        </button>

        {/* Zone 2: Lightweight Premium Navigation Bar with Smooth Pointer/Touch Highlight */}
        <nav
          aria-label="Primary navigation"
          onMouseLeave={() => setHoveredRoute(null)}
          className="hidden lg:flex items-center gap-0.5"
        >
          {primaryNavItems.map((item) => {
            const active = currentRoute === item.route;
            const isHighlighted = hoveredRoute === item.route;

            return (
              <button
                key={item.route}
                type="button"
                onClick={() => go(item.route)}
                onMouseEnter={() => {
                  setMoreOpen(false);
                  setHoveredRoute(item.route);
                }}
                onFocus={() => setHoveredRoute(item.route)}
                onTouchStart={() => setHoveredRoute(item.route)}
                className={`relative inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-[13px] whitespace-nowrap shrink-0 transition-colors duration-150 active:scale-[0.97] ${
                  active
                    ? 'text-blue-700 dark:text-blue-400 font-bold'
                    : isHighlighted
                    ? 'text-slate-950 dark:text-white font-semibold'
                    : 'text-slate-700 dark:text-slate-300 font-medium'
                }`}
              >
                {isHighlighted && (
                  <motion.span
                    layoutId="navbar-hover-highlight"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="absolute inset-0 rounded-xl bg-white/95 dark:bg-blue-500/15 ring-1 ring-sky-300/70 dark:ring-blue-400/30 shadow-xs -z-10"
                  />
                )}
                {item.route === 'home' && (
                  <Home
                    className={`w-3.5 h-3.5 shrink-0 transition-colors ${
                      active || isHighlighted
                        ? 'text-blue-600 dark:text-blue-400'
                        : 'text-slate-500 dark:text-slate-500'
                    }`}
                  />
                )}
                {item.route === 'map_explorer' && (
                  <MapPin
                    className={`w-3.5 h-3.5 shrink-0 transition-colors ${
                      active || isHighlighted
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-emerald-600/80 dark:text-emerald-500/80'
                    }`}
                  />
                )}
                {item.route === 'items' && (
                  <Package
                    className={`w-3.5 h-3.5 shrink-0 transition-colors ${
                      active || isHighlighted
                        ? 'text-amber-600 dark:text-amber-400'
                        : 'text-amber-600/80 dark:text-amber-500/80'
                    }`}
                  />
                )}
                <span>{item.label}</span>
                {active && (
                  <motion.span
                    layoutId="navbar-active-underline"
                    transition={{ type: 'spring', stiffness: 500, damping: 36 }}
                    className="absolute left-3 right-3 -bottom-[1px] h-[2px] rounded-full bg-blue-600 dark:bg-blue-400"
                  />
                )}
              </button>
            );
          })}

          {/* Auto-Hover "More" Dropdown for Secondary Pages (also click-friendly on touch) */}
          <div
            ref={moreRef}
            onMouseEnter={openMoreMenu}
            onMouseLeave={scheduleCloseMoreMenu}
            className="relative"
          >
            <button
              type="button"
              onClick={() => setMoreOpen((prev) => !prev)}
              onFocus={openMoreMenu}
              onTouchStart={() => setHoveredRoute('more')}
              aria-expanded={moreOpen}
              aria-haspopup="menu"
              className={`relative inline-flex items-center gap-1 px-3 py-2 rounded-xl text-[13px] whitespace-nowrap shrink-0 transition-colors duration-150 active:scale-[0.97] ${
                isSecondaryActive || moreOpen
                  ? 'text-blue-700 dark:text-blue-400 font-bold'
                  : hoveredRoute === 'more'
                  ? 'text-slate-950 dark:text-white font-semibold'
                  : 'text-slate-700 dark:text-slate-300 font-medium'
              }`}
            >
              {(hoveredRoute === 'more' || moreOpen) && (
                <motion.span
                  layoutId="navbar-hover-highlight"
                  transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                  className="absolute inset-0 rounded-xl bg-white/95 dark:bg-blue-500/15 ring-1 ring-sky-300/70 dark:ring-blue-400/30 shadow-xs -z-10"
                />
              )}
              <span>{lang === 'hi' ? 'अधिक' : 'More'}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-150 ${
                  moreOpen ? 'rotate-180' : ''
                }`}
              />
              {isSecondaryActive && (
                <motion.span
                  layoutId="navbar-active-underline"
                  className="absolute left-3 right-3 -bottom-[1px] h-[2px] rounded-full bg-blue-600 dark:bg-blue-400"
                />
              )}
            </button>

            {moreOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full pt-2 w-48 z-50"
              >
                <div className="rounded-2xl bg-white/98 dark:bg-slate-900/98 backdrop-blur-md border border-sky-200/80 dark:border-slate-800 shadow-lg p-1.5 space-y-0.5">
                  {secondaryNavItems.map((item) => {
                    const active = currentRoute === item.route;
                    return (
                      <button
                        key={item.route}
                        type="button"
                        role="menuitem"
                        onClick={() => go(item.route)}
                        className={`w-full text-left px-3 py-2 rounded-xl text-xs transition-all duration-150 active:scale-[0.98] ${
                          active
                            ? 'bg-sky-50 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 font-bold'
                            : 'text-slate-700 dark:text-slate-200 font-medium hover:bg-sky-50 dark:hover:bg-slate-800 hover:text-blue-700 dark:hover:text-white'
                        }`}
                      >
                        {item.label}
                      </button>
                    );
                  })}
                  <div className="my-1 border-t border-sky-100 dark:border-slate-800" />
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMoreOpen(false);
                      onOpenSuggestion();
                    }}
                    className="w-full flex items-center gap-2 text-left px-3 py-2 rounded-xl text-xs font-semibold text-amber-700 dark:text-amber-300 bg-amber-50/70 dark:bg-amber-500/10 hover:bg-amber-100/80 dark:hover:bg-amber-500/20 transition-all duration-150 active:scale-[0.98]"
                  >
                    <Lightbulb className="w-3.5 h-3.5 shrink-0" />
                    <span>{t('navSuggestions')}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </nav>

        {/* Zone 3: Lightweight Utility Controls (Theme Switch, Language, Notifications, Primary CTA) */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Light / Dark Mode Switch */}
          <button
            type="button"
            onClick={toggleTheme}
            title={
              isDark
                ? lang === 'hi'
                  ? 'लाइट मोड चालू करें'
                  : 'Switch to Light Mode'
                : lang === 'hi'
                ? 'डार्क मोड चालू करें'
                : 'Switch to Dark Mode'
            }
            aria-label={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
            className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-sky-200/90 dark:border-slate-700/80 bg-white/85 dark:bg-slate-800/80 text-slate-700 dark:text-amber-300 hover:bg-white dark:hover:bg-slate-800 hover:border-blue-300 dark:hover:border-amber-400/50 hover:text-blue-600 dark:hover:text-amber-200 active:scale-95 transition-all shrink-0"
          >
            {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {/* Language Toggle */}
          <button
            type="button"
            onClick={toggleLang}
            title="Switch Language (English / Hindi)"
            className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg border border-sky-200/90 dark:border-slate-700/80 bg-white/85 dark:bg-slate-800/80 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 hover:border-blue-300 dark:hover:border-blue-500/40 hover:text-blue-700 dark:hover:text-white active:scale-95 transition-all whitespace-nowrap shrink-0"
          >
            <Globe className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
            <span>{lang === 'en' ? 'EN / हिं' : 'हिं / EN'}</span>
          </button>

          {firebaseUser && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label="Notifications"
                className="relative inline-flex items-center justify-center w-8 h-8 rounded-lg border border-sky-200/90 dark:border-slate-700/80 bg-white/85 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 hover:border-blue-300 active:scale-95 transition-all"
              >
                <Bell className="w-4 h-4" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-blue-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl p-3 z-50">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-xs font-semibold text-slate-900 dark:text-white">Notifications</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">{unreadCount} unread</span>
                  </div>
                  {notifications.length === 0 ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400 py-4 text-center">No notifications yet.</p>
                  ) : (
                    <div className="max-h-72 overflow-y-auto space-y-2">
                      {notifications.slice(0, 8).map((ntf) => (
                        <div
                          key={ntf.notificationId}
                          className={`p-2.5 rounded-xl border text-xs ${
                            ntf.isRead
                              ? 'bg-white dark:bg-slate-900 border-slate-100 dark:border-slate-800 text-slate-600 dark:text-slate-300'
                              : 'bg-blue-50/70 dark:bg-blue-500/15 border-blue-200 dark:border-blue-500/30 text-slate-900 dark:text-white'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <p className="font-semibold">{ntf.title}</p>
                            {!ntf.isRead && (
                              <button
                                type="button"
                                onClick={() => markNotificationRead(ntf.notificationId)}
                                className="text-blue-600 dark:text-blue-400 hover:text-blue-800 shrink-0"
                                title="Mark read"
                              >
                                <Check className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                          <p className="mt-0.5 text-slate-600 dark:text-slate-300">{ntf.body}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {firebaseUser ? (
            <div className="hidden sm:flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => go(dashboardRoute)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 hover:shadow-sm active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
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
                aria-label={t('logout')}
                className="inline-flex items-center justify-center w-9 h-9 rounded-xl border border-slate-200/90 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:bg-rose-50 dark:hover:bg-rose-500/15 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-200 active:scale-95 transition-all"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="hidden sm:inline-flex items-center px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700 hover:shadow-xs active:scale-[0.97] transition-all whitespace-nowrap shrink-0"
            >
              {t('navLogin')}
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle menu"
            className="lg:hidden inline-flex items-center justify-center w-8 h-8 rounded-lg border border-sky-200/90 dark:border-slate-700/80 bg-white/85 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 active:scale-95 transition-all"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer — Soft Sky-Tinted Glass Surface with Distinct Touch Highlight */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-sky-200/75 dark:border-slate-800 bg-sky-50/96 dark:bg-slate-900/96 backdrop-blur-md px-4 py-3 space-y-1">
          {allNavItems.map((item) => {
            const active = currentRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => go(item.route)}
                className={`flex items-center justify-between w-full text-left px-3.5 py-2.5 rounded-xl text-sm transition-all duration-150 active:scale-[0.98] ${
                  active
                    ? 'bg-blue-50 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 font-bold ring-1 ring-blue-500/30'
                    : 'text-slate-700 dark:text-slate-200 font-medium hover:bg-blue-50/70 dark:hover:bg-slate-800/80 active:bg-blue-100/80 dark:active:bg-blue-500/25 active:ring-1 active:ring-blue-500/40'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  {item.route === 'home' && (
                    <Home className={`w-4 h-4 shrink-0 ${active ? 'text-blue-600 dark:text-blue-400' : 'text-slate-400'}`} />
                  )}
                  {item.route === 'map_explorer' && (
                    <MapPin className={`w-4 h-4 shrink-0 ${active ? 'text-emerald-600 dark:text-emerald-400' : 'text-emerald-500'}`} />
                  )}
                  {item.route === 'items' && (
                    <Package className={`w-4 h-4 shrink-0 ${active ? 'text-amber-600 dark:text-amber-400' : 'text-amber-500'}`} />
                  )}
                  <span>{item.label}</span>
                </span>
                {active && (
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-blue-400" />
                )}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              setMobileOpen(false);
              onOpenSuggestion();
            }}
            className="flex items-center justify-between w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-semibold text-amber-800 dark:text-amber-300 bg-amber-50/80 dark:bg-amber-500/10 hover:bg-amber-100/80 dark:hover:bg-amber-500/20 transition-all duration-150 active:scale-[0.98]"
          >
            <span className="inline-flex items-center gap-2.5">
              <Lightbulb className="w-4 h-4 shrink-0 text-amber-500" />
              <span>{t('navSuggestions')}</span>
            </span>
          </button>
          <div className="pt-2.5 mt-2 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2">
            {firebaseUser ? (
              <>
                <button
                  type="button"
                  onClick={() => go(dashboardRoute)}
                  className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white text-sm font-semibold text-center transition-all"
                >
                  {t('dashboard')}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    logout();
                  }}
                  className="w-full py-2.5 px-4 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 text-sm font-medium hover:bg-slate-50 dark:hover:bg-slate-900 active:scale-[0.99] transition-all"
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
                className="w-full py-2 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white text-sm font-semibold text-center transition-all"
              >
                {t('navLogin')}
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
