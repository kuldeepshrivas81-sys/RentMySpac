import React, { useEffect } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  Heart,
  Lock,
  MapPin,
  Trash2,
  X,
} from 'lucide-react';
import { Property } from '@/src/types';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLanguage } from '@/src/contexts/LanguageContext';
import { getCategoryFallbackImage } from '@/src/data/mpLocations';
import { getAvailabilityMeta } from '@/src/utils/availability';

interface FavoritesModalProps {
  open: boolean;
  properties: Property[];
  favouriteIds: Set<string>;
  onClose: () => void;
  onToggleFavourite: (propertyId: string) => void;
  onClearAll?: () => void;
  onViewProperty: (propertyId: string) => void;
  onBrowseProperties: () => void;
  onOpenAuth: () => void;
}

export function FavoritesModal({
  open,
  properties,
  favouriteIds,
  onClose,
  onToggleFavourite,
  onClearAll,
  onViewProperty,
  onBrowseProperties,
  onOpenAuth,
}: FavoritesModalProps) {
  const { firebaseUser } = useAuth();
  const { lang, t } = useLanguage();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const savedProperties = properties.filter((p) => favouriteIds.has(p.propertyId));

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-[#f6ede3] dark:bg-slate-900 rounded-2xl border border-amber-900/25 dark:border-slate-700 max-w-2xl w-full shadow-2xl overflow-hidden my-auto">
        {/* Header */}
        <div className="bg-[#04252e] text-white px-6 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/20 border border-rose-400/40 text-rose-300 flex items-center justify-center shrink-0">
              <Heart className="w-5 h-5 fill-current" />
            </div>
            <div>
              <h2 className="font-display text-lg font-extrabold leading-tight flex items-center gap-2">
                <span>{lang === 'hi' ? 'मेरी पसंदीदा प्रॉपर्टीज़' : 'My Favorite Properties'}</span>
                <span className="px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-xs font-extrabold tabular-nums">
                  {savedProperties.length}
                </span>
              </h2>
              <p className="text-xs text-teal-100/85 mt-0.5">
                {lang === 'hi'
                  ? 'जिन प्रॉपर्टी पर आपने ❤️ दबाया है, वे यहाँ सुरक्षित हैं'
                  : 'All rooms, homes, shops & spaces you bookmarked with a heart'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close favorites"
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 max-h-[70vh] overflow-y-auto space-y-4">
          {!firebaseUser && savedProperties.length > 0 && (
            <div className="p-3 rounded-xl bg-amber-100/75 dark:bg-amber-950/40 border border-amber-700/20 dark:border-amber-800/60 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-amber-950 dark:text-amber-100 font-medium">
                {lang === 'hi'
                  ? 'आपकी पसंदीदा प्रॉपर्टी इस डिवाइस पर सेव हैं। सभी डिवाइस पर सिंक करने के लिए साइन इन करें।'
                  : 'Saved on this device. Sign in to sync your favorites across all devices.'}
              </span>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAuth();
                }}
                className="px-3 py-1 rounded-lg bg-[#04252e] hover:bg-teal-900 text-white font-bold transition-colors shrink-0"
              >
                {lang === 'hi' ? 'साइन इन करें' : 'Sign In'}
              </button>
            </div>
          )}

          {savedProperties.length === 0 ? (
            <div className="py-10 text-center space-y-3">
              <div className="w-14 h-14 rounded-2xl bg-rose-100 dark:bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
                <Heart className="w-7 h-7" />
              </div>
              <h3 className="font-display text-base sm:text-lg font-extrabold text-slate-900 dark:text-white">
                {lang === 'hi' ? 'अभी कोई पसंदीदा प्रॉपर्टी सेव नहीं है' : 'No Favorite Properties Saved Yet'}
              </h3>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 max-w-md mx-auto">
                {lang === 'hi'
                  ? 'किसी भी प्रॉपर्टी कार्ड पर ❤️ आइकन दबाकर उसे अपनी पसंदीदा सूची में तुरंत जोड़ें।'
                  : 'Tap the heart icon on any room, shop, home, or office to keep it saved right here for quick comparison.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onBrowseProperties();
                }}
                className="mt-2 inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#04252e] hover:bg-teal-900 text-white text-xs sm:text-sm font-bold transition-colors"
              >
                <Building2 className="w-4 h-4 text-amber-300" />
                <span>{lang === 'hi' ? 'प्रॉपर्टीज़ देखें' : 'Browse Spaces'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {savedProperties.map((prop) => {
                const coverUrl =
                  prop.coverImageUrl ||
                  prop.galleryUrls?.[0] ||
                  getCategoryFallbackImage(prop.category);
                const availMeta = getAvailabilityMeta(prop, lang);
                return (
                  <div
                    key={prop.propertyId}
                    className="rounded-xl bg-[#efe4d7] dark:bg-slate-800/80 border border-amber-900/15 dark:border-slate-700 p-3 flex flex-col sm:flex-row gap-3.5 items-stretch sm:items-center hover:border-[#04252e]/40 transition-colors"
                  >
                    <img
                      src={coverUrl}
                      alt={prop.title}
                      onClick={() => {
                        onClose();
                        onViewProperty(prop.propertyId);
                      }}
                      className="w-full sm:w-28 h-32 sm:h-24 rounded-lg object-cover shrink-0 cursor-pointer border border-amber-900/10"
                    />
                    <div className="flex-1 min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${availMeta.badgeClass}`}
                        >
                          {availMeta.state === 'available' && <CheckCircle2 className="w-3 h-3" />}
                          {availMeta.state === 'vacating_soon' && <Clock className="w-3 h-3" />}
                          {availMeta.state === 'rented' && <Lock className="w-3 h-3" />}
                          <span>{availMeta.label}</span>
                        </span>
                        <span className="text-[11px] font-semibold uppercase text-slate-600 dark:text-slate-400">
                          {prop.category.replace('_', ' ')}
                        </span>
                      </div>

                      <h4
                        onClick={() => {
                          onClose();
                          onViewProperty(prop.propertyId);
                        }}
                        className="font-display text-sm font-bold text-slate-900 dark:text-white truncate cursor-pointer hover:text-[#772201] dark:hover:text-amber-300"
                      >
                        {prop.title}
                      </h4>

                      <p className="text-xs text-slate-700 dark:text-slate-300 flex items-center gap-1 truncate">
                        <MapPin className="w-3.5 h-3.5 text-[#772201] dark:text-amber-400 shrink-0" />
                        <span>
                          {prop.locality}, {prop.city}, {prop.district}
                        </span>
                      </p>

                      <p className="text-sm font-extrabold text-[#04252e] dark:text-teal-300 tabular-nums">
                        ₹{Number(prop.monthlyRent).toLocaleString('en-IN')}
                        <span className="text-[11px] font-medium text-slate-600 dark:text-slate-400 ml-1">
                          {t('perMonth')}
                        </span>
                      </p>
                    </div>

                    <div className="flex sm:flex-col items-center justify-end gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onClose();
                          onViewProperty(prop.propertyId);
                        }}
                        className="flex-1 sm:flex-none px-3.5 py-2 rounded-lg bg-[#04252e] hover:bg-teal-900 text-white text-xs font-bold transition-colors whitespace-nowrap"
                      >
                        {t('viewDetails')}
                      </button>
                      <button
                        type="button"
                        onClick={() => onToggleFavourite(prop.propertyId)}
                        title={lang === 'hi' ? 'पसंदीदा से हटाएं' : 'Remove from Favorites'}
                        className="inline-flex items-center justify-center gap-1 px-3 py-2 rounded-lg bg-rose-100 hover:bg-rose-200 dark:bg-rose-500/20 dark:hover:bg-rose-500/30 text-rose-700 dark:text-rose-300 text-xs font-bold transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{lang === 'hi' ? 'हटाएं' : 'Remove'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        {savedProperties.length > 0 && (
          <div className="px-6 py-3.5 border-t border-amber-900/15 dark:border-slate-800 bg-[#ede0d2] dark:bg-slate-950/60 flex items-center justify-between gap-3">
            {onClearAll ? (
              <button
                type="button"
                onClick={onClearAll}
                className="text-xs font-bold text-rose-700 dark:text-rose-400 hover:underline"
              >
                {lang === 'hi' ? 'सभी पसंदीदा हटाएं' : 'Clear All Favorites'}
              </button>
            ) : (
              <span />
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-[#04252e] hover:bg-teal-900 text-white text-xs font-bold transition-colors"
            >
              {lang === 'hi' ? 'बंद करें' : 'Done'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
