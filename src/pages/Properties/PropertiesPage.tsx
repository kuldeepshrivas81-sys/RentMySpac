import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Building2, CheckCircle2, Clock, LayoutGrid, Lock, MapPin } from 'lucide-react';
import { Property, SearchFilterState } from '@/src/types';
import { PropertyCard } from '@/src/components/PropertyCard/PropertyCard';
import { INITIAL_FILTERS, SearchFilters } from '@/src/components/SearchFilters/SearchFilters';
import { RentalAvailabilityMap } from '@/src/components/RentalMap/RentalAvailabilityMap';
import { timestampToMs } from '@/src/services/firebase/firestoreService';
import { SeoHead } from '@/src/components/SEO/SeoHead';
import { useSettings } from '@/src/contexts/SettingsContext';
import { getPropertyAvailability } from '@/src/utils/availability';

interface PropertiesPageProps {
  properties: Property[];
  loading: boolean;
  filters: SearchFilterState;
  onFiltersChange: (next: SearchFilterState) => void;
  favouriteIds: Set<string>;
  onToggleFavourite: (propertyId: string) => void;
  onViewProperty: (propertyId: string) => void;
}

const PAGE_SIZE = 9;

export function PropertiesPage({
  properties,
  loading,
  filters,
  onFiltersChange,
  favouriteIds,
  onToggleFavourite,
  onViewProperty,
}: PropertiesPageProps) {
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState<'list' | 'map'>('list');
  const [selectedMapPropertyId, setSelectedMapPropertyId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = filters.query.trim().toLowerCase();
    const minRent = filters.minRent ? Number(filters.minRent) : null;
    const maxRent = filters.maxRent ? Number(filters.maxRent) : null;
    const minBed = filters.bedrooms ? Number(filters.bedrooms) : null;
    const minBath = filters.bathrooms ? Number(filters.bathrooms) : null;

    const result = properties.filter((p) => {
      if (filters.category && filters.category !== 'all' && p.category !== filters.category) return false;
      if (filters.district && p.district.toLowerCase() !== filters.district.toLowerCase()) return false;
      if (filters.city && !p.city.toLowerCase().includes(filters.city.trim().toLowerCase())) return false;
      if (filters.locality && !p.locality.toLowerCase().includes(filters.locality.trim().toLowerCase())) return false;
      if (minRent !== null && p.monthlyRent < minRent) return false;
      if (maxRent !== null && p.monthlyRent > maxRent) return false;
      if (minBed !== null && p.bedrooms < minBed) return false;
      if (minBath !== null && p.bathrooms < minBath) return false;
      if (filters.furnishing && p.furnishing !== filters.furnishing) return false;
      if (filters.availableFrom && p.availableFrom && p.availableFrom > filters.availableFrom) return false;
      const availState = getPropertyAvailability(p);
      if (filters.availability !== 'all' && availState !== filters.availability) return false;
      if (q) {
        const hay = `${p.title} ${p.description} ${p.district} ${p.city} ${p.locality} ${p.category} ${p.propertyType}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (filters.sortBy === 'rent_asc') {
      result.sort((a, b) => a.monthlyRent - b.monthlyRent);
    } else if (filters.sortBy === 'rent_desc') {
      result.sort((a, b) => b.monthlyRent - a.monthlyRent);
    } else {
      result.sort((a, b) => {
        const aTop = a.isFeaturedTop ? 1 : 0;
        const bTop = b.isFeaturedTop ? 1 : 0;
        if (bTop !== aTop) return bTop - aTop;
        return timestampToMs(b.createdAt) - timestampToMs(a.createdAt);
      });
    }
    return result;
  }, [properties, filters]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleFilterUpdate = (next: SearchFilterState) => {
    setPage(1);
    onFiltersChange(next);
  };

  const { settings } = useSettings();
  const brand = settings.brandName || 'RentMySpace';

  const activeCategoryLabel =
    filters.category && filters.category !== 'all'
      ? `${filters.category.replace(/_/g, ' ')} Spaces`
      : 'Rental Spaces';
  const activeLocationLabel = filters.district
    ? `${filters.district}, Madhya Pradesh`
    : 'Madhya Pradesh';
  const seoTitle = `${activeCategoryLabel} for Rent in ${activeLocationLabel} | ${brand}`;
  const seoDescription = `Browse ${filtered.length} verified ${activeCategoryLabel.toLowerCase()} in ${activeLocationLabel}. Filter by rent budget, rooms, furnishing, and Available or Rented status on ${brand}.`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <SeoHead
        title={seoTitle}
        description={seoDescription}
        path="/properties"
        structuredData={{
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: seoTitle,
          description: seoDescription,
        }}
      />
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Browse Rental Properties in Madhya Pradesh
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 tabular-nums">
            Showing {filtered.length} verified {filtered.length === 1 ? 'listing' : 'listings'} (Top Featured spaces pinned first)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {/* List vs Map View Toggle */}
          <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-200/80 dark:bg-slate-800 border border-slate-300/70 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-all ${
                viewMode === 'list'
                  ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>List View</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold transition-all ${
                viewMode === 'map'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>Map View</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {([
              { id: 'all', label: 'All' },
              { id: 'available', label: 'Available' },
              { id: 'vacating_soon', label: 'Vacating Soon' },
              { id: 'rented', label: 'Booked' },
            ] as const).map((opt) => {
              const selected = filters.availability === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleFilterUpdate({ ...filters, availability: opt.id })}
                  className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-bold transition-all whitespace-nowrap active:scale-[0.97] ${
                    selected
                      ? opt.id === 'available'
                        ? 'ring-2 ring-emerald-600 border-emerald-600 bg-emerald-50 dark:bg-emerald-500/20 text-emerald-900 dark:text-emerald-200 shadow-sm'
                        : opt.id === 'vacating_soon'
                        ? 'ring-2 ring-amber-500 border-amber-500 bg-amber-50 dark:bg-amber-500/20 text-amber-950 dark:text-amber-200 shadow-sm'
                        : opt.id === 'rented'
                        ? 'ring-2 ring-rose-600 border-rose-600 bg-rose-50 dark:bg-rose-500/20 text-rose-900 dark:text-rose-200 shadow-sm'
                        : 'ring-2 ring-blue-600 border-blue-600 bg-blue-50 dark:bg-blue-500/20 text-blue-900 dark:text-blue-200 shadow-sm'
                      : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  {opt.id === 'available' && <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />}
                  {opt.id === 'vacating_soon' && <Clock className="w-3 h-3 text-amber-600 dark:text-amber-400" />}
                  {opt.id === 'rented' && <Lock className="w-3 h-3 text-rose-600 dark:text-rose-400" />}
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <ArrowUpDown className="w-4 h-4 text-slate-500 dark:text-slate-400" />
            <select
              value={filters.sortBy}
              onChange={(e) =>
                handleFilterUpdate({
                  ...filters,
                  sortBy: e.target.value as SearchFilterState['sortBy'],
                })
              }
              aria-label="Sort properties"
              className="px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-900 font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="newest">Sort: Featured & Newest</option>
              <option value="rent_asc">Rent: Low to High</option>
              <option value="rent_desc">Rent: High to Low</option>
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-3">
          <SearchFilters
            filters={filters}
            resultCount={filtered.length}
            onChange={handleFilterUpdate}
            onReset={() => handleFilterUpdate(INITIAL_FILTERS)}
          />
        </div>

        <div className="lg:col-span-9">
          {viewMode === 'map' ? (
            <RentalAvailabilityMap
              properties={filtered}
              selectedPropertyId={selectedMapPropertyId}
              activeDistrict={filters.district}
              onSelectProperty={(prop) => setSelectedMapPropertyId(prop?.propertyId ?? null)}
              onViewProperty={onViewProperty}
              onSelectDistrict={(district) => handleFilterUpdate({ ...filters, district })}
              heightClass="h-[560px]"
            />
          ) : loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
              {[1, 2, 3, 4, 5, 6].map((idx) => (
                <div key={idx} className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 h-80 animate-pulse" />
              ))}
            </div>
          ) : paginated.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center">
              <Building2 className="w-10 h-10 text-slate-400 mx-auto mb-3" />
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">No Matching Properties Found</h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 max-w-md mx-auto">
                Try clearing one or more filters or expanding your rent range across Madhya Pradesh.
              </p>
              <button
                type="button"
                onClick={() => handleFilterUpdate(INITIAL_FILTERS)}
                className="mt-5 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
              >
                Reset All Filters
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {paginated.map((prop) => (
                  <PropertyCard
                    key={prop.propertyId}
                    property={prop}
                    isFavourite={favouriteIds.has(prop.propertyId)}
                    onToggleFavourite={onToggleFavourite}
                    onViewDetails={onViewProperty}
                  />
                ))}
              </div>

              {totalPages > 1 && (
                <div className="mt-8 flex items-center justify-center gap-2">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <span className="text-xs font-medium text-slate-600 px-3 tabular-nums">
                    Page {safePage} of {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
