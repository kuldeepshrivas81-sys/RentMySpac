import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, Expand, X } from 'lucide-react';
import { getCategoryFallbackImage } from '@/src/data/mpLocations';

interface PropertyGalleryProps {
  images: string[];
  title: string;
  category: string;
}

export function PropertyGallery({ images, title, category }: PropertyGalleryProps) {
  const validImages = images.length > 0 ? images : [getCategoryFallbackImage(category)];
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  const safeIndex = Math.min(activeIndex, validImages.length - 1);
  const currentUrl = validImages[safeIndex];

  const prev = () => setActiveIndex((i) => (i - 1 + validImages.length) % validImages.length);
  const next = () => setActiveIndex((i) => (i + 1) % validImages.length);

  return (
    <div>
      <div className="relative aspect-[16/9] rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
        <img
          src={currentUrl}
          alt={`${title} — photo ${safeIndex + 1}`}
          referrerPolicy="no-referrer"
          onError={(e) => {
            const target = e.currentTarget;
            if (!target.dataset.fallbackApplied) {
              target.dataset.fallbackApplied = '1';
              target.src = getCategoryFallbackImage(category);
            }
          }}
          className="w-full h-full object-cover"
        />

        {validImages.length > 1 && (
          <>
            <button
              type="button"
              onClick={prev}
              aria-label="Previous image"
              className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-slate-900/65 text-white flex items-center justify-center hover:bg-slate-900"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={next}
              aria-label="Next image"
              className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-slate-900/65 text-white flex items-center justify-center hover:bg-slate-900"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}

        <button
          type="button"
          onClick={() => setLightboxOpen(true)}
          className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900/75 text-white text-xs font-medium hover:bg-slate-900"
        >
          <Expand className="w-3.5 h-3.5" />
          <span>{safeIndex + 1} / {validImages.length}</span>
        </button>
      </div>

      {validImages.length > 1 && (
        <div className="mt-3 grid grid-cols-5 sm:grid-cols-8 gap-2">
          {validImages.map((url, idx) => (
            <button
              key={`${url}-${idx}`}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`aspect-[4/3] rounded-lg overflow-hidden border-2 transition-all ${
                idx === safeIndex ? 'border-blue-600' : 'border-transparent opacity-70 hover:opacity-100'
              }`}
            >
              <img
                src={url}
                alt={`${title} thumbnail ${idx + 1}`}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </button>
          ))}
        </div>
      )}

      {lightboxOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/90 flex items-center justify-center p-4">
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            className="absolute top-4 right-4 p-2 rounded-full bg-white/10 text-white hover:bg-white/20"
            aria-label="Close gallery"
          >
            <X className="w-6 h-6" />
          </button>
          <div className="relative max-w-5xl w-full flex items-center justify-center">
            {validImages.length > 1 && (
              <button
                type="button"
                onClick={prev}
                className="mr-3 p-2.5 rounded-full bg-white/10 text-white hover:bg-white/20"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
            )}
            <img
              src={currentUrl}
              alt={`${title} full view`}
              referrerPolicy="no-referrer"
              className="max-h-[82vh] max-w-full rounded-xl object-contain"
            />
            {validImages.length > 1 && (
              <button
                type="button"
                onClick={next}
                className="ml-3 p-2.5 rounded-full bg-white/10 text-white hover:bg-white/20"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
