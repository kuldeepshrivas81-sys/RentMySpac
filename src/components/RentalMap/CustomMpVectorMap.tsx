import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BedDouble,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  Home,
  Lock,
  MapPin,
  Store,
  Warehouse,
} from 'lucide-react';
import { Property } from '@/src/types';
import {
  DEFAULT_POPULAR_LOCATIONS,
  getDistrictCenter,
  MP_DISTRICT_COORDS,
} from '@/src/data/mpLocations';
import {
  formatCompactRent,
  getAvailabilityMeta,
  getPropertyAvailability,
} from '@/src/utils/availability';
import { useLanguage } from '@/src/contexts/LanguageContext';

interface CustomMpVectorMapProps {
  properties: Property[];
  selectedPropertyId?: string | null;
  activeDistrict?: string;
  onSelectProperty: (property: Property | null) => void;
  onViewProperty: (propertyId: string) => void;
  onSelectDistrict?: (district: string) => void;
  heightClass?: string;
}

// Geographic bounding box of Madhya Pradesh mapped to SVG 920 x 560 canvas
const MIN_LAT = 21.05;
const MAX_LAT = 26.88;
const MIN_LNG = 74.0;
const MAX_LNG = 82.95;

function projectToSvg(lat: number, lng: number): { x: number; y: number } {
  const padX = 76;
  const padY = 58;
  const width = 920 - padX * 2;
  const height = 560 - padY * 2;
  const nx = Math.max(0, Math.min(1, (lng - MIN_LNG) / (MAX_LNG - MIN_LNG)));
  const ny = Math.max(0, Math.min(1, (MAX_LAT - lat) / (MAX_LAT - MIN_LAT)));
  return {
    x: Number((padX + nx * width).toFixed(1)),
    y: Number((padY + ny * height).toFixed(1)),
  };
}

// Simplified geographic outline of Madhya Pradesh (clockwise lat/lng polygon)
const MP_BOUNDARY_COORDS: Array<[number, number]> = [
  [26.68, 77.88],
  [26.58, 78.92],
  [25.75, 78.65],
  [25.35, 78.18],
  [24.98, 79.15],
  [25.12, 80.18],
  [24.78, 81.25],
  [24.62, 82.68],
  [23.85, 82.65],
  [23.18, 81.92],
  [22.62, 81.52],
  [21.95, 80.78],
  [21.65, 80.02],
  [21.55, 78.75],
  [21.72, 77.72],
  [21.22, 76.22],
  [21.62, 74.98],
  [22.12, 74.22],
  [22.95, 74.38],
  [23.58, 74.75],
  [24.65, 74.72],
  [24.62, 75.78],
  [24.18, 76.45],
  [25.15, 76.95],
  [25.92, 76.82],
  [26.42, 77.38],
];

const MP_OUTLINE_PATH =
  MP_BOUNDARY_COORDS.map(([lat, lng], idx) => {
    const pt = projectToSvg(lat, lng);
    return `${idx === 0 ? 'M' : 'L'}${pt.x},${pt.y}`;
  }).join(' ') + ' Z';

function getCategoryMiniIcon(category: string) {
  switch (category) {
    case 'shops':
    case 'commercial':
      return Store;
    case 'rooms':
    case 'pg_hostels':
      return BedDouble;
    case 'offices':
      return Briefcase;
    case 'warehouses':
    case 'godowns':
      return Warehouse;
    case 'flats':
      return Building2;
    default:
      return Home;
  }
}

export function CustomMpVectorMap({
  properties,
  selectedPropertyId,
  activeDistrict,
  onSelectProperty,
  onViewProperty,
  onSelectDistrict,
  heightClass = 'min-h-[520px]',
}: CustomMpVectorMapProps) {
  const { lang } = useLanguage();
  const [focusedDistrict, setFocusedDistrict] = useState<string>(activeDistrict || '');

  // Keep synced if parent explicitly sets a district
  const effectiveDistrict = activeDistrict || focusedDistrict;

  const districtStats = useMemo(() => {
    const map: Record<
      string,
      {
        district: string;
        total: number;
        available: number;
        vacatingSoon: number;
        rented: number;
        items: Property[];
      }
    > = {};

    // Always seed popular MP hubs so the state map looks alive and navigable even with sparse listings
    for (const loc of DEFAULT_POPULAR_LOCATIONS) {
      map[loc.district] = {
        district: loc.district,
        total: 0,
        available: 0,
        vacatingSoon: 0,
        rented: 0,
        items: [],
      };
    }

    for (const prop of properties) {
      const dist = prop.district || 'Gwalior';
      if (!map[dist]) {
        map[dist] = {
          district: dist,
          total: 0,
          available: 0,
          vacatingSoon: 0,
          rented: 0,
          items: [],
        };
      }
      const st = getPropertyAvailability(prop);
      map[dist].total += 1;
      if (st === 'available') map[dist].available += 1;
      else if (st === 'vacating_soon') map[dist].vacatingSoon += 1;
      else map[dist].rented += 1;
      map[dist].items.push(prop);
    }

    return Object.values(map).sort((a, b) => b.total - a.total || a.district.localeCompare(b.district));
  }, [properties]);

  const focusedItems = useMemo(() => {
    if (!effectiveDistrict) return [];
    return properties.filter(
      (p) => (p.district || '').toLowerCase() === effectiveDistrict.toLowerCase()
    );
  }, [properties, effectiveDistrict]);

  // Group city properties by locality for the custom Locality Availability Grid
  const localityGroups = useMemo(() => {
    const groups: Record<string, Property[]> = {};
    for (const item of focusedItems) {
      const key = item.locality?.trim() || item.city || effectiveDistrict || 'Main Area';
      if (!groups[key]) groups[key] = [];
      groups[key].push(item);
    }
    return Object.entries(groups).sort((a, b) => b[1].length - a[1].length);
  }, [focusedItems, effectiveDistrict]);

  const handleOpenDistrict = (district: string) => {
    setFocusedDistrict(district);
    onSelectDistrict?.(district);
  };

  const handleBackToState = () => {
    setFocusedDistrict('');
    onSelectDistrict?.('');
  };

  // City Locality Grid Mode when a specific MP city/district is focused
  if (effectiveDistrict) {
    const availCount = focusedItems.filter((p) => getPropertyAvailability(p) === 'available').length;
    const soonCount = focusedItems.filter((p) => getPropertyAvailability(p) === 'vacating_soon').length;
    const bookedCount = focusedItems.filter((p) => getPropertyAvailability(p) === 'rented').length;

    return (
      <div className={`${heightClass} bg-slate-950 text-white flex flex-col`}>
        {/* City Board Header */}
        <div className="px-4 py-3.5 bg-slate-900/90 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleBackToState}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-slate-100 border border-slate-700 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{lang === 'hi' ? 'पूरा म.प्र. मैप' : 'All MP Map'}</span>
            </button>
            <div>
              <h3 className="font-display text-sm sm:text-base font-bold text-white flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-blue-400" />
                <span>
                  {effectiveDistrict} — {lang === 'hi' ? 'लोकैलिटी उपलब्धता मैप' : 'Locality Availability Board'}
                </span>
              </h3>
              <p className="text-[11px] text-slate-400">
                {lang === 'hi'
                  ? 'हर एरिया में कौन सा कमरा/मकान/दुकान खाली है, जल्द खाली होगा या बुक है देखें'
                  : 'Inspect every listed room, home, shop & office by locality with live availability indicators'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 tabular-nums">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {availCount} {lang === 'hi' ? 'खाली' : 'Available'}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-500/15 text-amber-300 border border-amber-500/30 tabular-nums">
              <Clock className="w-3.5 h-3.5" />
              {soonCount} {lang === 'hi' ? 'जल्द खाली' : 'Vacating Soon'}
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-rose-500/15 text-rose-300 border border-rose-500/30 tabular-nums">
              <Lock className="w-3.5 h-3.5" />
              {bookedCount} {lang === 'hi' ? 'बुक है' : 'Booked'}
            </span>
          </div>
        </div>

        {/* Locality Zone Grid */}
        <div
          className="flex-1 p-4 sm:p-5 overflow-y-auto"
          style={{
            backgroundImage:
              'radial-gradient(circle at 1px 1px, rgba(148,163,184,0.14) 1px, transparent 0)',
            backgroundSize: '22px 22px',
          }}
        >
          {localityGroups.length === 0 ? (
            <div className="h-full min-h-[340px] flex flex-col items-center justify-center text-center max-w-md mx-auto">
              <MapPin className="w-10 h-10 text-slate-500 mb-3" />
              <p className="font-display text-base font-bold text-slate-100">
                {lang === 'hi'
                  ? `${effectiveDistrict} में अभी इस फ़िल्टर के साथ कोई स्पेस नहीं मिला`
                  : `No listed spaces match your filter in ${effectiveDistrict}`}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                {lang === 'hi'
                  ? 'अन्य शहरों की लिस्टिंग देखने के लिए पूरे म.प्र. मैप पर वापस जाएं।'
                  : 'Return to the full Madhya Pradesh map to explore other cities or adjust filters.'}
              </p>
              <button
                type="button"
                onClick={handleBackToState}
                className="mt-4 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white"
              >
                {lang === 'hi' ? 'पूरा म.प्र. मैप देखें' : 'Back to MP State Map'}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {localityGroups.map(([locality, items]) => (
                <div
                  key={locality}
                  className="rounded-xl bg-slate-900/90 border border-slate-800 p-4 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full bg-blue-400 shrink-0" />
                      <h4 className="font-display text-sm font-bold text-white truncate">
                        {locality}
                      </h4>
                    </div>
                    <span className="text-[11px] font-mono text-slate-400 shrink-0 tabular-nums">
                      {items.length} {items.length === 1 ? 'space' : 'spaces'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {items.map((prop) => {
                      const meta = getAvailabilityMeta(prop, lang);
                      const Icon = getCategoryMiniIcon(prop.category);
                      const isSelected = selectedPropertyId === prop.propertyId;
                      return (
                        <button
                          key={prop.propertyId}
                          type="button"
                          onClick={() => {
                            onSelectProperty(prop);
                            onViewProperty(prop.propertyId);
                          }}
                          className={`text-left p-3 rounded-xl border transition-all group ${
                            isSelected
                              ? 'bg-slate-800 border-blue-400 ring-2 ring-blue-500/40'
                              : 'bg-slate-950/80 border-slate-800 hover:border-slate-600 hover:bg-slate-900'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold ${meta.badgeClass}`}
                            >
                              {meta.state === 'available' && <CheckCircle2 className="w-3 h-3" />}
                              {meta.state === 'vacating_soon' && <Clock className="w-3 h-3" />}
                              {meta.state === 'rented' && <Lock className="w-3 h-3" />}
                              <span>{meta.label}</span>
                            </span>
                            <span className="font-mono text-xs font-bold text-white tabular-nums">
                              {formatCompactRent(prop.monthlyRent)}
                            </span>
                          </div>

                          <p className="text-xs font-semibold text-slate-100 line-clamp-1 group-hover:text-blue-300 transition-colors">
                            {prop.title}
                          </p>

                          <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-400">
                            <span className="inline-flex items-center gap-1 capitalize">
                              <Icon className="w-3 h-3 text-slate-400" />
                              {prop.category.replace('_', ' ')}
                            </span>
                            <span className="text-blue-400 font-semibold group-hover:underline">
                              {lang === 'hi' ? 'देखें →' : 'Inspect →'}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Full Madhya Pradesh Custom Interactive Vector Map
  return (
    <div className={`${heightClass} bg-slate-950 text-white flex flex-col relative overflow-hidden`}>
      <div className="px-4 py-3 bg-slate-900/90 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-sm font-bold text-white">
            {lang === 'hi'
              ? 'कस्टम मध्य प्रदेश रेंटल उपलब्धता मैप'
              : 'Custom Madhya Pradesh Rental Availability Map'}
          </h3>
          <p className="text-[11px] text-slate-400">
            {lang === 'hi'
              ? 'किसी भी शहर पर क्लिक करें और वहां के खाली, जल्द खाली होने वाले व बुक रूम/दुकान देखें'
              : 'Click any city hub to inspect locality-wise Available, Vacating Soon & Booked spaces'}
          </p>
        </div>
        <div className="text-[11px] font-mono text-slate-300 tabular-nums">
          {properties.length} {lang === 'hi' ? 'लिस्टेड स्पेस' : 'listed spaces'}
        </div>
      </div>

      {/* Interactive SVG State Canvas */}
      <div className="relative flex-1 flex items-center justify-center p-2 sm:p-4 bg-[radial-gradient(ellipse_at_center,_rgba(30,58,138,0.22),_rgba(2,6,23,1)_72%)]">
        <svg
          viewBox="0 0 920 560"
          className="w-full h-full max-h-[500px] select-none"
          role="img"
          aria-label="Madhya Pradesh custom rental availability map"
        >
          <defs>
            <pattern id="mpGrid" width="36" height="36" patternUnits="userSpaceOnUse">
              <path
                d="M 36 0 L 0 0 0 36"
                fill="none"
                stroke="rgba(148,163,184,0.08)"
                strokeWidth="1"
              />
            </pattern>
          </defs>

          <rect x="0" y="0" width="920" height="560" fill="url(#mpGrid)" />

          {/* Madhya Pradesh Geographic Silhouette */}
          <path
            d={MP_OUTLINE_PATH}
            fill="rgba(30, 41, 59, 0.85)"
            stroke="rgba(96, 165, 250, 0.45)"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />

          {/* Watermark */}
          <text
            x="460"
            y="296"
            textAnchor="middle"
            fill="rgba(148,163,184,0.09)"
            fontSize="44"
            fontWeight="800"
            letterSpacing="8"
          >
            MADHYA PRADESH
          </text>

          {/* City Hubs */}
          {districtStats.map((node) => {
            const coord = MP_DISTRICT_COORDS[node.district] || getDistrictCenter(node.district);
            const pt = projectToSvg(coord.lat, coord.lng);
            const hasListings = node.total > 0;

            // Dominant indicator color: Green if available exists, Amber if only vacating soon, Rose if all booked, Slate if 0
            const primaryColor =
              node.available > 0
                ? '#10B981'
                : node.vacatingSoon > 0
                ? '#F59E0B'
                : node.rented > 0
                ? '#F43F5E'
                : '#64748B';

            const radius = hasListings ? Math.min(26, 13 + Math.sqrt(node.total) * 3.5) : 9;

            return (
              <g
                key={node.district}
                transform={`translate(${pt.x}, ${pt.y})`}
                onClick={() => handleOpenDistrict(node.district)}
                className="cursor-pointer group"
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleOpenDistrict(node.district);
                  }
                }}
              >
                {/* Pulse Halo for cities with available spaces */}
                {node.available > 0 && (
                  <circle
                    r={radius + 7}
                    fill={primaryColor}
                    opacity="0.18"
                  />
                )}

                {/* Main Node Circle */}
                <circle
                  r={radius}
                  fill={primaryColor}
                  stroke="#0F172A"
                  strokeWidth="2.5"
                />

                {/* Count inside circle */}
                <text
                  y="4"
                  textAnchor="middle"
                  fill="#FFFFFF"
                  fontSize={hasListings ? '11' : '9'}
                  fontWeight="800"
                >
                  {node.total}
                </text>

                {/* City Name Label */}
                <rect
                  x="-42"
                  y={radius + 4}
                  width="84"
                  height="18"
                  rx="5"
                  fill="rgba(15, 23, 42, 0.9)"
                  stroke="rgba(71, 85, 105, 0.65)"
                  strokeWidth="1"
                />
                <text
                  y={radius + 16}
                  textAnchor="middle"
                  fill="#F8FAFC"
                  fontSize="10.5"
                  fontWeight="700"
                >
                  {node.district}
                </text>

                {/* Mini breakdown dots for multi-status cities */}
                {hasListings && (
                  <g transform={`translate(${radius - 2}, ${-radius + 2})`}>
                    {node.vacatingSoon > 0 && (
                      <circle cx="0" cy="0" r="4.5" fill="#F59E0B" stroke="#0F172A" strokeWidth="1.5" />
                    )}
                    {node.rented > 0 && (
                      <circle
                        cx={node.vacatingSoon > 0 ? 8 : 0}
                        cy="0"
                        r="4.5"
                        fill="#F43F5E"
                        stroke="#0F172A"
                        strokeWidth="1.5"
                      />
                    )}
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {/* Quick City Selector Footer */}
      <div className="px-4 py-3 bg-slate-900/95 border-t border-slate-800 flex items-center gap-2 overflow-x-auto">
        <span className="text-[11px] font-semibold text-slate-400 whitespace-nowrap shrink-0">
          {lang === 'hi' ? 'शहर चुनें:' : 'Jump to city:'}
        </span>
        {districtStats.slice(0, 12).map((d) => (
          <button
            key={d.district}
            type="button"
            onClick={() => handleOpenDistrict(d.district)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[11px] font-semibold text-slate-200 whitespace-nowrap shrink-0 transition-colors"
          >
            <span
              className={`w-2 h-2 rounded-full ${
                d.available > 0
                  ? 'bg-emerald-400'
                  : d.vacatingSoon > 0
                  ? 'bg-amber-400'
                  : d.rented > 0
                  ? 'bg-rose-400'
                  : 'bg-slate-500'
              }`}
            />
            <span>{d.district}</span>
            <span className="text-slate-400 font-mono">({d.total})</span>
          </button>
        ))}
      </div>
    </div>
  );
}
