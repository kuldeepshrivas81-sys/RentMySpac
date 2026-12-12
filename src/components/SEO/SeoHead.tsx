import React from 'react';
import { Helmet } from 'react-helmet-async';
import { useLanguage } from '@/src/contexts/LanguageContext';
import { useSettings } from '@/src/contexts/SettingsContext';
import { HERO_HOME_FOR_RENT_IMAGE } from '@/src/data/mediaAssets';

export interface SeoHeadProps {
  title: string;
  description: string;
  ogTitle?: string;
  ogDescription?: string;
  ogType?: 'website' | 'article' | 'product';
  imageUrl?: string;
  path?: string;
  noIndex?: boolean;
  structuredData?: Record<string, unknown> | Array<Record<string, unknown>>;
}

function toAbsoluteUrl(urlOrPath: string, origin: string): string {
  if (!urlOrPath) return '';
  if (/^https?:\/\//i.test(urlOrPath)) return urlOrPath;
  if (!origin) return urlOrPath;
  try {
    return new URL(urlOrPath, origin).toString();
  } catch {
    return urlOrPath;
  }
}

export function SeoHead({
  title,
  description,
  ogTitle,
  ogDescription,
  ogType = 'website',
  imageUrl,
  path,
  noIndex = false,
  structuredData,
}: SeoHeadProps) {
  const { lang } = useLanguage();
  const { settings } = useSettings();

  const brandName = settings.brandName || 'RentMySpace';
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const currentPath =
    path || (typeof window !== 'undefined' ? window.location.pathname : '/');
  const canonicalUrl = origin ? `${origin}${currentPath}` : currentPath;

  const resolvedOgTitle = ogTitle || title;
  const resolvedOgDescription = ogDescription || description;
  const resolvedImage = toAbsoluteUrl(
    imageUrl || HERO_HOME_FOR_RENT_IMAGE,
    origin
  );

  return (
    <Helmet prioritizeSeoTags>
      <html lang={lang} />
      <title>{title}</title>
      <meta name="description" content={description} />
      {noIndex ? (
        <meta name="robots" content="noindex, nofollow" />
      ) : (
        <meta name="robots" content="index, follow" />
      )}
      {canonicalUrl && <link rel="canonical" href={canonicalUrl} />}

      {/* Open Graph */}
      <meta property="og:type" content={ogType} />
      <meta property="og:site_name" content={brandName} />
      <meta property="og:locale" content={lang === 'hi' ? 'hi_IN' : 'en_IN'} />
      <meta property="og:title" content={resolvedOgTitle} />
      <meta property="og:description" content={resolvedOgDescription} />
      {canonicalUrl && <meta property="og:url" content={canonicalUrl} />}
      {resolvedImage && <meta property="og:image" content={resolvedImage} />}

      {/* Twitter / X Cards */}
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={resolvedOgTitle} />
      <meta name="twitter:description" content={resolvedOgDescription} />
      {resolvedImage && <meta name="twitter:image" content={resolvedImage} />}

      {/* Schema.org JSON-LD */}
      {structuredData && (
        <script type="application/ld+json">
          {JSON.stringify(structuredData)}
        </script>
      )}
    </Helmet>
  );
}
