import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookmarkPlus,
  Clock,
  Filter,
  Flame,
  MapPin,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Trash2,
  TrendingUp,
  X,
} from 'lucide-react';
import { SearchFilterState } from '@/src/types';
import { MP_DISTRICTS } from '@/src/data/mpLocations';
import { useSettings } from '@/src/contexts/SettingsContext';
import { useLanguage } from '@/src/contexts/LanguageContext';

interface SearchFiltersProps {
  filters: SearchFilterState;
  resultCount?: number;
  onChange: (next: SearchFilterState) => void;
  onReset: () => void;
}

export interface SearchHistoryEntry {
  id: string;
  label: string;
  filters: SearchFilterState;
  savedAt: number;
  hitCount?: number;
}

interface PopularSearchTally {
  signature: string;
  label: string;
  filters: SearchFilterState;
  count: number;
  lastSearchedAt: number;
}

const SEARCH_HISTORY_STORAGE_KEY = 'rentmyspace_property_search_history_v1';
const POPULAR_SEARCHES_STORAGE_KEY = 'rentmyspace_popular_searches_v1';
const MAX_HISTORY_ITEMS = 6;
const MAX_POPULAR_ITEMS = 6;

export const INITIAL_FILTERS: SearchFilterState = {
  query: '',
  category: 'all',
  district: '',
  city: '',
  locality: '',
  minRent: '',
  maxRent: '',
  bedrooms: '',
  bathrooms: '',
  furnishing: '',
  availableFrom: '',
  availability: 'all',
  sortBy: 'newest',
};

function normalizeFiltersSignature(f: SearchFilterState): string {
  return JSON.stringify({
    query: f.query.trim().toLowerCase(),
    category: f.category || 'all',
    district: f.district || '',
    city: f.city.trim().toLowerCase(),
    locality: f.locality.trim().toLowerCase(),
    minRent: f.minRent.trim(),
    maxRent: f.maxRent.trim(),
    bedrooms: f.bedrooms || '',
    bathrooms: f.bathrooms || '',
    furnishing: f.furnishing || '',
    availableFrom: f.availableFrom || '',
    availability: f.availability || 'all',
  });
}

export function hasActiveSearchCriteria(f: SearchFilterState): boolean {
  return Boolean(
    f.query.trim() ||
      (f.category && f.category !== 'all') ||
      f.district ||
      f.city.trim() ||
      f.locality.trim() ||
      f.minRent.trim() ||
      f.maxRent.trim() ||
      f.bedrooms ||
      f.bathrooms ||
      f.furnishing ||
      f.availableFrom ||
      (f.availability && f.availability !== 'all')
  );
}

export function formatSearchHistoryLabel(f: SearchFilterState): string {
  const parts: string[] = [];
  if (f.category && f.category !== 'all') {
    parts.push(
      f.category
        .replace(/_/g, ' ')
        .replace(/\b\w/g, (ch) => ch.toUpperCase())
    );
  }
  const locationParts = [f.locality.trim(), f.city.trim(), f.district].filter(Boolean);
  if (locationParts.length > 0) {
    parts.push(locationParts.join(', '));
  }
  if (f.query.trim()) {
    parts.push(`"${f.query.trim()}"`);
  }
  if (f.minRent.trim() || f.maxRent.trim()) {
    const min = f.minRent.trim() ? `₹${Number(f.minRent).toLocaleString('en-IN')}` : '₹0';
    const max = f.maxRent.trim() ? `₹${Number(f.maxRent).toLocaleString('en-IN')}` : 'Any';
    parts.push(`${min}–${max}`);
  }
  if (f.bedrooms) parts.push(`${f.bedrooms}+ Bed`);
  if (f.bathrooms) parts.push(`${f.bathrooms}+ Bath`);
  if (f.furnishing) parts.push(f.furnishing.replace(/_/g, ' '));
  if (f.availability && f.availability !== 'all') {
    parts.push(
      f.availability === 'available'
        ? 'Available'
        : f.availability === 'vacating_soon'
        ? 'Vacating Soon'
        : 'Booked'
    );
  }
  if (f.availableFrom) parts.push(`From ${f.availableFrom}`);

  return parts.length > 0 ? parts.join(' · ') : 'All MP Properties';
}

export function loadSearchHistory(): SearchHistoryEntry[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(SEARCH_HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item): item is SearchHistoryEntry =>
          Boolean(item && typeof item.id === 'string' && item.filters && typeof item.label === 'string')
      )
      .slice(0, MAX_HISTORY_ITEMS);
  } catch {
    return [];
  }
}

function writeSearchHistory(entries: SearchHistoryEntry[]): SearchHistoryEntry[] {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SEARCH_HISTORY_STORAGE_KEY, JSON.stringify(entries));
    } catch {
      // Ignore storage quota or private-mode errors
    }
  }
  return entries;
}

function loadPopularTally(): PopularSearchTally[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(POPULAR_SEARCHES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is PopularSearchTally =>
        Boolean(item && typeof item.signature === 'string' && item.filters && typeof item.count === 'number')
    );
  } catch {
    return [];
  }
}

function writePopularTally(entries: PopularSearchTally[]): PopularSearchTally[] {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(POPULAR_SEARCHES_STORAGE_KEY, JSON.stringify(entries));
    } catch {
      // Ignore storage errors
    }
  }
  return entries;
}

function derivePopularLabel(f: SearchFilterState): string {
  if (f.query.trim()) return f.query.trim();
  const loc = [f.locality.trim(), f.city.trim(), f.district].filter(Boolean)[0];
  if (loc && f.category && f.category !== 'all') {
    const cat = f.category.replace(/_/g, ' ').replace(/\b\w/g, (ch) => ch.toUpperCase());
    return `${cat} · ${loc}`;
  }
  if (loc) return loc;
  return formatSearchHistoryLabel(f);
}

export function recordPopularSearchSuccess(filters: SearchFilterState): PopularSearchTally[] {
  const existing = loadPopularTally();
  if (!hasActiveSearchCriteria(filters)) return existing;

  const signature = normalizeFiltersSignature(filters);
  const match = existing.find((item) => item.signature === signature);
  let next: PopularSearchTally[];

  if (match) {
    next = existing.map((item) =>
      item.signature === signature
        ? {
            ...item,
            count: item.count + 1,
            lastSearchedAt: Date.now(),
          }
        : item
    );
  } else {
    next = [
      ...existing,
      {
        signature,
        label: derivePopularLabel(filters),
        filters: { ...INITIAL_FILTERS, ...filters },
        count: 1,
        lastSearchedAt: Date.now(),
      },
    ];
  }

  next.sort((a, b) => {
    if (b.count !== a.count) return b.count - a.count;
    return b.lastSearchedAt - a.lastSearchedAt;
  });

  return writePopularTally(next.slice(0, 12));
}

export function saveSearchHistoryEntry(
  filters: SearchFilterState,
  wasSuccessful = true
): SearchHistoryEntry[] {
  const existing = loadSearchHistory();
  if (!hasActiveSearchCriteria(filters)) return existing;

  const sig = normalizeFiltersSignature(filters);
  const prevMatch = existing.find(
    (entry) => normalizeFiltersSignature(entry.filters) === sig
  );
  const filteredExisting = existing.filter(
    (entry) => normalizeFiltersSignature(entry.filters) !== sig
  );

  const nextEntry: SearchHistoryEntry = {
    id: `sh_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    label: formatSearchHistoryLabel(filters),
    filters: { ...INITIAL_FILTERS, ...filters },
    savedAt: Date.now(),
    hitCount: (prevMatch?.hitCount || 0) + (wasSuccessful ? 1 : 0),
  };

  if (wasSuccessful) {
    recordPopularSearchSuccess(filters);
  }

  return writeSearchHistory([nextEntry, ...filteredExisting].slice(0, MAX_HISTORY_ITEMS));
}

export function removeSearchHistoryEntry(id: string): SearchHistoryEntry[] {
  const next = loadSearchHistory().filter((entry) => entry.id !== id);
  return writeSearchHistory(next);
}

export function clearSearchHistory(): SearchHistoryEntry[] {
  return writeSearchHistory([]);
}

export function SearchFilters({
  filters,
  resultCount,
  onChange,
  onReset,
}: SearchFiltersProps) {
  const { categories, locations } = useSettings();
  const { lang } = useLanguage();
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [history, setHistory] = useState<SearchHistoryEntry[]>(() => loadSearchHistory());
  const [popularTally, setPopularTally] = useState<PopularSearchTally[]>(() => loadPopularTally());
  const skipNextDebounceRef = useRef(false);

  const currentSignature = normalizeFiltersSignature(filters);
  const isFilterActive = hasActiveSearchCriteria(filters);
  const isSuccessfulSearch = resultCount === undefined || resultCount > 0;

  // Sync when component mounts
  useEffect(() => {
    setHistory(loadSearchHistory());
    setPopularTally(loadPopularTally());
  }, []);

  // Automatically record successful searches to localStorage after user settles on filters
  useEffect(() => {
    if (skipNextDebounceRef.current) {
      skipNextDebounceRef.current = false;
      return;
    }
    if (!hasActiveSearchCriteria(filters)) return;
    if (resultCount !== undefined && resultCount <= 0) return;

    const timer = window.setTimeout(() => {
      const updatedHistory = saveSearchHistoryEntry(filters, true);
      setHistory(updatedHistory);
      setPopularTally(loadPopularTally());
    }, 900);

    return () => window.clearTimeout(timer);
  }, [filters, resultCount]);

  // Combine successful search frequency entries with top-demand MP areas
  const popularSuggestions = useMemo(() => {
    const seenSigs = new Set<string>();
    const combined: Array<{
      key: string;
      label: string;
      filters: SearchFilterState;
      count: number;
      source: 'trending' | 'location';
    }> = [];

    // 1. Real trending queries from successful search tally
    const sortedTally = [...popularTally].sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return b.lastSearchedAt - a.lastSearchedAt;
    });

    for (const item of sortedTally) {
      if (seenSigs.has(item.signature)) continue;
      seenSigs.add(item.signature);
      combined.push({
        key: `pop_${item.signature}`,
        label: item.label,
        filters: item.filters,
        count: item.count,
        source: 'trending',
      });
    }

    // 2. Fallback/enrich from successful history entries if any weren't tallied yet
    for (const h of history) {
      const sig = normalizeFiltersSignature(h.filters);
      if (seenSigs.has(sig)) continue;
      seenSigs.add(sig);
      combined.push({
        key: `hist_pop_${h.id}`,
        label: derivePopularLabel(h.filters),
        filters: h.filters,
        count: h.hitCount || 1,
        source: 'trending',
      });
    }

    // 3. Top demand Madhya Pradesh hubs so users always discover high-demand areas
    const popularHubs = locations.filter((l) => l.isPopular);
    const fallbackDistricts =
      popularHubs.length > 0
        ? popularHubs.map((l) => l.district)
        : ['Gwalior', 'Bhopal', 'Indore', 'Jabalpur', 'Ujjain', 'Sagar'];

    for (const dist of fallbackDistricts) {
      const hubFilters: SearchFilterState = { ...INITIAL_FILTERS, district: dist };
      const sig = normalizeFiltersSignature(hubFilters);
      if (seenSigs.has(sig)) continue;
      seenSigs.add(sig);
      combined.push({
        key: `hub_${dist}`,
        label: dist,
        filters: hubFilters,
        count: 0,
        source: 'location',
      });
    }

    return combined.slice(0, MAX_POPULAR_ITEMS);
  }, [popularTally, history, locations]);

  const update = (key: keyof SearchFilterState, value: string) => {
    onChange({ ...filters, [key]: value });
  };

  const handleSaveCurrentSearch = () => {
    if (!isFilterActive) return;
    setHistory(saveSearchHistoryEntry(filters, isSuccessfulSearch));
    setPopularTally(loadPopularTally());
  };

  const handleApplyHistoryItem = (entry: SearchHistoryEntry) => {
    skipNextDebounceRef.current = true;
    const promoted = saveSearchHistoryEntry(entry.filters, true);
    setHistory(promoted);
    setPopularTally(loadPopularTally());
    onChange({ ...INITIAL_FILTERS, ...entry.filters });
    setMobileDrawerOpen(false);
  };

  const handleApplyPopularItem = (itemFilters: SearchFilterState) => {
    skipNextDebounceRef.current = true;
    const updated = saveSearchHistoryEntry(itemFilters, true);
    setHistory(updated);
    setPopularTally(loadPopularTally());
    onChange({ ...INITIAL_FILTERS, ...itemFilters });
    setMobileDrawerOpen(false);
  };

  const handleRemoveHistoryItem = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setHistory(removeSearchHistoryEntry(id));
  };

  const handleClearAllHistory = () => {
    setHistory(clearSearchHistory());
  };

  const renderPopularSearchesSection = () => (
    <div className="pb-4 mb-4 border-b border-slate-100 dark:border-slate-800">
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
          <TrendingUp className="w-3.5 h-3.5 text-amber-500 shrink-0" />
          <span>{lang === 'hi' ? 'लोकप्रिय खोज (Popular Searches)' : 'Popular Searches'}</span>
        </span>
        <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-1.5 py-0.5 rounded">
          {lang === 'hi' ? 'टॉप डिमांड' : 'Top Demand'}
        </span>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {popularSuggestions.map((item) => {
          const isCurrent = normalizeFiltersSignature(item.filters) === currentSignature;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => handleApplyPopularItem(item.filters)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] transition-all active:scale-95 max-w-full ${
                isCurrent
                  ? 'bg-blue-600 border-blue-700 text-white font-bold shadow-sm'
                  : 'bg-white dark:bg-slate-800/80 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-semibold hover:border-blue-400 dark:hover:border-blue-500 hover:bg-blue-50/50 dark:hover:bg-blue-950/40'
              }`}
            >
              {item.source === 'trending' && item.count > 1 ? (
                <Flame
                  className={`w-3 h-3 shrink-0 ${
                    isCurrent ? 'text-amber-300' : 'text-amber-500'
                  }`}
                />
              ) : (
                <MapPin
                  className={`w-3 h-3 shrink-0 ${
                    isCurrent ? 'text-white' : 'text-blue-600 dark:text-blue-400'
                  }`}
                />
              )}
              <span className="truncate max-w-[140px]">{item.label}</span>
              {item.count > 1 && (
                <span
                  className={`text-[10px] font-bold px-1 rounded tabular-nums ${
                    isCurrent
                      ? 'bg-white/20 text-white'
                      : 'bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200'
                  }`}
                >
                  {item.count}x
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );

  const renderHistorySection = () => (
    <div className="pb-4 mb-4 border-b border-slate-100 dark:border-slate-800">
      <div className="flex items-center justify-between gap-2 mb-2">
        <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
          <span>{lang === 'hi' ? 'हाल की खोज (Search History)' : 'Recent Searches'}</span>
        </span>
        <div className="flex items-center gap-2">
          {isFilterActive && (
            <button
              type="button"
              onClick={handleSaveCurrentSearch}
              title={lang === 'hi' ? 'वर्तमान खोज सेव करें' : 'Save current search'}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700"
            >
              <BookmarkPlus className="w-3 h-3" />
              <span>{lang === 'hi' ? 'सेव' : 'Save'}</span>
            </button>
          )}
          {history.length > 0 && (
            <button
              type="button"
              onClick={handleClearAllHistory}
              title={lang === 'hi' ? 'सभी हिस्ट्री हटाएं' : 'Clear search history'}
              className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:text-rose-600"
            >
              <Trash2 className="w-3 h-3" />
              <span>{lang === 'hi' ? 'साफ़ करें' : 'Clear'}</span>
            </button>
          )}
        </div>
      </div>

      {history.length === 0 ? (
        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
          {lang === 'hi'
            ? 'आपकी पिछली सफल प्रॉपर्टी खोज यहाँ सेव होंगी ताकि आप एक क्लिक में दोबारा खोज सकें।'
            : 'Successful property searches are saved locally for 1-click re-run.'}
        </p>
      ) : (
        <div className="space-y-1.5">
          {history.map((entry) => {
            const isCurrent = normalizeFiltersSignature(entry.filters) === currentSignature;
            return (
              <div
                key={entry.id}
                onClick={() => handleApplyHistoryItem(entry)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleApplyHistoryItem(entry);
                  }
                }}
                className={`group flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg border text-xs cursor-pointer transition-all ${
                  isCurrent
                    ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-600 text-blue-900 dark:text-blue-200 font-bold ring-1 ring-blue-600'
                    : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-blue-50/50 dark:hover:bg-blue-950/40 hover:border-blue-300 dark:hover:border-blue-500 font-medium'
                }`}
              >
                <span className="truncate leading-snug" title={entry.label}>
                  {entry.label}
                </span>
                <button
                  type="button"
                  onClick={(e) => handleRemoveHistoryItem(e, entry.id)}
                  aria-label="Remove search from history"
                  className="p-0.5 rounded text-slate-400 hover:text-rose-600 hover:bg-white dark:hover:bg-slate-900 shrink-0"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  const inputCls =
    'w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600';

  const renderFilterFields = () => (
    <div className="space-y-4">
      {renderPopularSearchesSection()}
      {renderHistorySection()}

      <div>
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Occupancy Status</label>
        <div className="grid grid-cols-2 gap-1.5">
          {([
            { id: 'all', label: 'All' },
            { id: 'available', label: 'Available' },
            { id: 'vacating_soon', label: 'Vacating Soon' },
            { id: 'rented', label: 'Booked' },
          ] as const).map((opt) => {
            const active = filters.availability === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => update('availability', opt.id)}
                className={`py-2 px-2 rounded-lg border text-xs font-bold transition-all active:scale-95 whitespace-nowrap ${
                  active
                    ? 'ring-2 ring-blue-600 border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-900 dark:text-blue-200 shadow-sm'
                    : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Search Keywords / Locality</label>
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={filters.query}
            onChange={(e) => update('query', e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleSaveCurrentSearch();
              }
            }}
            placeholder="Morar, MP Nagar, Vijay Nagar..."
            list="mp-district-suggestions"
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
          <datalist id="mp-district-suggestions">
            {MP_DISTRICTS.map((d) => (
              <option key={d} value={d} />
            ))}
          </datalist>
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Property Category</label>
        <select
          value={filters.category}
          onChange={(e) => update('category', e.target.value)}
          className={inputCls}
        >
          <option value="all">All Categories</option>
          {categories.map((cat) => (
            <option key={cat.categoryId} value={cat.slug}>
              {lang === 'hi' ? cat.nameHi : cat.nameEn}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">District (Madhya Pradesh)</label>
        <select
          value={filters.district}
          onChange={(e) => update('district', e.target.value)}
          className={inputCls}
        >
          <option value="">All MP Districts</option>
          {MP_DISTRICTS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">City</label>
          <input
            type="text"
            value={filters.city}
            onChange={(e) => update('city', e.target.value)}
            placeholder="e.g. Gwalior"
            className={inputCls}
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Locality</label>
          <input
            type="text"
            value={filters.locality}
            onChange={(e) => update('locality', e.target.value)}
            placeholder="e.g. City Centre"
            className={inputCls}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Min Rent (₹)</label>
          <input
            type="number"
            min={0}
            value={filters.minRent}
            onChange={(e) => update('minRent', e.target.value)}
            placeholder="2000"
            className={`${inputCls} tabular-nums`}
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Max Rent (₹)</label>
          <input
            type="number"
            min={0}
            value={filters.maxRent}
            onChange={(e) => update('maxRent', e.target.value)}
            placeholder="50000"
            className={`${inputCls} tabular-nums`}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Bedrooms (Min)</label>
          <select
            value={filters.bedrooms}
            onChange={(e) => update('bedrooms', e.target.value)}
            className={inputCls}
          >
            <option value="">Any</option>
            <option value="1">1+ Bed</option>
            <option value="2">2+ Beds</option>
            <option value="3">3+ Beds</option>
            <option value="4">4+ Beds</option>
          </select>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Bathrooms (Min)</label>
          <select
            value={filters.bathrooms}
            onChange={(e) => update('bathrooms', e.target.value)}
            className={inputCls}
          >
            <option value="">Any</option>
            <option value="1">1+ Bath</option>
            <option value="2">2+ Baths</option>
            <option value="3">3+ Baths</option>
          </select>
        </div>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Furnishing Status</label>
        <select
          value={filters.furnishing}
          onChange={(e) => update('furnishing', e.target.value)}
          className={inputCls}
        >
          <option value="">Any Furnishing</option>
          <option value="unfurnished">Unfurnished</option>
          <option value="semi_furnished">Semi-Furnished</option>
          <option value="fully_furnished">Fully Furnished</option>
        </select>
      </div>

      <div>
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">Available By Date</label>
        <input
          type="date"
          value={filters.availableFrom}
          onChange={(e) => update('availableFrom', e.target.value)}
          className={inputCls}
        />
      </div>

      <button
        type="button"
        onClick={onReset}
        className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 active:scale-[0.98] transition-all"
      >
        <RotateCcw className="w-3.5 h-3.5" />
        Clear All Filters
      </button>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sticky top-20">
        <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
          <h2 className="font-display text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <SlidersHorizontal className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            Search Filters
          </h2>
        </div>
        {renderFilterFields()}
      </aside>

      {/* Mobile Trigger + Quick Strips */}
      <div className="lg:hidden mb-4 space-y-2.5">
        <button
          type="button"
          onClick={() => setMobileDrawerOpen(true)}
          className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-sm font-semibold text-slate-800 dark:text-slate-100 shadow-sm active:scale-[0.98] transition-all"
        >
          <Filter className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          Filter Properties {history.length > 0 ? `(${history.length} recent)` : ''}
        </button>

        {popularSuggestions.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 dark:text-amber-300 shrink-0">
              <TrendingUp className="w-3 h-3 text-amber-500" />
              Popular:
            </span>
            {popularSuggestions.map((item) => {
              const isCurrent = normalizeFiltersSignature(item.filters) === currentSignature;
              return (
                <button
                  key={`mob_${item.key}`}
                  type="button"
                  onClick={() => handleApplyPopularItem(item.filters)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border text-[11px] whitespace-nowrap shrink-0 transition-all active:scale-95 ${
                    isCurrent
                      ? 'bg-blue-600 border-blue-700 text-white font-bold'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 font-semibold'
                  }`}
                >
                  <span className="max-w-[150px] truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {history.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 dark:text-slate-400 shrink-0">
              <Clock className="w-3 h-3 text-blue-600 dark:text-blue-400" />
              Recent:
            </span>
            {history.map((entry) => {
              const isCurrent = normalizeFiltersSignature(entry.filters) === currentSignature;
              return (
                <button
                  key={entry.id}
                  type="button"
                  onClick={() => handleApplyHistoryItem(entry)}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] whitespace-nowrap shrink-0 transition-all active:scale-95 ${
                    isCurrent
                      ? 'bg-blue-50 dark:bg-blue-950/60 border-blue-600 text-blue-900 dark:text-blue-200 font-bold'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 font-medium'
                  }`}
                >
                  <span className="max-w-[180px] truncate">{entry.label}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Mobile Filter Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/60" onClick={() => setMobileDrawerOpen(false)} />
          <div className="relative z-10 w-80 max-w-[85vw] bg-white dark:bg-slate-900 h-full overflow-y-auto p-5 shadow-xl border-r border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between pb-3 mb-4 border-b border-slate-200 dark:border-slate-800">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">Filter Properties</h2>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderFilterFields()}
            <button
              type="button"
              onClick={() => {
                handleSaveCurrentSearch();
                setMobileDrawerOpen(false);
              }}
              className="mt-4 w-full py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
            >
              Apply Filters
            </button>
          </div>
        </div>
      )}
    </>
  );
}
