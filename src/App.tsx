import React, { useEffect, useMemo, useState } from 'react';
import { HelmetProvider } from 'react-helmet-async';
import { AuthProvider, useAuth } from '@/src/contexts/AuthContext';
import { LanguageProvider } from '@/src/contexts/LanguageContext';
import { SettingsProvider, useSettings } from '@/src/contexts/SettingsContext';
import { ThemeProvider } from '@/src/contexts/ThemeContext';
import {
  getPropertyById,
  subscribeFavourites,
  subscribePublicActiveProperties,
  toggleFavouriteProperty,
} from '@/src/services/firebase/firestoreService';
import { Favourite, Property, SearchFilterState } from '@/src/types';
import { AppRoute, Navbar } from '@/src/components/Navbar/Navbar';
import { Footer } from '@/src/components/Footer/Footer';
import { AuthModal } from '@/src/components/Auth/AuthModal';
import { INITIAL_FILTERS, saveSearchHistoryEntry } from '@/src/components/SearchFilters/SearchFilters';
import { HomePage } from '@/src/pages/Home/HomePage';
import { PropertiesPage } from '@/src/pages/Properties/PropertiesPage';
import { MapExplorerPage } from '@/src/pages/MapExplorer/MapExplorerPage';
import { ItemsPage } from '@/src/pages/Items/ItemsPage';
import { PropertyDetailsPage } from '@/src/pages/PropertyDetails/PropertyDetailsPage';
import { AboutPage, ContactPage, ForOwnersPage, ForTenantsPage, PrivacyPage } from '@/src/pages/Static/StaticPages';
import { OwnerDashboard } from '@/src/pages/OwnerDashboard/OwnerDashboard';
import { TenantDashboard } from '@/src/pages/TenantDashboard/TenantDashboard';
import { AdminDashboard } from '@/src/pages/AdminDashboard/AdminDashboard';
import { HelpChatWidget } from '@/src/components/HelpChat/HelpChatWidget';
import { AssistedRequestModal } from '@/src/components/AssistedListing/AssistedRequestModal';
import { SuggestionModal } from '@/src/components/Suggestions/SuggestionModal';
import { FavoritesModal } from '@/src/components/Favorites/FavoritesModal';
import { SiteFloatingActions } from '@/src/components/SiteFloatingActions/SiteFloatingActions';
import { AlertTriangle, ShieldAlert } from 'lucide-react';

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-8 max-w-md text-center space-y-3">
            <AlertTriangle className="w-10 h-10 text-rose-600 mx-auto" />
            <h1 className="font-display text-lg font-bold text-slate-900">Something went wrong</h1>
            <p className="text-xs text-slate-600 break-words">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold"
            >
              Reload Application
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function MarketplaceShell() {
  const { firebaseUser, profile, effectiveRole, isAdmin, authReady, logout } = useAuth();
  const { settings } = useSettings();

  const [route, setRoute] = useState<AppRoute>('home');
  const [filters, setFilters] = useState<SearchFilterState>(INITIAL_FILTERS);
  const [activeProperties, setActiveProperties] = useState<Property[]>([]);
  const [loadingProperties, setLoadingProperties] = useState(true);
  const [selectedPropertyId, setSelectedPropertyId] = useState<string | null>(null);
  const [selectedPropertyFallback, setSelectedPropertyFallback] = useState<Property | null>(null);

  const [favourites, setFavourites] = useState<Favourite[]>([]);
  const [guestFavouriteIds, setGuestFavouriteIds] = useState<string[]>(() => {
    try {
      const raw = window.localStorage.getItem('rentmyspace_guest_favourites');
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    } catch {
      return [];
    }
  });
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [assistedModalOpen, setAssistedModalOpen] = useState(false);
  const [suggestionModalOpen, setSuggestionModalOpen] = useState(false);
  const [favoritesModalOpen, setFavoritesModalOpen] = useState(false);
  const [favToast, setFavToast] = useState<string | null>(null);
  const [authDefaultRole, setAuthDefaultRole] = useState<'tenant' | 'owner'>('tenant');
  const [ownerInitialTab, setOwnerInitialTab] = useState('overview');
  const [tenantInitialTab, setTenantInitialTab] = useState('overview');
  const [itemsInitialOpenForm, setItemsInitialOpenForm] = useState(false);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState(false);

  useEffect(() => {
    const handler = () => setGmpQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handler);
    return () => window.removeEventListener('gmp-quota-exceeded', handler);
  }, []);

  useEffect(() => {
    const unsub = subscribePublicActiveProperties((rows) => {
      setActiveProperties(rows);
      setLoadingProperties(false);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!firebaseUser || !authReady) {
      setFavourites([]);
      return;
    }
    const unsub = subscribeFavourites(firebaseUser.uid, setFavourites);
    return unsub;
  }, [firebaseUser, authReady]);

  const favouriteIds = useMemo(() => {
    const merged = new Set<string>(guestFavouriteIds);
    favourites.forEach((f) => merged.add(f.propertyId));
    return merged;
  }, [favourites, guestFavouriteIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem('rentmyspace_guest_favourites', JSON.stringify(guestFavouriteIds));
    } catch {
      // Ignore storage errors
    }
  }, [guestFavouriteIds]);

  const showFavToast = (msg: string) => {
    setFavToast(msg);
    window.setTimeout(() => {
      setFavToast((prev) => (prev === msg ? null : prev));
    }, 2400);
  };

  const navigate = (nextRoute: AppRoute) => {
    setNotice(null);
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleViewProperty = async (propertyId: string) => {
    setSelectedPropertyId(propertyId);
    const inList = activeProperties.find((p) => p.propertyId === propertyId) || null;
    if (inList) {
      setSelectedPropertyFallback(inList);
    } else {
      const fetched = await getPropertyById(propertyId);
      setSelectedPropertyFallback(fetched);
    }
    navigate('property_detail');
  };

  const handleToggleFavourite = async (propertyId: string) => {
    const isCurrentlySaved = favouriteIds.has(propertyId);
    if (firebaseUser && profile) {
      const inFirestore = favourites.some((f) => f.propertyId === propertyId);
      try {
        if (isCurrentlySaved) {
          setGuestFavouriteIds((prev) => prev.filter((id) => id !== propertyId));
          if (inFirestore) {
            await toggleFavouriteProperty(firebaseUser.uid, propertyId, true);
          }
          showFavToast('Removed from Favorites');
        } else {
          await toggleFavouriteProperty(firebaseUser.uid, propertyId, false);
          showFavToast('Saved to Favorites ♥');
        }
        return;
      } catch (err) {
        console.warn('Firestore favorite sync failed, falling back locally:', err);
      }
    }

    if (isCurrentlySaved) {
      setGuestFavouriteIds((prev) => prev.filter((id) => id !== propertyId));
      showFavToast('Removed from Favorites');
    } else {
      setGuestFavouriteIds((prev) => (prev.includes(propertyId) ? prev : [...prev, propertyId]));
      showFavToast('Saved to Favorites ♥');
    }
  };

  const handleClearAllFavourites = async () => {
    const currentCloudIds = favourites.map((f) => f.propertyId);
    setGuestFavouriteIds([]);
    if (firebaseUser && profile && currentCloudIds.length > 0) {
      try {
        await Promise.all(
          currentCloudIds.map((pid) => toggleFavouriteProperty(firebaseUser.uid, pid, true))
        );
      } catch (err) {
        console.warn('Failed to clear some cloud favorites:', err);
      }
    }
    showFavToast('Cleared all Favorites');
  };

  const handlePostPropertyClick = () => {
    if (!firebaseUser) {
      setAuthDefaultRole('owner');
      setAuthModalOpen(true);
      return;
    }
    if (effectiveRole === 'owner' || isAdmin) {
      setOwnerInitialTab('add_property');
      navigate('owner_dashboard');
    } else {
      setNotice('Your current account is registered as a Tenant. Sign in with a Property Owner account to publish spaces.');
    }
  };

  const handleOpenMessagesFromProperty = (conversationId: string) => {
    setActiveConversationId(conversationId);
    if (effectiveRole === 'owner') {
      setOwnerInitialTab('messages');
      navigate('owner_dashboard');
    } else {
      setTenantInitialTab('messages');
      navigate('tenant_dashboard');
    }
  };

  if (profile?.isBlocked) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl border border-rose-200 p-8 max-w-md text-center space-y-3">
          <ShieldAlert className="w-10 h-10 text-rose-600 mx-auto" />
          <h1 className="font-display text-xl font-bold text-slate-900">Account Suspended</h1>
          <p className="text-sm text-slate-600">
            Your account has been blocked by platform administration. Contact {settings.supportEmail} for assistance.
          </p>
          <button
            type="button"
            onClick={logout}
            className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold"
          >
            Sign Out
          </button>
        </div>
      </div>
    );
  }

  // Protected Role-Based Dashboards
  if (route === 'owner_dashboard') {
    if (!firebaseUser || (effectiveRole !== 'owner' && !isAdmin)) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-8 max-w-md text-center space-y-3">
            <ShieldAlert className="w-10 h-10 text-amber-600 mx-auto" />
            <h1 className="font-display text-xl font-bold text-slate-900">Property Owner Access Required</h1>
            <p className="text-sm text-slate-600">
              Please sign in with a Property Owner account to manage listings, bookings, and subscriptions.
            </p>
            <div className="flex justify-center gap-2 pt-2">
              <button type="button" onClick={() => navigate('home')} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">
                Back Home
              </button>
              {!firebaseUser && (
                <button
                  type="button"
                  onClick={() => {
                    setAuthDefaultRole('owner');
                    setAuthModalOpen(true);
                  }}
                  className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold"
                >
                  Sign In
                </button>
              )}
            </div>
          </div>
          <AuthModal open={authModalOpen} onClose={() => setAuthModalOpen(false)} defaultRole={authDefaultRole} />
        </div>
      );
    }

    return (
      <>
        <OwnerDashboard
          onBackHome={() => navigate('home')}
          onViewProperty={handleViewProperty}
          initialTab={ownerInitialTab}
          initialConversationId={activeConversationId}
        />
        <SiteFloatingActions isHome={false} onGoHome={() => navigate('home')} />
      </>
    );
  }

  if (route === 'tenant_dashboard') {
    if (!firebaseUser) {
      return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-8 max-w-md text-center space-y-3">
            <h1 className="font-display text-xl font-bold text-slate-900">Sign In to View Tenant Dashboard</h1>
            <div className="flex justify-center gap-2 pt-2">
              <button type="button" onClick={() => navigate('home')} className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold">
                Back Home
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthDefaultRole('tenant');
                  setAuthModalOpen(true);
                }}
                className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold"
              >
                Sign In
              </button>
            </div>
          </div>
          <AuthModal open={authModalOpen} onClose={() => setAuthModalOpen(false)} defaultRole={authDefaultRole} />
          <SiteFloatingActions isHome={false} onGoHome={() => navigate('home')} />
        </div>
      );
    }

    return (
      <>
        <TenantDashboard
          activeProperties={activeProperties}
          onBackHome={() => navigate('home')}
          onBrowseProperties={() => navigate('properties')}
          onViewProperty={handleViewProperty}
          initialTab={tenantInitialTab}
          initialConversationId={activeConversationId}
        />
        <SiteFloatingActions isHome={false} onGoHome={() => navigate('home')} />
      </>
    );
  }

  if (route === 'admin_dashboard') {
    return (
      <>
        <AdminDashboard
          onBackHome={() => navigate('home')}
          onViewProperty={handleViewProperty}
        />
        <SiteFloatingActions isHome={false} onGoHome={() => navigate('home')} />
      </>
    );
  }

  const activePropertyDetail =
    activeProperties.find((p) => p.propertyId === selectedPropertyId) ||
    selectedPropertyFallback;

  return (
    <div className="min-h-screen flex flex-col site-premium-bg text-slate-900 dark:text-slate-100 transition-colors">
      {gmpQuotaExceeded && (
        <div
          role="alert"
          className="sticky top-0 z-50 bg-amber-100 dark:bg-amber-950/90 border-b border-amber-300 dark:border-amber-800 text-amber-950 dark:text-amber-100 text-xs font-medium text-center py-2.5 px-4 flex flex-wrap items-center justify-center gap-2"
        >
          <span>
            Google Maps API quota exceeded for the free demo key. Switch to your own Google Cloud API key to restore live map tiles, or continue exploring on the Custom MP Map.
          </span>
          <a
            href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
            target="_blank"
            rel="noopener noreferrer"
            className="underline font-bold text-amber-950 dark:text-amber-200 hover:text-blue-700"
          >
            Learn how to fix quota errors →
          </a>
        </div>
      )}

      {settings.maintenanceMode && !isAdmin && (
        <div
          role="status"
          className="maintenance-track w-full bg-amber-400 dark:bg-amber-500 text-slate-950 text-[11px] sm:text-xs font-bold py-1.5 sm:py-2 border-b border-amber-500/40"
        >
          <span className="animate-maintenance-pingpong">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>
              Scheduled maintenance notice is active. Browsing remains available; contact {settings.supportEmail} for urgent support.
            </span>
          </span>
        </div>
      )}

      <Navbar
        currentRoute={route}
        onNavigate={navigate}
        onOpenAuth={() => {
          setAuthDefaultRole('tenant');
          setAuthModalOpen(true);
        }}
        onOpenSuggestion={() => setSuggestionModalOpen(true)}
        isSuggestionOpen={suggestionModalOpen}
        favouriteCount={favouriteIds.size}
        onOpenFavorites={() => setFavoritesModalOpen(true)}
        isFavoritesOpen={favoritesModalOpen}
      />

      {favToast && (
        <div className="fixed top-28 sm:top-20 left-3 right-3 sm:left-auto sm:right-4 z-50 px-4 py-2.5 rounded-xl bg-[#04252e] text-amber-200 border border-amber-300/50 text-xs font-bold shadow-lg flex items-center justify-between sm:justify-start gap-2">
          <span>{favToast}</span>
          <button
            type="button"
            onClick={() => setFavoritesModalOpen(true)}
            className="underline text-white hover:text-amber-300 ml-1 shrink-0"
          >
            View
          </button>
        </div>
      )}

      {notice && (
        <div className="max-w-7xl mx-auto px-4 sm:px-6 mt-4 w-full">
          <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 text-xs text-amber-900 dark:text-amber-100 flex items-center justify-between">
            <span>{notice}</span>
            <button type="button" onClick={() => setNotice(null)} className="underline font-semibold">Dismiss</button>
          </div>
        </div>
      )}

      <main className="flex-1">
        {route === 'home' && (
          <HomePage
            properties={activeProperties}
            loadingProperties={loadingProperties}
            favouriteIds={favouriteIds}
            onToggleFavourite={handleToggleFavourite}
            onViewProperty={handleViewProperty}
            onSearchSubmit={(partial) => {
              const nextFilters = { ...INITIAL_FILTERS, ...partial };
              saveSearchHistoryEntry(nextFilters);
              setFilters(nextFilters);
              navigate('properties');
            }}
            onOpenMap={(partial) => {
              if (partial) {
                setFilters({ ...INITIAL_FILTERS, ...partial });
              }
              navigate('map_explorer');
            }}
            onPostPropertyClick={handlePostPropertyClick}
            onOpenAssistedModal={() => setAssistedModalOpen(true)}
            onNavigatePrivacy={() => navigate('privacy')}
            onOpenItems={(openListForm = false) => {
              setItemsInitialOpenForm(openListForm);
              navigate('items');
            }}
            onOpenSuggestion={() => setSuggestionModalOpen(true)}
          />
        )}

        {route === 'properties' && (
          <PropertiesPage
            properties={activeProperties}
            loading={loadingProperties}
            filters={filters}
            onFiltersChange={setFilters}
            favouriteIds={favouriteIds}
            onToggleFavourite={handleToggleFavourite}
            onViewProperty={handleViewProperty}
          />
        )}

        {route === 'map_explorer' && (
          <MapExplorerPage
            properties={activeProperties}
            filters={filters}
            onFiltersChange={setFilters}
            favouriteIds={favouriteIds}
            onToggleFavourite={handleToggleFavourite}
            onViewProperty={handleViewProperty}
          />
        )}

        {route === 'items' && (
          <ItemsPage
            initialOpenForm={itemsInitialOpenForm}
            onOpenAuth={() => {
              setAuthDefaultRole('tenant');
              setAuthModalOpen(true);
            }}
          />
        )}

        {route === 'property_detail' && activePropertyDetail && (
          <PropertyDetailsPage
            property={activePropertyDetail}
            allActiveProperties={activeProperties}
            isFavourite={favouriteIds.has(activePropertyDetail.propertyId)}
            onToggleFavourite={handleToggleFavourite}
            onBack={() => navigate('properties')}
            onOpenAuth={() => {
              setAuthDefaultRole('tenant');
              setAuthModalOpen(true);
            }}
            onOpenMessages={handleOpenMessagesFromProperty}
            onViewProperty={handleViewProperty}
            onOpenCityMap={(district) => {
              setFilters({ ...INITIAL_FILTERS, district });
              navigate('map_explorer');
            }}
          />
        )}

        {route === 'for_owners' && (
          <ForOwnersPage
            onPostProperty={handlePostPropertyClick}
            onOpenAssisted={() => setAssistedModalOpen(true)}
          />
        )}
        {route === 'for_tenants' && <ForTenantsPage onBrowse={() => navigate('properties')} />}
        {route === 'privacy' && <PrivacyPage />}
        {route === 'about' && <AboutPage />}
        {route === 'contact' && (
          <ContactPage
            onOpenAuth={() => {
              setAuthDefaultRole('tenant');
              setAuthModalOpen(true);
            }}
            onOpenSuggestion={() => setSuggestionModalOpen(true)}
          />
        )}
      </main>

      <Footer
        onNavigate={navigate}
        onSelectLocation={(district) => {
          const nextFilters = { ...INITIAL_FILTERS, district };
          saveSearchHistoryEntry(nextFilters);
          setFilters(nextFilters);
          navigate('properties');
        }}
        onOpenSuggestion={() => setSuggestionModalOpen(true)}
      />

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        defaultRole={authDefaultRole}
      />

      <AssistedRequestModal
        open={assistedModalOpen}
        onClose={() => setAssistedModalOpen(false)}
        onOpenAuth={() => {
          setAuthDefaultRole('owner');
          setAuthModalOpen(true);
        }}
      />

      <SuggestionModal
        open={suggestionModalOpen}
        onClose={() => setSuggestionModalOpen(false)}
        onOpenAuth={() => {
          setAuthDefaultRole('tenant');
          setAuthModalOpen(true);
        }}
      />

      <FavoritesModal
        open={favoritesModalOpen}
        properties={activeProperties}
        favouriteIds={favouriteIds}
        onClose={() => setFavoritesModalOpen(false)}
        onToggleFavourite={handleToggleFavourite}
        onClearAll={handleClearAllFavourites}
        onViewProperty={handleViewProperty}
        onBrowseProperties={() => navigate('properties')}
        onOpenAuth={() => {
          setAuthDefaultRole('tenant');
          setAuthModalOpen(true);
        }}
      />

      <HelpChatWidget />
      <SiteFloatingActions isHome={route === 'home'} onGoHome={() => navigate('home')} />
    </div>
  );
}

export default function App() {
  return (
    <HelmetProvider>
      <AppErrorBoundary>
        <ThemeProvider>
          <LanguageProvider>
            <SettingsProvider>
              <AuthProvider>
                <MarketplaceShell />
              </AuthProvider>
            </SettingsProvider>
          </LanguageProvider>
        </ThemeProvider>
      </AppErrorBoundary>
    </HelmetProvider>
  );
}
