import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowRight,
  Bike,
  Building2,
  CheckCircle2,
  ChevronDown,
  Clock,
  CreditCard,
  Handshake,
  Headphones,
  Home,
  KeyRound,
  Lightbulb,
  Lock,
  MapPin,
  Package,
  Search,
  ShieldCheck,
  Sparkles,
  UploadCloud,
  Users,
  Video,
  Wrench,
  Zap,
} from 'lucide-react';
import { Property, SearchFilterState } from '@/src/types';
import { useLanguage } from '@/src/contexts/LanguageContext';
import { useSettings } from '@/src/contexts/SettingsContext';
import { MP_DISTRICTS } from '@/src/data/mpLocations';
import { HERO_HOME_FOR_RENT_IMAGE, resolveCategoryPhoto } from '@/src/data/mediaAssets';
import { PropertyCard } from '@/src/components/PropertyCard/PropertyCard';
import { INITIAL_FILTERS } from '@/src/components/SearchFilters/SearchFilters';
import { VideoManualSection } from '@/src/components/VideoManual/VideoManualSection';
import { SeoHead } from '@/src/components/SEO/SeoHead';
import { getPropertyAvailability } from '@/src/utils/availability';

interface HomePageProps {
  properties: Property[];
  loadingProperties: boolean;
  favouriteIds: Set<string>;
  onToggleFavourite: (propertyId: string) => void;
  onViewProperty: (propertyId: string) => void;
  onSearchSubmit: (filters: Partial<SearchFilterState>) => void;
  onOpenMap?: (filters?: Partial<SearchFilterState>) => void;
  onPostPropertyClick: () => void;
  onOpenAssistedModal: () => void;
  onNavigatePrivacy: () => void;
  onOpenItems?: (openListForm?: boolean) => void;
  onOpenSuggestion?: () => void;
}

const FAQS = [
  {
    q: 'How do property owners list a space on RentMySpace?',
    a: 'Sign in with Google, choose the Property Owner account type, complete the 5-step property form with up to 15 photos, select a listing subscription plan (Starter, Standard, or Premium), and submit for admin verification.',
  },
  {
    q: 'Which cities and districts in Madhya Pradesh are supported?',
    a: 'All districts across Madhya Pradesh are supported, including Gwalior, Bhopal, Indore, Jabalpur, Ujjain, Sagar, Rewa, Morena, Shivpuri, Satna, Ratlam, and Dewas.',
  },
  {
    q: 'How are owner phone numbers protected?',
    a: 'Personal contact details are stored in a private database collection. Tenants contact owners through in-app Enquiries and Direct Messaging, and WhatsApp links are only shared if the owner opts in.',
  },
  {
    q: 'How are listing subscriptions billed?',
    a: 'Subscriptions are billed in INR via Razorpay supporting UPI, Debit/Credit Cards, Net Banking, and Wallets with server-side signature verification and downloadable receipts.',
  },
];

export function HomePage({
  properties,
  loadingProperties,
  favouriteIds,
  onToggleFavourite,
  onViewProperty,
  onSearchSubmit,
  onOpenMap,
  onPostPropertyClick,
  onOpenAssistedModal,
  onNavigatePrivacy,
  onOpenItems,
  onOpenSuggestion,
}: HomePageProps) {
  const { lang, t } = useLanguage();
  const { categories, locations, settings } = useSettings();

  const [category, setCategory] = useState('all');
  const [locationQuery, setLocationQuery] = useState('');
  const [minRent, setMinRent] = useState('');
  const [maxRent, setMaxRent] = useState('');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);

  const occupancySummary = useMemo(() => {
    let available = 0;
    let vacatingSoon = 0;
    let rented = 0;
    for (const p of properties) {
      const s = getPropertyAvailability(p);
      if (s === 'available') available += 1;
      else if (s === 'vacating_soon') vacatingSoon += 1;
      else rented += 1;
    }
    return { available, vacatingSoon, rented };
  }, [properties]);

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchSubmit({
      ...INITIAL_FILTERS,
      category,
      query: locationQuery.trim(),
      minRent,
      maxRent,
    });
  };

  const featuredList = properties.slice(0, 3);
  const recentList = properties.slice(0, 6);
  const visibleCategories = categories.slice(0, 10);

  const brand = settings.brandName || 'RentMySpace';
  const homeTitle = `${brand} – Rent Rooms, Shops, Homes & Items in MP`;
  const homeDescription =
    'Find and list rooms, PG hostels, shops, houses, flats, offices, warehouses, cycles, bikes, and tools across Madhya Pradesh with direct owner contact.';

  return (
    <div className="bg-transparent transition-colors">
      <SeoHead
        title={homeTitle}
        description={homeDescription}
        ogTitle={`${brand} — Rent Your Space, Find Your Perfect Space`}
        ogDescription={homeDescription}
        imageUrl={HERO_HOME_FOR_RENT_IMAGE}
        path="/"
        structuredData={{
          '@context': 'https://schema.org',
          '@type': 'WebApplication',
          name: brand,
          applicationCategory: 'BusinessApplication',
          operatingSystem: 'All',
          description: homeDescription,
          areaServed: {
            '@type': 'State',
            name: 'Madhya Pradesh',
          },
        }}
      />
      {/* HERO SECTION */}
      <section className="relative bg-[#0B2447] text-white overflow-hidden">
        <img
          src={HERO_HOME_FOR_RENT_IMAGE}
          alt="Modern residential house available for rent in Madhya Pradesh"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-35 pointer-events-none"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#091D3A]/95 via-[#0F2C59]/90 to-[#0B2447]/75" />

        <div className="relative max-w-7xl mx-auto px-3.5 sm:px-6 py-8 sm:py-12 lg:py-14">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 items-start">
            <div className="lg:col-span-7 min-w-0">
              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                className="text-[11px] sm:text-xs font-semibold uppercase tracking-wider text-amber-300 mb-2.5 sm:mb-3"
              >
                {settings.cityFocus || 'Madhya Pradesh'} Rental Marketplace
              </motion.p>

              {/* Animated Hero Headline */}
              <h1
                key={`hero-title-${lang}`}
                className="font-display text-2xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight leading-[1.15] [text-wrap:balance]"
              >
                <span className="inline">
                  {t('heroTitleTop')
                    .split(' ')
                    .map((word, idx) => (
                      <motion.span
                        key={`top-${idx}-${word}`}
                        initial={{ opacity: 0, y: 20, filter: 'blur(6px)' }}
                        animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                        transition={{
                          duration: 0.52,
                          delay: 0.08 + idx * 0.08,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        className="inline-block mr-[0.26em] text-white"
                      >
                        {word}
                      </motion.span>
                    ))}
                </span>{' '}
                <span className="inline">
                  {t('heroTitleHighlight')
                    .split(' ')
                    .map((word, idx) => (
                      <motion.span
                        key={`hl-${idx}-${word}`}
                        initial={{ opacity: 0, y: 24, scale: 0.96, filter: 'blur(6px)' }}
                        animate={{ opacity: 1, y: 0, scale: 1, filter: 'blur(0px)' }}
                        transition={{
                          duration: 0.56,
                          delay: 0.36 + idx * 0.085,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        className="inline-block mr-[0.26em] hero-accent-shimmer"
                      >
                        {word}
                      </motion.span>
                    ))}
                </span>
              </h1>

              <motion.p
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.5, delay: 0.55, ease: [0.16, 1, 0.3, 1] }}
                className="mt-4 text-base sm:text-lg text-slate-200 max-w-2xl leading-relaxed"
              >
                {lang === 'hi' ? settings.taglineHi || t('heroSubtitle') : settings.taglineEn || t('heroSubtitle')}
              </motion.p>

              {/* Trust Highlights */}
              <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-sm font-medium text-slate-100">
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  {t('trustSafe')}
                </span>
                <span className="inline-flex items-center gap-2">
                  <Zap className="w-4 h-4 text-amber-400 shrink-0" />
                  {t('trustBooking')}
                </span>
                <span className="inline-flex items-center gap-2">
                  <Users className="w-4 h-4 text-sky-300 shrink-0" />
                  {t('trustContact')}
                </span>
              </div>

              {/* Search Bar Card — clean 12-col layout with dark mode support */}
              <form
                onSubmit={handleHeroSearch}
                className="mt-7 bg-white dark:bg-slate-900 rounded-2xl p-3 shadow-xl border border-slate-200/80 dark:border-slate-700/80 text-slate-900 dark:text-slate-100 overflow-hidden transition-colors"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-center">
                  <div className="lg:col-span-3 min-w-0">
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      aria-label="Property Category"
                      className="w-full px-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    >
                      <option value="all">{t('allProperties')}</option>
                      {categories.map((c) => (
                        <option key={c.categoryId} value={c.slug}>
                          {lang === 'hi' ? c.nameHi : c.nameEn}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="lg:col-span-4 min-w-0 relative">
                    <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      type="text"
                      value={locationQuery}
                      onChange={(e) => setLocationQuery(e.target.value)}
                      placeholder={t('locationPlaceholder')}
                      list="hero-mp-districts"
                      className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                    <datalist id="hero-mp-districts">
                      {MP_DISTRICTS.map((d) => (
                        <option key={d} value={d} />
                      ))}
                    </datalist>
                  </div>

                  <div className="lg:col-span-3 min-w-0 grid grid-cols-2 gap-1.5">
                    <input
                      type="number"
                      min={0}
                      value={minRent}
                      onChange={(e) => setMinRent(e.target.value)}
                      placeholder={t('minRent')}
                      className="w-full px-2.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                    <input
                      type="number"
                      min={0}
                      value={maxRent}
                      onChange={(e) => setMaxRent(e.target.value)}
                      placeholder={t('maxRent')}
                      className="w-full px-2.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>

                  <div className="lg:col-span-2 min-w-0">
                    <button
                      type="submit"
                      className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.98] text-white text-sm font-semibold transition-all whitespace-nowrap"
                    >
                      <Search className="w-4 h-4 shrink-0" />
                      <span>{t('searchBtn')}</span>
                    </button>
                  </div>
                </div>
              </form>

              {/* Hero Primary Action Buttons — Always Clearly Visible & Zero Overflow on Mobile/Tablet */}
              <div className="mt-4 flex flex-wrap items-center gap-2 sm:gap-3 text-xs">
                <button
                  type="button"
                  onClick={onPostPropertyClick}
                  className="inline-flex items-center justify-center gap-2 py-2.5 px-3.5 sm:px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs sm:text-sm font-extrabold shadow-md transition-colors w-full sm:w-auto"
                >
                  <Home className="w-4 h-4 shrink-0" />
                  <span>{lang === 'hi' ? 'अपनी प्रॉपर्टी अभी पोस्ट करें' : 'Post Your Property Now'}</span>
                </button>
                {onOpenMap && (
                  <button
                    type="button"
                    onClick={() => onOpenMap()}
                    className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3.5 sm:px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs sm:text-sm font-extrabold shadow-md transition-colors w-full sm:w-auto"
                  >
                    <MapPin className="w-4 h-4 shrink-0" />
                    <span>{t('openLiveMap')}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onOpenAssistedModal}
                  className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold transition-colors text-left sm:whitespace-nowrap max-w-full"
                >
                  <Handshake className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span>{lang === 'hi' ? 'खुद लिस्ट नहीं कर सकते? टीम से लिस्ट करवाएं' : 'Can’t list yourself? Request Assisted Listing'}</span>
                </button>
                {onOpenItems && (
                  <button
                    type="button"
                    onClick={() => onOpenItems(true)}
                    className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-100 font-semibold transition-colors text-left sm:whitespace-nowrap max-w-full"
                  >
                    <Bike className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                    <span>{lang === 'hi' ? 'साइकिल, बाइक या टूल किराए पर दें' : 'List Cycle, Bike or Tool for Rent'}</span>
                  </button>
                )}
                <a
                  href="#video-manual"
                  className="inline-flex items-center gap-1.5 px-3 sm:px-3.5 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold transition-colors sm:whitespace-nowrap"
                >
                  <Video className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                  <span>{lang === 'hi' ? 'वीडियो गाइड देखें' : 'Watch Video Manual'}</span>
                </a>
              </div>
            </div>

            {/* Hero Home-For-Rent Showcase Card — Centered on mobile/tablet, aligned right on desktop */}
            <div className="lg:col-span-5 flex justify-center lg:justify-end min-w-0">
              <div className="w-full max-w-md rounded-2xl overflow-hidden border-2 border-white/25 shadow-2xl bg-[#091A34]">
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-900">
                  <img
                    src={HERO_HOME_FOR_RENT_IMAGE}
                    alt="Verified Homes and Rooms Available For Rent in Madhya Pradesh"
                    className="w-full h-full object-cover object-center"
                  />
                  <div className="absolute top-3 right-3">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-amber-400 text-slate-950 text-xs font-extrabold shadow-md whitespace-nowrap">
                      <Home className="w-3.5 h-3.5 shrink-0" />
                      {lang === 'hi' ? 'किराए के लिए घर उपलब्ध' : 'Homes & Spaces For Rent'}
                    </span>
                  </div>
                </div>
                <div className="p-4 sm:p-5 text-white space-y-3 bg-[#091A34]">
                  <div>
                    <p className="text-[11px] font-semibold text-amber-300 uppercase tracking-wider">
                      {settings.cityFocus || 'Madhya Pradesh'} · Direct Rental Portal
                    </p>
                    <p className="font-display text-base sm:text-lg font-extrabold mt-1 leading-snug">
                      {lang === 'hi'
                        ? 'मकान, कमरे, दुकान और ऑफिस सीधे मालिक से किराए पर लें या लिस्ट करें'
                        : 'Houses, Rooms, Shops & Offices — Give on Rent or Find Your Next Space'}
                    </p>
                  </div>
                  <div className="pt-2 border-t border-white/15 flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={onPostPropertyClick}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold transition-colors whitespace-nowrap"
                    >
                      <span>{lang === 'hi' ? 'प्रॉपर्टी पोस्ट करें' : 'Post Your Property Now'}</span>
                      <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onSearchSubmit({ ...INITIAL_FILTERS })}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                    >
                      <span>{lang === 'hi' ? 'सभी प्रॉपर्टी देखें' : 'Browse Rentals'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* BROWSE BY CATEGORY */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="flex items-center justify-between gap-4 mb-6">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#fff5ec]">
            {t('browseCategory')}
          </h2>
          <button
            type="button"
            onClick={() => onSearchSubmit({ ...INITIAL_FILTERS })}
            className="inline-flex items-center gap-1 text-sm font-bold text-amber-300 hover:text-amber-200 whitespace-nowrap transition-colors"
          >
            <span>{t('viewAll')}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 xl:grid-cols-10 gap-2.5 sm:gap-3">
          {visibleCategories.map((cat) => {
            const isSelected = category === cat.slug;
            const photoSrc = resolveCategoryPhoto(cat.slug, cat.imageUrl);
            return (
              <button
                key={cat.categoryId}
                type="button"
                onClick={() => {
                  setCategory(cat.slug);
                  onSearchSubmit({ ...INITIAL_FILTERS, category: cat.slug });
                }}
                className={`group bg-white dark:bg-slate-900 rounded-xl border overflow-hidden transition-all duration-150 text-center flex flex-col active:scale-[0.97] ${
                  isSelected
                    ? 'scale-[1.04] ring-2 ring-blue-600 border-blue-600 shadow-md z-10'
                    : 'border-slate-200 dark:border-slate-800 hover:border-blue-500 dark:hover:border-blue-400 hover:ring-2 hover:ring-blue-500/20 hover:shadow-md'
                }`}
              >
                <div className="aspect-[4/3] bg-slate-100 dark:bg-slate-800 overflow-hidden relative">
                  <img
                    src={photoSrc}
                    alt={lang === 'hi' ? cat.nameHi : cat.nameEn}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                  />
                  {isSelected && (
                    <span className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-blue-600 text-white text-[9px] font-bold">
                      Selected
                    </span>
                  )}
                </div>
                <div className="px-2 py-2.5">
                  <p className="text-xs font-bold text-slate-800 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 truncate transition-colors">
                    {lang === 'hi' ? cat.nameHi : cat.nameEn}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Rent / List Items (Cycle, Bike, Tool, Camera, Tent) Callout Strip */}
        {onOpenItems && (
          <div className="mt-6 rounded-2xl bg-gradient-to-r from-[#0F2C59] to-[#1E3A8A] text-white p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-sm border border-blue-900">
            <div className="flex items-start gap-3.5">
              <div className="w-11 h-11 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
                <Package className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  {lang === 'hi' ? 'रूम और दुकान के अलावा आइटम भी किराए पर' : 'Beyond Rooms & Shops · Daily / Weekly Item Rentals'}
                </p>
                <h3 className="font-display text-base sm:text-lg font-extrabold mt-0.5">
                  {lang === 'hi'
                    ? 'साइकिल, बाइक, टूल्स, कैमरा या फर्नीचर किराए पर लें या लिस्ट करें'
                    : 'Rent or List Cycles, Bikes, Power Tools, Cameras, Furniture & Event Gear'}
                </h3>
                <p className="text-xs sm:text-sm text-blue-100 mt-0.5">
                  {lang === 'hi'
                    ? 'सीधे मालिक से दैनिक, साप्ताहिक या मासिक किराए पर सामान लें और उपलब्धता स्टेटस लाइव देखें।'
                    : 'List any useful item in under a minute with daily/weekly rates, deposit details, and live Available/Rented status.'}
                </p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={() => onOpenItems(false)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/25 text-white text-xs font-bold transition-colors whitespace-nowrap"
              >
                <Wrench className="w-3.5 h-3.5 text-amber-300" />
                <span>{lang === 'hi' ? 'आइटम देखें' : 'Browse Rent Items'}</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenItems(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold transition-colors whitespace-nowrap"
              >
                <Bike className="w-3.5 h-3.5" />
                <span>{lang === 'hi' ? 'आइटम लिस्ट करें' : 'List Item for Rent'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        {/* Live Rental Availability Map Banner */}
        {onOpenMap && (
          <div className="mt-6 rounded-2xl bg-slate-950 text-white p-5 sm:p-6 border border-slate-800 shadow-sm">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="space-y-2 max-w-2xl">
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                  <MapPin className="w-4 h-4" />
                  <span>{lang === 'hi' ? 'लाइव मैप और उपलब्धता इंडिकेटर' : 'Live Map & Real-Time Occupancy Indicators'}</span>
                </p>
                <h3 className="font-display text-lg sm:text-xl font-extrabold text-white">
                  {t('exploreMapTitle')}
                </h3>
                <p className="text-xs sm:text-sm text-slate-300">
                  {t('exploreMapSubtitle')}
                </p>

                {/* Live 3-State Indicators */}
                <div className="pt-1 flex flex-wrap items-center gap-2.5 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => onOpenMap({ availability: 'available' })}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-emerald-300 tabular-nums transition-colors"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>
                      {lang === 'hi' ? 'खाली है' : 'Available Now'}: {occupancySummary.available}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenMap({ availability: 'vacating_soon' })}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-300 tabular-nums transition-colors"
                  >
                    <Clock className="w-3.5 h-3.5" />
                    <span>
                      {lang === 'hi' ? 'जल्द खाली होने वाले' : 'Vacating Soon'}: {occupancySummary.vacatingSoon}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenMap({ availability: 'rented' })}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-300 tabular-nums transition-colors"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>
                      {lang === 'hi' ? 'बुक हैं' : 'Booked'}: {occupancySummary.rented}
                    </span>
                  </button>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpenMap()}
                  className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs sm:text-sm font-extrabold transition-colors whitespace-nowrap"
                >
                  <MapPin className="w-4 h-4" />
                  <span>{t('openLiveMap')}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <div className="flex flex-wrap items-center gap-1.5">
                  {['Gwalior', 'Bhopal', 'Indore', 'Jabalpur', 'Ujjain'].map((cityName) => (
                    <button
                      key={cityName}
                      type="button"
                      onClick={() => onOpenMap({ district: cityName })}
                      className="px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-semibold text-slate-200 transition-colors"
                    >
                      {cityName} Map
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* FEATURED RENTALS (Live Firestore Active Approved Properties) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-12">
        <div className="flex items-center justify-between gap-4 mb-6">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#fff5ec]">
            {t('featuredRentals')}
          </h2>
          <button
            type="button"
            onClick={() => onSearchSubmit({ ...INITIAL_FILTERS })}
            className="inline-flex items-center gap-1 text-sm font-bold text-amber-300 hover:text-amber-200 whitespace-nowrap transition-colors"
          >
            <span>{t('viewAll')}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {loadingProperties ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 h-80 animate-pulse" />
            ))}
          </div>
        ) : featuredList.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 sm:p-10 text-center">
            <Building2 className="w-10 h-10 text-blue-600 dark:text-blue-400 mx-auto mb-3" />
            <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
              {t('noListingsTitle')}
            </h3>
            <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400 max-w-xl mx-auto">
              {t('noListingsBody')}
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onPostPropertyClick}
                className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700"
              >
                {t('postPropertyBtn')}
              </button>
              <button
                type="button"
                onClick={() => onSearchSubmit({ ...INITIAL_FILTERS })}
                className="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                {t('navProperties')}
              </button>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {featuredList.map((prop) => (
              <PropertyCard
                key={prop.propertyId}
                property={prop}
                isFavourite={favouriteIds.has(prop.propertyId)}
                onToggleFavourite={onToggleFavourite}
                onViewDetails={onViewProperty}
              />
            ))}
          </div>
        )}
      </section>

      {/* RECENTLY ADDED PROPERTIES */}
      {recentList.length > 3 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-12">
          <h2 className="font-display text-xl sm:text-2xl font-bold text-[#fff5ec] mb-6">
            {t('recentlyAdded')}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {recentList.slice(3, 6).map((prop) => (
              <PropertyCard
                key={prop.propertyId}
                property={prop}
                isFavourite={favouriteIds.has(prop.propertyId)}
                onToggleFavourite={onToggleFavourite}
                onViewDetails={onViewProperty}
              />
            ))}
          </div>
        </section>
      )}

      {/* POPULAR LOCATIONS IN MADHYA PRADESH */}
      <section className="bg-white dark:bg-slate-900 border-y border-slate-200 dark:border-slate-800 py-12 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
            <div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
                {t('popularLocations')}
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                Explore rooms, shops, houses, flats, offices, and warehouses across major Madhya Pradesh hubs.
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {locations.filter((l) => l.isPopular).map((loc) => (
              <button
                key={loc.locationId}
                type="button"
                onClick={() => onSearchSubmit({ ...INITIAL_FILTERS, district: loc.district })}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/70 hover:bg-blue-50 dark:hover:bg-blue-500/15 hover:border-blue-400 dark:hover:border-blue-500/50 hover:ring-2 hover:ring-blue-500/15 active:scale-[0.98] text-left transition-all"
              >
                <p className="font-display text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                  {loc.city}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{loc.district} District, MP</p>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS & BENEFITS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14 grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8">
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            {t('benefitsOwners')}
          </h2>
          <ul className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
              <span>Multi-step property publishing with up to 15 high-resolution property photographs.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
              <span>Affordable listing subscriptions starting at ₹49 for 7 days, ₹149 for 30 days, and ₹349 for 90 days.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
              <span>Manage booking requests, tenant enquiries, and real-time chat from one Owner Dashboard.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
              <span>Privacy controls keep your personal mobile number hidden until you choose to share it.</span>
            </li>
          </ul>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8">
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-blue-600 dark:text-blue-400" />
            {t('benefitsTenants')}
          </h2>
          <ul className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
              <span>Filter properties across all MP districts by rent budget, bedrooms, furnishing, and move-in date.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
              <span>Every public listing undergoes admin review before appearing on the marketplace.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
              <span>Save favourites, track recently viewed spaces, send enquiries, and monitor booking status live.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" />
              <span>Direct in-app messaging with property owners without broker commissions.</span>
            </li>
          </ul>
        </div>
      </section>

      {/* HOW IT WORKS 3-STEP STRIP */}
      <section className="bg-slate-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <h2 className="font-display text-xl sm:text-2xl font-bold mb-8 text-center">
            {t('howItWorks')}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-xl bg-slate-800/60 border border-slate-700">
              <p className="text-xs font-bold text-amber-400 mb-1">01. Search or List</p>
              <h3 className="font-display text-base font-bold mb-2">Choose Your Space in MP</h3>
              <p className="text-sm text-slate-300">
                Tenants filter verified spaces across Madhya Pradesh. Owners submit listings with up to 15 photos.
              </p>
            </div>
            <div className="p-6 rounded-xl bg-slate-800/60 border border-slate-700">
              <p className="text-xs font-bold text-amber-400 mb-1">02. Connect Directly</p>
              <h3 className="font-display text-base font-bold mb-2">Enquire & Message Owners</h3>
              <p className="text-sm text-slate-300">
                Discuss rent terms, availability, and visits directly via real-time in-app messaging.
              </p>
            </div>
            <div className="p-6 rounded-xl bg-slate-800/60 border border-slate-700">
              <p className="text-xs font-bold text-amber-400 mb-1">03. Confirm & Move In</p>
              <h3 className="font-display text-base font-bold mb-2">Track Booking Status Live</h3>
              <p className="text-sm text-slate-300">
                Submit booking requests, receive instant approval notifications, and manage everything in your dashboard.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ASSISTED LISTING & TOP FEATURED BANNER */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-8">
        <div className="bg-gradient-to-r from-blue-600 to-[#0B2447] text-white rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6 shadow-sm">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" />
              {lang === 'hi' ? 'असिस्टेड लिस्टिंग और प्राइवेसी सुरक्षा' : 'Assisted On-Behalf Listing & Owner Privacy'}
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold">
              {t('assistedTitle')}
            </h2>
            <p className="text-sm text-blue-100">
              {lang === 'hi'
                ? `अगर मालिक खुद लिस्ट नहीं कर सकते, तो हमारी टीम आपके बदले पूरी प्रॉपर्टी लिस्ट करती है (स्टैंडर्ड सेवा शुल्क ₹${settings.assistedListingBaseFeeInr ?? 299})।`
                : `Don't have time to upload photos and fill details? Submit an Assisted Listing Request and our team publishes your property on your behalf (standard fee ₹${settings.assistedListingBaseFeeInr ?? 299}).`}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenAssistedModal}
              className="px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-extrabold transition-colors whitespace-nowrap"
            >
              {lang === 'hi' ? 'टीम से लिस्ट करवाएं' : 'Request Assisted Listing'}
            </button>
            <button
              type="button"
              onClick={onNavigatePrivacy}
              className="inline-flex items-center gap-1.5 px-4 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-semibold border border-white/20 whitespace-nowrap"
            >
              <Lock className="w-3.5 h-3.5 text-emerald-300" />
              {t('navPrivacy')}
            </button>
          </div>
        </div>
      </section>

      {/* INTERACTIVE VIDEO MANUAL */}
      <VideoManualSection
        id="video-manual"
        onPostProperty={onPostPropertyClick}
        onBrowseProperties={() => onSearchSubmit({ ...INITIAL_FILTERS })}
      />

      {/* FAQ SECTION */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 py-14">
        <h2 className="font-display text-xl sm:text-2xl font-bold text-[#fff5ec] text-center mb-8">
          {t('faqTitle')}
        </h2>
        <div className="space-y-3">
          {FAQS.map((item, idx) => {
            const isOpen = openFaqIndex === idx;
            return (
              <div key={item.q} className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                <button
                  type="button"
                  onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                  className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left font-semibold text-sm text-slate-900 dark:text-slate-100 hover:bg-blue-50/50 dark:hover:bg-slate-800/80 transition-colors"
                >
                  <span>{item.q}</span>
                  <ChevronDown className={`w-4 h-4 text-slate-500 dark:text-slate-400 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-sm text-slate-600 dark:text-slate-300 border-t border-slate-100 dark:border-slate-800 pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* CUSTOMER & RENTER SUGGESTION BOX CALLOUT */}
      {onOpenSuggestion && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-12">
          <div className="rounded-2xl border border-[#c9a98b] dark:border-slate-800 bg-gradient-to-r from-[#f4ebe0] via-[#efe3d4] to-[#f6ead8] dark:from-slate-900 dark:via-slate-900 dark:to-slate-800/80 p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-5 shadow-md">
            <div className="flex items-start gap-4 max-w-2xl">
              <div className="w-12 h-12 rounded-2xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0 shadow-xs">
                <Lightbulb className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-blue-700 dark:text-amber-300">
                  {lang === 'hi' ? 'ग्राहक व किरायेदार सुझाव बॉक्स' : 'Customer & Renter Suggestion Box'}
                </p>
                <h2 className="font-display text-lg sm:text-xl font-extrabold text-slate-900 dark:text-white mt-0.5">
                  {lang === 'hi'
                    ? 'क्या आपके पास हमारे लिए कोई सुझाव या सलाह है?'
                    : 'Have Advice or a Suggestion to Improve RentMySpace?'}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
                  {lang === 'hi'
                    ? 'चाहे आप रूम/दुकान किराए पर लेने वाले ग्राहक हों या प्रॉपर्टी मालिक — अपनी सलाह भेजें ताकि हम नई सुविधाएं और बेहतर अनुभव जोड़ सकें।'
                    : 'Whether you are renting a room, shop, or item, or listing your space — share your advice, feature ideas, or city requests directly with our team.'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onOpenSuggestion}
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold shadow-xs transition-all active:scale-[0.98] whitespace-nowrap shrink-0"
            >
              <Lightbulb className="w-4 h-4 text-amber-300" />
              <span>{lang === 'hi' ? 'अपना सुझाव दें' : 'Give Your Suggestion'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </section>
      )}

      {/* BOTTOM CAPABILITY STRIP */}
      <section className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 py-8 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-500/15 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">Multiple Payment Options</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">UPI, Cards, Net Banking, Wallets via Razorpay</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-500/15 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
              <UploadCloud className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">Upload Property Photos Easily</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Up to 15 validated photos with cover control</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-500/15 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">Secure & Role-Based Access</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">Dedicated Owner, Tenant & Admin portals</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-500/15 flex items-center justify-center text-blue-600 dark:text-blue-400 shrink-0">
              <Headphones className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">Madhya Pradesh Support</p>
              <p className="text-xs text-slate-500 dark:text-slate-400">{settings.supportPhone} · {settings.supportEmail}</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
