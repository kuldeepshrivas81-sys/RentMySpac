import { OccupancyStatus, Property } from '@/src/types';
import { Language } from '@/src/data/i18n';

export type AvailabilityState = OccupancyStatus; // 'available' | 'vacating_soon' | 'rented'

/**
 * Resolves the canonical 3-state availability of a property.
 * - 'rented' (Booked / Occupied)
 * - 'vacating_soon' (Currently occupied but becoming vacant soon, optionally with a vacatingDate)
 * - 'available' (Vacant & immediately ready to rent)
 */
export function getPropertyAvailability(property: Pick<Property, 'status' | 'occupancyStatus' | 'vacatingDate'>): AvailabilityState {
  if (property.occupancyStatus === 'vacating_soon') {
    return 'vacating_soon';
  }
  if (property.status === 'rented' || property.occupancyStatus === 'rented') {
    return 'rented';
  }
  return 'available';
}

export function formatShortDate(dateStr?: string, lang: Language = 'en'): string {
  if (!dateStr) return '';
  const parsed = new Date(`${dateStr}T00:00:00`);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
    day: 'numeric',
    month: 'short',
  });
}

export interface AvailabilityMeta {
  state: AvailabilityState;
  label: string;
  shortLabel: string;
  dateTag: string;
  badgeClass: string;
  pinBg: string;
  pinBorder: string;
  pinText: string;
  accentHex: string;
}

export function getAvailabilityMeta(
  property: Pick<Property, 'status' | 'occupancyStatus' | 'vacatingDate'>,
  lang: Language = 'en'
): AvailabilityMeta {
  const state = getPropertyAvailability(property);
  const formattedDate = formatShortDate(property.vacatingDate, lang);

  if (state === 'vacating_soon') {
    return {
      state,
      label: lang === 'hi'
        ? formattedDate
          ? `${formattedDate} को खाली होगा`
          : 'जल्द खाली होने वाला है'
        : formattedDate
        ? `Vacating ${formattedDate}`
        : 'Vacating Soon',
      shortLabel: lang === 'hi' ? 'जल्द खाली' : 'Vacating Soon',
      dateTag: formattedDate,
      badgeClass: 'bg-amber-500 text-slate-950 border border-amber-600/30',
      pinBg: '#D97706',
      pinBorder: '#92400E',
      pinText: '#FFFFFF',
      accentHex: '#D97706',
    };
  }

  if (state === 'rented') {
    return {
      state,
      label: lang === 'hi' ? 'बुक है (किराए पर)' : 'Booked / Rented',
      shortLabel: lang === 'hi' ? 'बुक है' : 'Booked',
      dateTag: '',
      badgeClass: 'bg-rose-600 text-white border border-rose-700/40',
      pinBg: '#DC2626',
      pinBorder: '#991B1B',
      pinText: '#FFFFFF',
      accentHex: '#DC2626',
    };
  }

  return {
    state,
    label: lang === 'hi' ? 'खाली है (उपलब्ध)' : 'Available Now',
    shortLabel: lang === 'hi' ? 'खाली है' : 'Available',
    dateTag: '',
    badgeClass: 'bg-emerald-600 text-white border border-emerald-700/40',
    pinBg: '#059669',
    pinBorder: '#065F46',
    pinText: '#FFFFFF',
    accentHex: '#059669',
  };
}

export function formatCompactRent(amount: number): string {
  const num = Number(amount) || 0;
  if (num >= 100000) {
    return `₹${(num / 100000).toFixed(num % 100000 === 0 ? 0 : 1)}L`;
  }
  if (num >= 1000) {
    return `₹${(num / 1000).toFixed(num % 1000 === 0 ? 0 : 1)}k`;
  }
  return `₹${num}`;
}
