import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Heart,
  Lock,
  MapPin,
  RotateCcw,
  Search,
} from 'lucide-react';
import { Property, SearchFilterState } from '@/src/types';
import {
  DEFAULT_CATEGORIES,
  getCategoryFallbackImage,
  MP_DISTRICTS,
  resolvePropertyCoordinates,
} from '@/src/data/mpLocations';
import { INITIAL_FILTERS } from '@/src/components/SearchFilters/SearchFilters';
import { RentalAvailabilityMap } from '@/src/components/RentalMap/RentalAvailabilityMap';
import { SeoHead } from '@/src/components/SEO/SeoHead';
import { useLanguage } from '@/src/contexts/LanguageContext';
import { getAvailabilityMeta, getPropertyAvailability } from '@/src/utils/availability';

interface MapExplorerPageProps {
  properties: Property[];
  filters: SearchFilterState;
  onFiltersChange: (next: SearchFilterState) => void;
  favouriteIds: Set<string>;
  onToggleFavourite: (propertyId: string) => void;
  onViewProperty: (propertyId: string) => void;
}

export function MapExplorerPage({
  properties,
  filters,
  onFiltersChange,
  favouriteIds,
  onToggleFavourite,
  onViewProperty,
}: MapExplorerPageProps) {
  const { lang } = useLanguage();
  const [selectedPropertyId, setSelectedPropertyId] = useState<string | null>(null);

  // Filter by everything EXCEPT availability first so status counters reflect the selected city/category
  const baseFiltered = useMemo(() => {
    return properties.filter((p) => {
      if (filters.category && p.category !== filters.category) return false;
      if (filters.district && p.district !== filters.district) return false;
      if (filters.query) {
        const q = filters.query.toLowerCase();
        const hay = `${p.title} ${p.description} ${p.district} ${p.city} ${p.locality} ${p.propertyType}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      if (filters.minRent && p.monthlyRent < Number(filters.minRent)) return false;
      if (filters.maxRent && p.monthlyRent > Number(filters.maxRent)) return false;
      return true;
    });
  }, [properties, filters.category, filters.district, filters.query, filters.minRent, filters.maxRent]);

  const statusCounts = useMemo(() => {
    let available = 0;
    let vacatingSoon = 0;
    let rented = 0;
    for (const p of baseFiltered) {
      const s = getPropertyAvailability(p);
      if (s === 'available') available += 1;
      else if (s === 'vacating_soon') vacatingSoon += 1;
      else rented += 1;
    }
    return { total: baseFiltered.length, available, vacatingSoon, rented };
  }, [baseFiltered]);

  const visibleProperties = useMemo(() => {
    if (filters.availability === 'all') return baseFiltered;
    return baseFiltered.filter((p) => getPropertyAvailability(p) === filters.availability);
  }, [baseFiltered, filters.availability]);

  const hasActiveFilter = Boolean(
    filters.query ||
      filters.category ||
      filters.district ||
      filters.minRent ||
      filters.maxRent ||
      filters.availability !== 'all'
  );

  const handleSelectDistrict = (district: string) => {
    onFiltersChange({ ...filters, district });
    setSelectedPropertyId(null);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-5">
      <SeoHead
        title={
          lang === 'hi'
            ? 'लाइव रेंटल मैप — खाली, जल्द खाली व बुक प्रॉपर्टी | RentMySpace'
            : 'Live Rental Availability Map — Madhya Pradesh | RentMySpace'
        }
        description="Explore listed rooms, homes, shops, offices, and rental spaces across Madhya Pradesh on a live map with real-time Available, Vacating Soon, and Booked indicators."
      />

      {/* Page Header & Availability Quick Filter Strip */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 shadow-sm space-y-4 transition-colors">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-950 dark:text-white tracking-tight flex items-center gap-2">
              <MapPin className="w-6 h-6 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>
                {lang === 'hi'
                  ? 'लाइव रेंटल उपलब्धता मैप'
                  : 'Live Rental Availability Map'}
              </span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
              {lang === 'hi'
                ? 'शहर और मोहल्ले के हिसाब से देखें कि कौन सा रूम, मकान या दुकान खाली है, जल्द खाली होने वाला है या बुक है।'
                : 'Spot every listed room, home, shop, flat, and commercial space across Madhya Pradesh — color & icon coded by real-time occupancy.'}
            </p>
          </div>

          {/* 3-State Availability Filter Tabs */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onFiltersChange({ ...filters, availability: 'all' })}
              className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all tabular-nums ${
                filters.availability === 'all'
                  ? 'bg-slate-900 dark:bg-blue-600 text-white border-slate-900 dark:border-blue-500 shadow-sm'
                  : 'bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
              }`}
            >
              {lang === 'hi' ? 'सभी' : 'All'} ({statusCounts.total})
            </button>

            <button
              type="button"
              onClick={() => onFiltersChange({ ...filters, availability: 'available' })}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all tabular-nums ${
                filters.availability === 'available'
                  ? 'bg-emerald-600 text-white border-emerald-700 shadow-sm'
                  : 'bg-emerald-50 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border-emerald-200 dark:border-emerald-500/30 hover:bg-emerald-100'
              }`}
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>{lang === 'hi' ? 'खाली है' : 'Available'}</span>
              <span>({statusCounts.available})</span>
            </button>

            <button
              type="button"
              onClick={() => onFiltersChange({ ...filters, availability: 'vacating_soon' })}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all tabular-nums ${
                filters.availability === 'vacating_soon'
                  ? 'bg-amber-500 text-slate-950 border-amber-600 shadow-sm'
                  : 'bg-amber-50 dark:bg-amber-500/15 text-amber-900 dark:text-amber-300 border-amber-200 dark:border-amber-500/30 hover:bg-amber-100'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              <span>{lang === 'hi' ? 'जल्द खाली होगा' : 'Vacating Soon'}</span>
              <span>({statusCounts.vacatingSoon})</span>
            </button>

            <button
              type="button"
              onClick={() => onFiltersChange({ ...filters, availability: 'rented' })}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-all tabular-nums ${
                filters.availability === 'rented'
                  ? 'bg-rose-600 text-white border-rose-700 shadow-sm'
                  : 'bg-rose-50 dark:bg-rose-500/15 text-rose-800 dark:text-rose-300 border-rose-200 dark:border-rose-500/30 hover:bg-rose-100'
              }`}
            >
              <Lock className="w-3.5 h-3.5" />
              <span>{lang === 'hi' ? 'बुक है' : 'Booked'}</span>
              <span>({statusCounts.rented})</span>
            </button>
          </div>
        </div>

        {/* Filter Controls Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 pt-2 border-t border-slate-100 dark:border-slate-800">
          <div className="relative lg:col-span-5">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={filters.query}
              onChange={(e) => onFiltersChange({ ...filters, query: e.target.value })}
              placeholder={
                lang === 'hi'
                  ? 'एरिया, मोहल्ला, दुकान या रूम खोजें (जैसे लश्कर, विजय नगर)...'
                  : 'Search locality, area, room or shop (e.g. Lashkar, Vijay Nagar)...'
              }
              className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div className="lg:col-span-3">
            <select
              value={filters.district}
              onChange={(e) => handleSelectDistrict(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="">{lang === 'hi' ? 'सभी म.प्र. शहर / जिले' : 'All MP Cities / Districts'}</option>
              {MP_DISTRICTS.map((dist) => (
                <option key={dist} value={dist}>
                  {dist}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3">
            <select
              value={filters.category}
              onChange={(e) => onFiltersChange({ ...filters, category: e.target.value })}
              className="w-full px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
            >
              <option value="">{lang === 'hi' ? 'सभी श्रेणियां (कमरा, दुकान, घर)' : 'All Categories (Room, Shop, Home)'}</option>
              {DEFAULT_CATEGORIES.map((cat) => (
                <option key={cat.slug} value={cat.slug}>
                  {lang === 'hi' ? cat.nameHi : cat.nameEn}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-1 flex items-stretch">
            <button
              type="button"
              disabled={!hasActiveFilter}
              onClick={() => {
                onFiltersChange(INITIAL_FILTERS);
                setSelectedPropertyId(null);
              }}
              className="w-full inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-40 disabled:cursor-not-allowed"
              title="Reset filters"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="lg:hidden">{lang === 'hi' ? 'रीसेट' : 'Reset'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Split View: Map + Synchronized Listing Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Map Column */}
        <div className="lg:col-span-8">
          <RentalAvailabilityMap
            properties={visibleProperties}
            selectedPropertyId={selectedPropertyId}
            activeDistrict={filters.district}
            onSelectProperty={(prop) => setSelectedPropertyId(prop?.propertyId ?? null)}
            onViewProperty={onViewProperty}
            onSelectDistrict={handleSelectDistrict}
            heightClass="h-[520px] lg:h-[620px]"
          />
        </div>

        {/* Synchronized Sidebar Listing Column */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col lg:max-h-[722px]">
          <div className="px-4 py-3.5 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                {lang === 'hi' ? 'मैप पर लिस्टेड प्रॉपर्टी' : 'Spaces on Map'}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {visibleProperties.length}{' '}
                {lang === 'hi' ? 'परिणाम (पिन देखने के लिए क्लिक करें)' : 'results — click any card to locate pin'}
              </p>
            </div>
            {filters.district && (
              <span className="px-2.5 py-1 rounded-md bg-blue-50 dark:bg-blue-500/20 text-blue-700 dark:text-blue-300 text-[11px] font-bold">
                {filters.district}
              </span>
            )}
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 p-2 space-y-2">
            {visibleProperties.length === 0 ? (
              <div className="py-12 px-4 text-center space-y-2">
                <MapPin className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
                <p className="font-display text-sm font-bold text-slate-800 dark:text-slate-200">
                  {lang === 'hi' ? 'कोई प्रॉपर्टी नहीं मिली' : 'No matching spaces found'}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {lang === 'hi'
                    ? 'अन्य शहर या स्थिति (खाली / जल्द खाली / बुक) चुनकर देखें।'
                    : 'Try switching city, category, or status filter.'}
                </p>
              </div>
            ) : (
              visibleProperties.map((property) => {
                const meta = getAvailabilityMeta(property, lang);
                const resolved = resolvePropertyCoordinates(property);
                const isSelected = selectedPropertyId === property.propertyId;
                const isFav = favouriteIds.has(property.propertyId);
                const thumb =
                  property.coverImageUrl ||
                  property.galleryUrls?.[0] ||
                  getCategoryFallbackImage(property.category);

                return (
                  <div
                    key={property.propertyId}
                    onClick={() => setSelectedPropertyId(property.propertyId)}
                    className={`rounded-xl border p-3 transition-all cursor-pointer active:scale-[0.99] ${
                      isSelected
                        ? 'bg-blue-50/70 dark:bg-blue-500/15 border-blue-400 dark:border-blue-500 ring-2 ring-blue-500/20'
                        : 'bg-white dark:bg-slate-950/70 border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-500/50 hover:bg-slate-50/70 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <div className="flex gap-3">
                      <img
                        src={thumb}
                        alt={property.title}
                        className="w-20 h-20 rounded-lg object-cover bg-slate-100 dark:bg-slate-800 shrink-0"
                        loading="lazy"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-start justify-between gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${meta.badgeClass}`}
                          >
                            {meta.state === 'available' && <CheckCircle2 className="w-3 h-3" />}
                            {meta.state === 'vacating_soon' && <Clock className="w-3 h-3" />}
                            {meta.state === 'rented' && <Lock className="w-3 h-3" />}
                            <span>{meta.label}</span>
                          </span>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onToggleFavourite(property.propertyId);
                            }}
                            aria-label="Save favourite"
                            className="p-1 rounded-md text-slate-400 hover:text-rose-600 transition-colors"
                          >
                            <Heart
                              className={`w-3.5 h-3.5 ${
                                isFav ? 'fill-rose-500 text-rose-500' : ''
                              }`}
                            />
                          </button>
                        </div>

                        <h3 className="font-display text-xs font-bold text-slate-900 dark:text-white line-clamp-1">
                          {property.title}
                        </h3>

                        <p className="text-[11px] text-slate-600 dark:text-slate-400 flex items-center gap-1 line-clamp-1">
                          <MapPin className="w-3 h-3 text-blue-600 dark:text-blue-400 shrink-0" />
                          <span>
                            {property.locality}, {property.district}
                          </span>
                        </p>

                        <div className="flex items-center justify-between pt-1">
                          <div className="flex items-baseline gap-1">
                            <span className="font-mono text-sm font-extrabold text-slate-950 dark:text-white">
                              ₹{property.monthlyRent.toLocaleString('en-IN')}
                            </span>
                            <span className="text-[10px] text-slate-500 dark:text-slate-400">/mo</span>
                          </div>

                          <span className="text-[10px] text-slate-500 dark:text-slate-400">
                            {resolved.isExactPin
                              ? lang === 'hi'
                                ? 'सटीक पिन'
                                : 'Exact Pin'
                              : lang === 'hi'
                              ? 'एरिया पिन'
                              : 'Area Pin'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-2.5 pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                      <span className="text-[10px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                        {property.category.replace('_', ' ')}
                        {property.areaSqFt > 0 ? ` • ${property.areaSqFt} sq.ft` : ''}
                      </span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onViewProperty(property.propertyId);
                        }}
                        className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:text-blue-800 dark:hover:text-blue-300"
                      >
                        <span>{lang === 'hi' ? 'विवरण देखें' : 'View Details'}</span>
                        <ArrowRight className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
