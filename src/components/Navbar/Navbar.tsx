import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  Bell,
  Check,
  ChevronDown,
  Globe,
  Heart,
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
  isSuggestionOpen?: boolean;
  favouriteCount?: number;
  onOpenFavorites?: () => void;
  isFavoritesOpen?: boolean;
}

export function Navbar({
  currentRoute,
  onNavigate,
  onOpenAuth,
  onOpenSuggestion,
  isSuggestionOpen = false,
  favouriteCount = 0,
  onOpenFavorites,
  isFavoritesOpen = false,
}: NavbarProps) {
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
    <header className="sticky top-0 z-40 bg-[#efe2d3]/96 dark:bg-[#07181f]/95 backdrop-blur-md border-b border-amber-900/25 dark:border-teal-900/60 transition-colors">
      <div className="max-w-7xl mx-auto px-2 sm:px-5 lg:px-6 h-13 sm:h-16 flex items-center justify-between gap-1 sm:gap-3">
        {/* Zone 1: Stylish, Crystal-Clear Brand Wordmark */}
        <button
          type="button"
          onClick={() => go('home')}
          className="group flex items-center gap-1.5 sm:gap-2 text-left whitespace-nowrap shrink-0 rounded-xl px-1 sm:px-2 py-1 transition-all hover:bg-[#e5d4c0]/80 dark:hover:bg-slate-800/70 active:scale-[0.98]"
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 36 36"
            fill="none"
            aria-hidden="true"
            className="w-[21px] h-[21px] sm:w-[30px] sm:h-[30px] transition-transform duration-200 group-hover:scale-105 shrink-0"
          >
            <path
              d="M4 16L18 5L32 16"
              stroke={isDark ? '#FDE68A' : '#772201'}
              strokeWidth="3.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M8 14V29H28V14"
              stroke={isDark ? '#5EEAD4' : '#04252e'}
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <rect x="14" y="19" width="8" height="10" rx="1.5" fill="#F59E0B" />
          </svg>
          <span className="font-brand text-[15px] sm:text-[21px] lg:text-[22px] font-extrabold tracking-[-0.02em] leading-none">
            {isDefaultBrand ? (
              <>
                <span className="text-[#04252e] dark:text-[#fff5ec]">Rent</span>
                <span className="text-[#772201] dark:text-amber-300">
                  MySpace
                </span>
              </>
            ) : (
              <span className="text-[#04252e] dark:text-white">{brandName}</span>
            )}
          </span>
        </button>

        {/* Zone 2: Full-Outlined Bold Navigation Bar with #04252e Active Color + Thin Bold Outline & Hover Scale */}
        <nav
          aria-label="Primary navigation"
          onMouseLeave={() => setHoveredRoute(null)}
          className="hidden lg:flex items-center gap-0.5 xl:gap-1 rounded-2xl border-[1.5px] border-[#04252e]/75 dark:border-teal-400/55 bg-[#f6ece0]/90 dark:bg-[#031920]/85 px-1.5 py-1 shadow-xs"
        >
          {primaryNavItems.map((item) => {
            const active = currentRoute === item.route && !isSuggestionOpen && !isFavoritesOpen;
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
                className={`relative inline-flex items-center gap-1.5 px-2.5 xl:px-3 py-1.5 rounded-xl text-[12px] xl:text-[13px] font-bold whitespace-nowrap shrink-0 transform-gpu transition-all duration-200 ease-out hover:scale-[1.09] hover:z-10 active:scale-[0.97] ${
                  active
                    ? 'bg-[#04252e] border border-amber-300/70 shadow-sm shadow-[#04252e]/35'
                    : isHighlighted
                    ? 'text-[#04252e] dark:text-white'
                    : 'text-[#1e2427] dark:text-slate-100'
                }`}
              >
                {!active && isHighlighted && (
                  <motion.span
                    layoutId="navbar-hover-highlight"
                    transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                    className="absolute inset-0 rounded-xl bg-[#e7d6c3]/90 dark:bg-teal-500/20 ring-1 ring-[#04252e]/40 dark:ring-teal-400/45 shadow-xs -z-10"
                  />
                )}
                {item.route === 'home' && (
                  <Home
                    className={`w-3.5 h-3.5 shrink-0 transition-colors ${
                      active
                        ? 'text-amber-300'
                        : isHighlighted
                        ? 'text-[#772201] dark:text-amber-300'
                        : 'text-[#04252e]/80 dark:text-teal-300'
                    }`}
                  />
                )}
                {item.route === 'map_explorer' && (
                  <MapPin
                    className={`w-3.5 h-3.5 shrink-0 transition-colors ${
                      active
                        ? 'text-emerald-300'
                        : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  />
                )}
                {item.route === 'items' && (
                  <Package
                    className={`w-3.5 h-3.5 shrink-0 transition-colors ${
                      active
                        ? 'text-amber-300'
                        : 'text-[#772201] dark:text-amber-400'
                    }`}
                  />
                )}
                <span className={active ? 'nav-active-outline-text' : ''}>{item.label}</span>
              </button>
            );
          })}

          {/* Give Suggestion — Directly Visible Inside the Outlined Menu Bar */}
          <button
            type="button"
            onClick={() => {
              setMoreOpen(false);
              onOpenSuggestion();
            }}
            onMouseEnter={() => {
              setMoreOpen(false);
              setHoveredRoute('suggestion');
            }}
            onFocus={() => setHoveredRoute('suggestion')}
            onTouchStart={() => setHoveredRoute('suggestion')}
            className={`relative inline-flex items-center gap-1.5 px-2.5 xl:px-3 py-1.5 rounded-xl text-[12px] xl:text-[13px] font-bold whitespace-nowrap shrink-0 transform-gpu transition-all duration-200 ease-out hover:scale-[1.09] hover:z-10 active:scale-[0.97] ${
              isSuggestionOpen
                ? 'bg-[#04252e] border border-amber-300/70 shadow-sm shadow-[#04252e]/35'
                : hoveredRoute === 'suggestion'
                ? 'text-[#772201] dark:text-amber-200'
                : 'text-[#772201] dark:text-amber-300'
            }`}
          >
            {!isSuggestionOpen && hoveredRoute === 'suggestion' && (
              <motion.span
                layoutId="navbar-hover-highlight"
                transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                className="absolute inset-0 rounded-xl bg-amber-200/80 dark:bg-amber-500/20 ring-1 ring-[#772201]/45 dark:ring-amber-400/45 shadow-xs -z-10"
              />
            )}
            <Lightbulb
              className={`w-3.5 h-3.5 shrink-0 transition-colors ${
                isSuggestionOpen
                  ? 'text-amber-300'
                  : 'text-amber-600 dark:text-amber-400'
              }`}
            />
            <span className={isSuggestionOpen ? 'nav-active-outline-text' : ''}>
              {t('navSuggestions')}
            </span>
          </button>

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
              className={`relative inline-flex items-center gap-1 px-2.5 xl:px-3 py-1.5 rounded-xl text-[12px] xl:text-[13px] font-bold whitespace-nowrap shrink-0 transform-gpu transition-all duration-200 ease-out hover:scale-[1.09] hover:z-10 active:scale-[0.97] ${
                isSecondaryActive && !isSuggestionOpen && !isFavoritesOpen
                  ? 'bg-[#04252e] border border-amber-300/70 shadow-sm shadow-[#04252e]/35'
                  : moreOpen || hoveredRoute === 'more'
                  ? 'text-[#04252e] dark:text-white'
                  : 'text-[#1e2427] dark:text-slate-100'
              }`}
            >
              {!(isSecondaryActive && !isSuggestionOpen && !isFavoritesOpen) && (hoveredRoute === 'more' || moreOpen) && (
                <motion.span
                  layoutId="navbar-hover-highlight"
                  transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                  className="absolute inset-0 rounded-xl bg-[#e7d6c3]/90 dark:bg-teal-500/20 ring-1 ring-[#04252e]/40 dark:ring-teal-400/45 shadow-xs -z-10"
                />
              )}
              <span className={isSecondaryActive && !isSuggestionOpen && !isFavoritesOpen ? 'nav-active-outline-text' : ''}>
                {lang === 'hi' ? 'अधिक' : 'More'}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform duration-150 ${
                  moreOpen ? 'rotate-180' : ''
                } ${isSecondaryActive && !isSuggestionOpen && !isFavoritesOpen ? 'text-amber-300' : ''}`}
              />
            </button>

            {moreOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full pt-2 w-48 z-50"
              >
                <div className="rounded-2xl bg-[#f5ebe0]/98 dark:bg-[#071c23]/98 backdrop-blur-md border-[1.5px] border-[#04252e]/60 dark:border-teal-400/45 shadow-xl p-1.5 space-y-0.5">
                  {secondaryNavItems.map((item) => {
                    const active = currentRoute === item.route && !isSuggestionOpen && !isFavoritesOpen;
                    return (
                      <button
                        key={item.route}
                        type="button"
                        role="menuitem"
                        onClick={() => go(item.route)}
                        className={`w-full text-left px-3 py-2 rounded-xl text-xs font-bold transform-gpu transition-all duration-200 ease-out hover:scale-[1.04] active:scale-[0.98] ${
                          active
                            ? 'bg-[#04252e] border border-amber-300/65 shadow-xs'
                            : 'text-[#1e2427] dark:text-slate-100 hover:bg-[#e6d5c2] dark:hover:bg-teal-900/60 hover:text-[#04252e] dark:hover:text-white'
                        }`}
                      >
                        <span className={active ? 'nav-active-outline-text' : ''}>
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </nav>

        {/* Zone 3: Utility Controls (Favorites, Theme Switch, Language, Notifications, Sign In) */}
        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {/* Saved Favorite Properties Button */}
          {onOpenFavorites && (
            <button
              type="button"
              onClick={onOpenFavorites}
              title={lang === 'hi' ? 'मेरी पसंदीदा प्रॉपर्टीज़' : 'My Favorite Properties'}
              aria-label="Favorite Properties"
              className={`relative inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-lg border transition-all duration-200 hover:scale-[1.08] active:scale-95 shrink-0 ${
                isFavoritesOpen
                  ? 'bg-[#04252e] border-amber-300/70 text-rose-300 shadow-xs'
                  : 'border-[#04252e]/35 dark:border-teal-700/80 bg-[#f7efe6]/90 dark:bg-slate-800/80 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/20 hover:border-rose-400'
              }`}
            >
              <Heart className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${favouriteCount > 0 || isFavoritesOpen ? 'fill-current' : ''}`} />
              {favouriteCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-600 text-white text-[9px] sm:text-[10px] font-extrabold flex items-center justify-center tabular-nums shadow-xs">
                  {favouriteCount}
                </span>
              )}
            </button>
          )}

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
            className="inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-lg border border-[#04252e]/35 dark:border-teal-700/80 bg-[#f7efe6]/90 dark:bg-slate-800/80 text-[#04252e] dark:text-amber-300 hover:bg-white dark:hover:bg-slate-800 hover:border-[#04252e] dark:hover:border-amber-400/50 active:scale-95 transition-all shrink-0"
          >
            {isDark ? <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
          </button>

          {/* Language Toggle — Compact on small phones, full label on tablet/desktop */}
          <button
            type="button"
            onClick={toggleLang}
            title="Switch Language (English / Hindi)"
            className="inline-flex items-center justify-center gap-1 h-7 sm:h-8 px-1.5 sm:px-2 rounded-lg border border-[#04252e]/35 dark:border-teal-700/80 bg-[#f7efe6]/90 dark:bg-slate-800/80 text-[10px] sm:text-[11px] font-bold text-[#04252e] dark:text-slate-100 hover:bg-white dark:hover:bg-slate-800 hover:border-[#04252e] active:scale-95 transition-all whitespace-nowrap shrink-0"
          >
            <Globe className="hidden sm:block w-3.5 h-3.5 text-[#772201] dark:text-amber-300 shrink-0" />
            <span className="sm:hidden">{lang === 'en' ? 'हिं' : 'EN'}</span>
            <span className="hidden sm:inline">{lang === 'en' ? 'EN / हिं' : 'हिं / EN'}</span>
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
            <div className="flex items-center gap-1 sm:gap-1.5">
              <button
                type="button"
                onClick={() => go(dashboardRoute)}
                className="inline-flex items-center gap-1 sm:gap-1.5 h-7 sm:h-8 px-2 sm:px-3 rounded-lg sm:rounded-xl bg-[#04252e] text-white text-[10.5px] sm:text-xs font-bold hover:bg-teal-900 hover:shadow-sm active:scale-[0.98] transition-all whitespace-nowrap shrink-0"
              >
                <LayoutDashboard className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span className="sm:hidden">
                  {effectiveRole === 'admin' ? 'Admin' : effectiveRole === 'owner' ? 'Owner' : 'Panel'}
                </span>
                <span className="hidden sm:inline">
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
                className="hidden sm:inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-lg sm:rounded-xl border border-[#04252e]/30 dark:border-slate-700/80 text-[#04252e] dark:text-slate-300 hover:bg-rose-50 dark:hover:bg-rose-500/15 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-200 active:scale-95 transition-all"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onOpenAuth}
              className="inline-flex items-center h-7 sm:h-8 px-2 sm:px-3 rounded-lg bg-[#04252e] text-white text-[10.5px] sm:text-xs font-bold hover:bg-teal-900 hover:shadow-xs active:scale-[0.97] transition-all whitespace-nowrap shrink-0"
            >
              {t('navLogin')}
            </button>
          )}

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label="Toggle full menu"
            aria-expanded={mobileOpen}
            className={`lg:hidden inline-flex items-center justify-center w-7 h-7 sm:w-8 sm:h-8 rounded-lg border transition-all active:scale-95 shrink-0 ${
              mobileOpen
                ? 'bg-[#04252e] border-amber-300/70 text-amber-300'
                : 'border-[#04252e]/35 dark:border-teal-700/80 bg-[#f7efe6]/90 dark:bg-slate-800/80 text-[#04252e] dark:text-slate-100 hover:bg-white dark:hover:bg-slate-800'
            }`}
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Always-Visible Responsive Outlined Menu Bar for Mobile & Tablet (< 1024px) — Nothing Hidden! */}
      <div className="lg:hidden px-2.5 sm:px-5 pb-2 pt-0.5">
        <nav
          aria-label="Mobile and tablet navigation"
          className="rounded-xl border-[1.5px] border-[#04252e]/75 dark:border-teal-400/55 bg-[#f6ece0]/95 dark:bg-[#031920]/90 p-1 shadow-xs"
        >
          <div className="flex items-center gap-1 overflow-x-auto no-scrollbar md:flex-wrap md:justify-center">
            {allNavItems.map((item) => {
              const active = currentRoute === item.route && !isSuggestionOpen && !isFavoritesOpen;
              return (
                <button
                  key={`resp_${item.route}`}
                  type="button"
                  onClick={() => go(item.route)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold whitespace-nowrap shrink-0 transform-gpu transition-all duration-150 hover:scale-[1.06] active:scale-[0.96] ${
                    active
                      ? 'bg-[#04252e] border border-amber-300/70 shadow-xs'
                      : 'text-[#1e2427] dark:text-slate-100 hover:bg-[#e6d5c2] dark:hover:bg-teal-900/60'
                  }`}
                >
                  {item.route === 'home' && (
                    <Home className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-amber-300' : 'text-[#04252e]/80 dark:text-teal-300'}`} />
                  )}
                  {item.route === 'map_explorer' && (
                    <MapPin className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-emerald-300' : 'text-emerald-700 dark:text-emerald-400'}`} />
                  )}
                  {item.route === 'items' && (
                    <Package className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-amber-300' : 'text-[#772201] dark:text-amber-400'}`} />
                  )}
                  <span className={active ? 'nav-active-outline-text' : ''}>{item.label}</span>
                </button>
              );
            })}

            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onOpenSuggestion();
              }}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] sm:text-xs font-bold whitespace-nowrap shrink-0 transform-gpu transition-all duration-150 hover:scale-[1.06] active:scale-[0.96] ${
                isSuggestionOpen
                  ? 'bg-[#04252e] border border-amber-300/70 shadow-xs'
                  : 'text-[#772201] dark:text-amber-300 bg-amber-200/55 dark:bg-amber-500/15 hover:bg-amber-200/85'
              }`}
            >
              <Lightbulb className={`w-3.5 h-3.5 shrink-0 ${isSuggestionOpen ? 'text-amber-300' : 'text-amber-600 dark:text-amber-400'}`} />
              <span className={isSuggestionOpen ? 'nav-active-outline-text' : ''}>{t('navSuggestions')}</span>
            </button>
          </div>
        </nav>
      </div>

      {/* Mobile Drawer — Full Outlined Menu Container with #04252e Active Selection */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-amber-900/20 dark:border-teal-900/60 bg-[#efe2d3]/98 dark:bg-[#07181f]/98 backdrop-blur-md px-4 py-3">
          <div className="rounded-2xl border-[1.5px] border-[#04252e]/75 dark:border-teal-400/50 bg-[#f6ece0]/95 dark:bg-[#031920]/90 p-2 space-y-1">
            {allNavItems.map((item) => {
              const active = currentRoute === item.route && !isSuggestionOpen && !isFavoritesOpen;
              return (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => go(item.route)}
                  className={`flex items-center justify-between w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-bold transform-gpu transition-all duration-200 ease-out hover:scale-[1.02] active:scale-[0.98] ${
                    active
                      ? 'bg-[#04252e] border border-amber-300/65 shadow-sm'
                      : 'text-[#1e2427] dark:text-slate-100 hover:bg-[#e6d5c2] dark:hover:bg-teal-900/50'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    {item.route === 'home' && (
                      <Home className={`w-4 h-4 shrink-0 ${active ? 'text-amber-300' : 'text-[#04252e]/80 dark:text-teal-300'}`} />
                    )}
                    {item.route === 'map_explorer' && (
                      <MapPin className={`w-4 h-4 shrink-0 ${active ? 'text-emerald-300' : 'text-emerald-700 dark:text-emerald-400'}`} />
                    )}
                    {item.route === 'items' && (
                      <Package className={`w-4 h-4 shrink-0 ${active ? 'text-amber-300' : 'text-[#772201] dark:text-amber-400'}`} />
                    )}
                    <span className={active ? 'nav-active-outline-text' : ''}>{item.label}</span>
                  </span>
                  {active && (
                    <span className="w-2 h-2 rounded-full bg-amber-300" />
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
              className={`flex items-center justify-between w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-bold transform-gpu transition-all duration-200 ease-out hover:scale-[1.02] active:scale-[0.98] ${
                isSuggestionOpen
                  ? 'bg-[#04252e] border border-amber-300/65 shadow-sm'
                  : 'text-[#772201] dark:text-amber-300 bg-amber-100/70 dark:bg-amber-500/15 hover:bg-amber-200/70'
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <Lightbulb className={`w-4 h-4 shrink-0 ${isSuggestionOpen ? 'text-amber-300' : 'text-amber-600'}`} />
                <span className={isSuggestionOpen ? 'nav-active-outline-text' : ''}>{t('navSuggestions')}</span>
              </span>
            </button>
            {onOpenFavorites && (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  onOpenFavorites();
                }}
                className={`flex items-center justify-between w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-bold transform-gpu transition-all duration-200 ease-out hover:scale-[1.02] active:scale-[0.98] ${
                  isFavoritesOpen
                    ? 'bg-[#04252e] border border-amber-300/65 shadow-sm'
                    : 'text-rose-700 dark:text-rose-300 bg-rose-100/60 dark:bg-rose-500/15 hover:bg-rose-200/60'
                }`}
              >
                <span className="inline-flex items-center gap-2.5">
                  <Heart className={`w-4 h-4 shrink-0 ${favouriteCount > 0 ? 'fill-current' : ''} ${isFavoritesOpen ? 'text-rose-300' : 'text-rose-600'}`} />
                  <span className={isFavoritesOpen ? 'nav-active-outline-text' : ''}>
                    {lang === 'hi' ? 'पसंदीदा प्रॉपर्टीज़' : 'Favorite Properties'}
                  </span>
                </span>
                <span className="px-2 py-0.5 rounded-full bg-rose-600 text-white text-xs font-extrabold tabular-nums">
                  {favouriteCount}
                </span>
              </button>
            )}
          </div>
          <div className="pt-2.5 mt-2 border-t border-amber-900/15 dark:border-slate-800 flex flex-col gap-2">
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
