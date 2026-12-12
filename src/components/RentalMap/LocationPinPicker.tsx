import React, { useEffect, useState } from 'react';
import {
  AdvancedMarker,
  APIProvider,
  Map as GoogleMap,
  MapMouseEvent,
  useMap,
} from '@vis.gl/react-google-maps';
import { Crosshair, MapPin, RotateCcw } from 'lucide-react';
import { getDistrictCenter, LatLngPoint } from '@/src/data/mpLocations';

interface LocationPinPickerProps {
  district: string;
  latitude?: number;
  longitude?: number;
  onChange: (coords: { latitude?: number; longitude?: number }) => void;
}

function PickerCameraController({ center }: { center: LatLngPoint | null }) {
  const map = useMap();
  useEffect(() => {
    if (!map || !center) return;
    map.panTo(center);
    map.setZoom(13);
  }, [map, center]);
  return null;
}

export function LocationPinPicker({
  district,
  latitude,
  longitude,
  onChange,
}: LocationPinPickerProps) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';
  const [quotaFallback, setQuotaFallback] = useState(false);
  const [cameraCenter, setCameraCenter] = useState<LatLngPoint | null>(null);
  const [locating, setLocating] = useState(false);

  const hasExactPin =
    typeof latitude === 'number' &&
    typeof longitude === 'number' &&
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    (latitude !== 0 || longitude !== 0);

  const districtCenter = getDistrictCenter(district);
  const initialCenter = hasExactPin ? { lat: latitude!, lng: longitude! } : districtCenter;

  useEffect(() => {
    const onQuota = () => setQuotaFallback(true);
    window.addEventListener('gmp-quota-exceeded', onQuota);
    return () => window.removeEventListener('gmp-quota-exceeded', onQuota);
  }, []);

  const handleMapClick = (e: MapMouseEvent) => {
    const latLng = e.detail?.latLng;
    if (!latLng) return;
    onChange({
      latitude: Number(latLng.lat.toFixed(6)),
      longitude: Number(latLng.lng.toFixed(6)),
    });
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = {
          lat: Number(pos.coords.latitude.toFixed(6)),
          lng: Number(pos.coords.longitude.toFixed(6)),
        };
        onChange({ latitude: next.lat, longitude: next.lng });
        setCameraCenter(next);
        setLocating(false);
      },
      () => {
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleCenterDistrict = () => {
    const next = getDistrictCenter(district);
    setCameraCenter({ ...next });
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-blue-600" />
            <span>Pin Exact Property Location on Map (Optional but Recommended)</span>
          </p>
          <p className="text-[11px] text-slate-600 mt-0.5">
            Click anywhere on the map to drop the pin so tenants can spot your space on the live availability map.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleCenterDistrict}
            className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
          >
            Center on {district || 'MP'}
          </button>
          <button
            type="button"
            onClick={handleUseMyLocation}
            disabled={locating}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600 text-white text-[11px] font-semibold hover:bg-blue-700 disabled:opacity-60"
          >
            <Crosshair className="w-3 h-3" />
            <span>{locating ? 'Locating...' : 'Use GPS'}</span>
          </button>
          {hasExactPin && (
            <button
              type="button"
              onClick={() => onChange({ latitude: undefined, longitude: undefined })}
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-lg bg-white border border-slate-200 text-[11px] font-semibold text-rose-600 hover:bg-rose-50"
              title="Clear exact pin"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>

      {apiKey && !quotaFallback ? (
        <div className="w-full h-60 rounded-xl overflow-hidden border border-slate-200 bg-white">
          <APIProvider apiKey={apiKey} libraries={['marker']} region="IN">
            <GoogleMap
              mapId="DEMO_MAP_ID"
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              defaultCenter={initialCenter}
              defaultZoom={hasExactPin ? 15 : 12}
              gestureHandling="greedy"
              streetViewControl={false}
              mapTypeControl={false}
              onClick={handleMapClick}
              style={{ width: '100%', height: '100%' }}
            >
              <PickerCameraController center={cameraCenter} />
              {hasExactPin && (
                <AdvancedMarker position={{ lat: latitude!, lng: longitude! }}>
                  <div className="flex flex-col items-center">
                    <div className="px-2.5 py-1 rounded-lg bg-blue-600 text-white text-[11px] font-bold shadow-lg border-2 border-white flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" />
                      <span>Property Pin</span>
                    </div>
                    <div className="w-0 h-0 border-l-[6px] border-l-transparent border-r-[6px] border-r-transparent border-t-[7px] border-t-blue-600 -mt-[1px]" />
                  </div>
                </AdvancedMarker>
              )}
            </GoogleMap>
          </APIProvider>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Latitude</label>
            <input
              type="number"
              step="0.000001"
              value={latitude ?? ''}
              onChange={(e) =>
                onChange({
                  latitude: e.target.value ? Number(e.target.value) : undefined,
                  longitude,
                })
              }
              placeholder={String(districtCenter.lat)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-mono"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-slate-700 mb-1">Longitude</label>
            <input
              type="number"
              step="0.000001"
              value={longitude ?? ''}
              onChange={(e) =>
                onChange({
                  latitude,
                  longitude: e.target.value ? Number(e.target.value) : undefined,
                })
              }
              placeholder={String(districtCenter.lng)}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-mono"
            />
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
        {hasExactPin ? (
          <span className="font-mono text-emerald-700 font-semibold">
            Pinned: {latitude?.toFixed(5)}, {longitude?.toFixed(5)}
          </span>
        ) : (
          <span>
            No exact pin yet — will appear near <strong>{district || 'selected city'}</strong> center until pinned.
          </span>
        )}
      </div>
    </div>
  );
}
