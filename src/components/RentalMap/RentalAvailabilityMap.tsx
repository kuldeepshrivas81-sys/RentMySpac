import React, { useEffect, useMemo, useState } from 'react';
import {
  AdvancedMarker,
  APIProvider,
  InfoWindow,
  Map as GoogleMap,
  useMap,
} from '@vis.gl/react-google-maps';
import {
  ArrowRight,
  BedDouble,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  Compass,
  Globe2,
  Home,
  Layers,
  Lock,
  MapPin,
  Store,
  Warehouse,
} from 'lucide-react';
import { Property } from '@/src/types';
import {
  getCategoryFallbackImage,
  getDistrictCenter,
  LatLngPoint,
  MP_CENTER,
  resolvePropertyCoordinates,
} from '@/src/data/mpLocations';
import {
  formatCompactRent,
  getAvailabilityMeta,
  getPropertyAvailability,
} from '@/src/utils/availability';
import { useLanguage } from '@/src/contexts/LanguageContext';
import { CustomMpVectorMap } from '@/src/components/RentalMap/CustomMpVectorMap';

export type MapRenderMode = 'google' | 'custom_mp';

interface RentalAvailabilityMapProps {
  properties: Property[];
  selectedPropertyId?: string | null;
  activeDistrict?: string;
  initialMode?: MapRenderMode;
  compact?: boolean;
  heightClass?: string;
  onSelectProperty: (property: Property | null) => void;
  onViewProperty: (propertyId: string) => void;
  onSelectDistrict?: (district: string) => void;
}

interface CameraTrigger {
  center: LatLngPoint;
  zoom: number;
  seq: number;
}

function MapCameraController({ trigger }: { trigger: CameraTrigger | null }) {
  const map = useMap();

  useEffect(() => {
    if (!map || !trigger) return;
    map.panTo(trigger.center);
    map.setZoom(trigger.zoom);
  }, [map, trigger]);

  return null;
}

function getCategoryPinIcon(category: string) {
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

export function RentalAvailabilityMap({
  properties,
  selectedPropertyId,
  activeDistrict,
  initialMode = 'google',
  compact = false,
  heightClass = 'h-[520px] lg:h-[600px]',
  onSelectProperty,
  onViewProperty,
  onSelectDistrict,
}: RentalAvailabilityMapProps) {
  const { lang } = useLanguage();
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

  const [quotaFallback, setQuotaFallback] = useState(false);
  const [mapMode, setMapMode] = useState<MapRenderMode>(apiKey ? initialMode : 'custom_mp');
  const [mapTypeId, setMapTypeId] = useState<'roadmap' | 'hybrid'>('roadmap');
  const [cameraTrigger, setCameraTrigger] = useState<CameraTrigger | null>(null);

  useEffect(() => {
    const onQuotaExceeded = () => {
      setQuotaFallback(true);
      setMapMode('custom_mp');
    };
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
  }, []);

  // Pre-resolve coordinates for every property once
  const mappedProperties = useMemo(
    () =>
      properties.map((property) => ({
        property,
        resolved: resolvePropertyCoordinates(property),
        meta: getAvailabilityMeta(property, lang),
      })),
    [properties, lang]
  );

  const selectedEntry = useMemo(
    () => mappedProperties.find((item) => item.property.propertyId === selectedPropertyId) || null,
    [mappedProperties, selectedPropertyId]
  );

  // Compute initial center/zoom based on activeDistrict or single property
  const defaultCamera = useMemo(() => {
    if (selectedEntry) {
      return { center: selectedEntry.resolved.point, zoom: 14 };
    }
    if (activeDistrict) {
      return { center: getDistrictCenter(activeDistrict), zoom: 12 };
    }
    if (mappedProperties.length === 1) {
      return { center: mappedProperties[0].resolved.point, zoom: 14 };
    }
    return { center: MP_CENTER, zoom: 7 };
  }, [activeDistrict, mappedProperties, selectedEntry]);

  // Pan when parent changes activeDistrict explicitly
  useEffect(() => {
    if (mapMode !== 'google') return;
    if (activeDistrict) {
      setCameraTrigger((prev) => ({
        center: getDistrictCenter(activeDistrict),
        zoom: 12,
        seq: (prev?.seq || 0) + 1,
      }));
    }
  }, [activeDistrict, mapMode]);

  // Pan gently when user clicks a property in the sidebar list
  useEffect(() => {
    if (mapMode !== 'google' || !selectedEntry) return;
    setCameraTrigger((prev) => ({
      center: selectedEntry.resolved.point,
      zoom: 14,
      seq: (prev?.seq || 0) + 1,
    }));
  }, [selectedEntry?.property.propertyId, mapMode]);

  // Live counts for legend
  const counts = useMemo(() => {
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

  const activeCities = useMemo(() => {
    const cityCounts: Record<string, number> = {};
    for (const p of properties) {
      if (p.district) cityCounts[p.district] = (cityCounts[p.district] || 0) + 1;
    }
    const defaults = ['Gwalior', 'Bhopal', 'Indore', 'Jabalpur', 'Ujjain'];
    const merged = Array.from(new Set([...Object.keys(cityCounts), ...defaults]));
    return merged.slice(0, 7).map((name) => ({ name, count: cityCounts[name] || 0 }));
  }, [properties]);

  const jumpToCity = (cityName: string) => {
    onSelectDistrict?.(cityName);
    setCameraTrigger((prev) => ({
      center: cityName ? getDistrictCenter(cityName) : MP_CENTER,
      zoom: cityName ? 12 : 7,
      seq: (prev?.seq || 0) + 1,
    }));
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm flex flex-col">
      {/* Map Mode & Controls Bar */}
      <div className="px-3.5 py-2.5 bg-slate-50 dark:bg-slate-950/70 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
        {/* Dual Mode Switch: Google Live Map vs Custom MP Map */}
        <div className="inline-flex items-center p-0.5 rounded-lg bg-slate-200/80 dark:bg-slate-800 border border-slate-300/70 dark:border-slate-700">
          <button
            type="button"
            disabled={!apiKey || quotaFallback}
            onClick={() => setMapMode('google')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all active:scale-95 ${
              mapMode === 'google'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white disabled:opacity-45 disabled:cursor-not-allowed'
            }`}
          >
            <Globe2 className="w-3.5 h-3.5" />
            <span>{lang === 'hi' ? 'लाइव गूगल मैप' : 'Live Google Map'}</span>
          </button>
          <button
            type="button"
            onClick={() => setMapMode('custom_mp')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all active:scale-95 ${
              mapMode === 'custom_mp'
                ? 'bg-slate-900 dark:bg-blue-600 text-white shadow-sm'
                : 'text-slate-700 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            <span>{lang === 'hi' ? 'कस्टम म.प्र. मैप' : 'Custom MP Map'}</span>
          </button>
        </div>

        {/* Google Map Quick Controls */}
        {mapMode === 'google' && !compact && (
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMapTypeId((prev) => (prev === 'roadmap' ? 'hybrid' : 'roadmap'))}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:border-blue-400 active:scale-95 transition-all"
            >
              <Layers className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>
                {mapTypeId === 'roadmap'
                  ? lang === 'hi'
                    ? 'सैटेलाइट व्यू'
                    : 'Satellite'
                  : lang === 'hi'
                  ? 'रोड मैप'
                  : 'Roadmap'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => jumpToCity('')}
              className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:border-blue-400 active:scale-95 transition-all"
            >
              {lang === 'hi' ? 'पूरा म.प्र.' : 'All MP'}
            </button>
          </div>
        )}
      </div>

      {/* City Quick-Jump Bar (non-compact Google view) */}
      {mapMode === 'google' && !compact && (
        <div className="px-3.5 py-2 bg-white dark:bg-slate-900 border-b border-slate-100 dark:border-slate-800 flex items-center gap-1.5 overflow-x-auto">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 whitespace-nowrap shrink-0 mr-1">
            {lang === 'hi' ? 'शहर:' : 'Cities:'}
          </span>
          {activeCities.map((city) => {
            const isActive = activeDistrict?.toLowerCase() === city.name.toLowerCase();
            return (
              <button
                key={city.name}
                type="button"
                onClick={() => jumpToCity(city.name)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold whitespace-nowrap shrink-0 border transition-all active:scale-95 ${
                  isActive
                    ? 'bg-blue-600 text-white border-blue-700'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-slate-700 hover:border-blue-400'
                }`}
              >
                {city.name}
                {city.count > 0 && (
                  <span className={`ml-1 font-mono ${isActive ? 'text-blue-100' : 'text-slate-500 dark:text-slate-400'}`}>
                    ({city.count})
                  </span>
                )}
              </button>
            );
          })}
        </div>
      )}

      {/* Map Viewport */}
      {mapMode === 'custom_mp' || !apiKey || quotaFallback ? (
        <CustomMpVectorMap
          properties={properties}
          selectedPropertyId={selectedPropertyId}
          activeDistrict={activeDistrict}
          onSelectProperty={onSelectProperty}
          onViewProperty={onViewProperty}
          onSelectDistrict={onSelectDistrict}
          heightClass={compact ? 'min-h-[340px]' : 'min-h-[520px]'}
        />
      ) : (
        <div className={`relative w-full ${heightClass}`}>
          <APIProvider
            apiKey={apiKey}
            libraries={['marker']}
            language={lang}
            region="IN"
          >
            <GoogleMap
              mapId="DEMO_MAP_ID"
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              defaultCenter={defaultCamera.center}
              defaultZoom={defaultCamera.zoom}
              mapTypeId={mapTypeId}
              gestureHandling="greedy"
              mapTypeControl={false}
              streetViewControl={false}
              fullscreenControl={!compact}
              onClick={() => onSelectProperty(null)}
              style={{ width: '100%', height: '100%' }}
            >
              <MapCameraController trigger={cameraTrigger} />

              {mappedProperties.map(({ property, resolved, meta }) => {
                const Icon = getCategoryPinIcon(property.category);
                const isSelected = selectedPropertyId === property.propertyId;
                return (
                  <AdvancedMarker
                    key={property.propertyId}
                    position={resolved.point}
                    zIndex={isSelected ? 50 : meta.state === 'available' ? 20 : meta.state === 'vacating_soon' ? 15 : 10}
                    onClick={() => onSelectProperty(property)}
                    title={`${property.title} — ${meta.label}`}
                  >
                    <div
                      className={`relative flex flex-col items-center cursor-pointer transition-transform ${
                        isSelected ? 'scale-110' : 'hover:scale-105'
                      }`}
                    >
                      <div
                        className={`flex items-center gap-1 px-2.5 py-1 rounded-lg shadow-md border-2 text-[11px] font-bold whitespace-nowrap ${
                          isSelected ? 'ring-4 ring-blue-500/40' : ''
                        }`}
                        style={{
                          backgroundColor: meta.pinBg,
                          borderColor: isSelected ? '#FFFFFF' : meta.pinBorder,
                          color: meta.pinText,
                        }}
                      >
                        <Icon className="w-3 h-3 shrink-0" />
                        <span className="font-mono">{formatCompactRent(property.monthlyRent)}</span>
                        {meta.state === 'available' && <CheckCircle2 className="w-3 h-3 shrink-0" />}
                        {meta.state === 'vacating_soon' && <Clock className="w-3 h-3 shrink-0" />}
                        {meta.state === 'rented' && <Lock className="w-3 h-3 shrink-0" />}
                      </div>
                      <div
                        className="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[7px] -mt-[1px]"
                        style={{ borderTopColor: isSelected ? '#FFFFFF' : meta.pinBorder }}
                      />
                    </div>
                  </AdvancedMarker>
                );
              })}

              {selectedEntry && (
                <InfoWindow
                  position={selectedEntry.resolved.point}
                  onCloseClick={() => onSelectProperty(null)}
                  pixelOffset={[0, -38]}
                  maxWidth={290}
                >
                  <div className="w-[252px] text-slate-900 font-sans">
                    <div className="relative h-28 rounded-lg overflow-hidden bg-slate-100 mb-2">
                      <img
                        src={
                          selectedEntry.property.coverImageUrl ||
                          selectedEntry.property.galleryUrls?.[0] ||
                          getCategoryFallbackImage(selectedEntry.property.category)
                        }
                        alt={selectedEntry.property.title}
                        className="w-full h-full object-cover"
                      />
                      <span
                        className={`absolute top-2 left-2 inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold shadow-sm ${selectedEntry.meta.badgeClass}`}
                      >
                        {selectedEntry.meta.state === 'available' && (
                          <CheckCircle2 className="w-3 h-3" />
                        )}
                        {selectedEntry.meta.state === 'vacating_soon' && (
                          <Clock className="w-3 h-3" />
                        )}
                        {selectedEntry.meta.state === 'rented' && <Lock className="w-3 h-3" />}
                        <span>{selectedEntry.meta.label}</span>
                      </span>
                    </div>

                    <p className="font-bold text-xs text-slate-950 line-clamp-1">
                      {selectedEntry.property.title}
                    </p>
                    <p className="text-[11px] text-slate-600 flex items-center gap-1 mt-0.5 line-clamp-1">
                      <MapPin className="w-3 h-3 text-blue-600 shrink-0" />
                      <span>
                        {selectedEntry.property.locality}, {selectedEntry.property.city}
                      </span>
                    </p>

                    <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                      <div>
                        <span className="font-mono text-sm font-extrabold text-slate-950">
                          ₹{selectedEntry.property.monthlyRent.toLocaleString('en-IN')}
                        </span>
                        <span className="text-[10px] text-slate-500"> /mo</span>
                      </div>
                      <span className="text-[10px] text-slate-500">
                        {selectedEntry.resolved.isExactPin
                          ? lang === 'hi'
                            ? 'सटीक पिन'
                            : 'Exact Pin'
                          : lang === 'hi'
                          ? 'एरिया पिन'
                          : 'Locality Pin'}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onViewProperty(selectedEntry.property.propertyId)}
                      className="mt-2.5 w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
                    >
                      <span>{lang === 'hi' ? 'पूरा विवरण और बुकिंग' : 'View Details & Book'}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </InfoWindow>
              )}
            </GoogleMap>
          </APIProvider>

          {properties.length === 0 && (
            <div className="pointer-events-none absolute inset-x-4 top-4 flex justify-center">
              <div className="bg-slate-900/90 text-white px-4 py-2 rounded-xl text-xs font-medium shadow-lg">
                {lang === 'hi'
                  ? 'इस फ़िल्टर के लिए कोई स्पेस नहीं मिला — फ़िल्टर बदलकर देखें।'
                  : 'No listed spaces match this filter — adjust filters to explore.'}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Always-Visible Accessible Status Legend */}
      <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-950/70 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-3 sm:gap-4">
          <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-800 dark:text-emerald-300">
            <span className="w-5 h-5 rounded-md bg-emerald-600 text-white inline-flex items-center justify-center">
              <CheckCircle2 className="w-3.5 h-3.5" />
            </span>
            <span>
              {lang === 'hi' ? 'खाली है (उपलब्ध)' : 'Available Now'} ({counts.available})
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-amber-800 dark:text-amber-300">
            <span className="w-5 h-5 rounded-md bg-amber-500 text-slate-950 inline-flex items-center justify-center">
              <Clock className="w-3.5 h-3.5" />
            </span>
            <span>
              {lang === 'hi' ? 'जल्द खाली होने वाला' : 'Vacating Soon'} ({counts.vacatingSoon})
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 font-semibold text-rose-800 dark:text-rose-300">
            <span className="w-5 h-5 rounded-md bg-rose-600 text-white inline-flex items-center justify-center">
              <Lock className="w-3.5 h-3.5" />
            </span>
            <span>
              {lang === 'hi' ? 'बुक है (किराए पर)' : 'Booked / Rented'} ({counts.rented})
            </span>
          </span>
        </div>

        <span className="text-[11px] text-slate-500 dark:text-slate-400">
          {lang === 'hi'
            ? 'किसी भी पिन पर क्लिक करके विवरण देखें'
            : 'Click any map pin to view status, vacating date & rent'}
        </span>
      </div>
    </div>
  );
}
