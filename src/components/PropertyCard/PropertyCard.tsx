import React from 'react';
import { Bath, BedDouble, CheckCircle2, Clock, Heart, Lock, MapPin, Maximize2, Sparkles } from 'lucide-react';
import { Property } from '@/src/types';
import { getCategoryFallbackImage } from '@/src/data/mpLocations';
import { useLanguage } from '@/src/contexts/LanguageContext';
import { getAvailabilityMeta } from '@/src/utils/availability';

interface PropertyCardProps {
  property: Property;
  isFavourite?: boolean;
  onToggleFavourite?: (propertyId: string) => void;
  onViewDetails: (propertyId: string) => void;
}

export function PropertyCard({
  property,
  isFavourite = false,
  onToggleFavourite,
  onViewDetails,
}: PropertyCardProps) {
  const { lang, t } = useLanguage();
  const coverUrl = property.coverImageUrl || property.galleryUrls?.[0] || getCategoryFallbackImage(property.category);
  const categoryLabel = property.category.replace('_', ' / ');
  const availMeta = getAvailabilityMeta(property, lang);
  const isRented = availMeta.state === 'rented';

  return (
    <article
      className={`group bg-white dark:bg-slate-900 rounded-xl border overflow-hidden shadow-sm hover:shadow-md hover:-translate-y-0.5 hover:border-blue-400 dark:hover:border-blue-500 hover:ring-2 hover:ring-blue-500/15 active:scale-[0.99] transition-all duration-200 flex flex-col ${
        property.isFeaturedTop
          ? 'border-amber-400 ring-2 ring-amber-300/60'
          : 'border-slate-200 dark:border-slate-800'
      }`}
    >
      {/* Image Frame */}
      <div className="relative aspect-[16/10] bg-slate-100 dark:bg-slate-800 overflow-hidden">
        <img
          src={coverUrl}
          alt={property.title}
          referrerPolicy="no-referrer"
          onError={(e) => {
            const target = e.currentTarget;
            if (!target.dataset.fallbackApplied) {
              target.dataset.fallbackApplied = '1';
              target.src = getCategoryFallbackImage(property.category);
            }
          }}
          className={`w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300 cursor-pointer ${
            isRented ? 'opacity-85' : ''
          }`}
          onClick={() => onViewDetails(property.propertyId)}
        />
        <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-bold tracking-tight shadow-xs ${availMeta.badgeClass}`}
          >
            {availMeta.state === 'available' && <CheckCircle2 className="w-3.5 h-3.5" />}
            {availMeta.state === 'vacating_soon' && <Clock className="w-3.5 h-3.5" />}
            {availMeta.state === 'rented' && <Lock className="w-3.5 h-3.5" />}
            <span>{availMeta.label}</span>
          </span>
          {property.isFeaturedTop && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-amber-400 text-slate-950 text-xs font-extrabold shadow-xs">
              <Sparkles className="w-3 h-3" />
              {t('topFeatured')}
            </span>
          )}
        </div>

        {onToggleFavourite && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onToggleFavourite(property.propertyId);
            }}
            title={
              isFavourite
                ? lang === 'hi'
                  ? 'पसंदीदा से हटाएं'
                  : 'Remove from Favorites'
                : lang === 'hi'
                ? 'पसंदीदा में सेव करें'
                : 'Save to Favorites'
            }
            aria-label={isFavourite ? 'Remove from favourites' : 'Save to favourites'}
            className={`absolute top-3 right-3 w-9 h-9 rounded-full flex items-center justify-center shadow-md transform-gpu transition-all duration-200 hover:scale-110 active:scale-95 ${
              isFavourite
                ? 'bg-rose-600 text-white ring-2 ring-white/80'
                : 'bg-[#04252e]/75 text-white hover:bg-rose-600'
            }`}
          >
            <Heart className={`w-4 h-4 ${isFavourite ? 'fill-current' : ''}`} />
          </button>
        )}
      </div>

      {/* Body */}
      <div className="p-4 flex-1 flex flex-col">
        {/* Unboxed metadata row */}
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 mb-1.5">
          <span className="capitalize truncate">{categoryLabel} · {property.propertyType}</span>
          {property.verifiedBadge && (
            <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold shrink-0">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {t('verified')}
            </span>
          )}
        </div>

        <h3
          onClick={() => onViewDetails(property.propertyId)}
          className="font-display text-base font-bold text-slate-900 dark:text-white line-clamp-1 cursor-pointer hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
        >
          {property.title}
        </h3>

        <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1 line-clamp-1">
          <MapPin className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
          <span>{property.locality}, {property.city}, {property.district}</span>
        </p>

        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-baseline justify-between gap-2">
          <p className="text-lg font-extrabold text-blue-600 dark:text-blue-400 tabular-nums">
            ₹{Number(property.monthlyRent).toLocaleString('en-IN')}
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400 ml-1">{t('perMonth')}</span>
          </p>
        </div>

        {/* Specs */}
        <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 tabular-nums">
          <span className="inline-flex items-center gap-1">
            <BedDouble className="w-3.5 h-3.5 text-slate-400" />
            {property.bedrooms} Bed
          </span>
          <span className="inline-flex items-center gap-1">
            <Bath className="w-3.5 h-3.5 text-slate-400" />
            {property.bathrooms} Bath
          </span>
          <span className="inline-flex items-center gap-1">
            <Maximize2 className="w-3.5 h-3.5 text-slate-400" />
            {property.areaSqFt} Sq.Ft.
          </span>
        </div>

        <button
          type="button"
          onClick={() => onViewDetails(property.propertyId)}
          className="mt-4 w-full py-2 px-4 rounded-lg bg-slate-900 dark:bg-blue-600 text-white text-xs font-semibold hover:bg-blue-600 dark:hover:bg-blue-500 active:scale-[0.98] transition-all"
        >
          {t('viewDetails')}
        </button>
      </div>
    </article>
  );
}
