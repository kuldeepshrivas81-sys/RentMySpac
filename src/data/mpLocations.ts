import { LocationItem, PropertyCategory, SubscriptionPlan, WebsiteSettings } from '@/src/types';
import { CATEGORY_PHOTO_MAP, resolveCategoryPhoto } from '@/src/data/mediaAssets';

export const MP_DISTRICTS: string[] = [
  'Gwalior',
  'Bhopal',
  'Indore',
  'Jabalpur',
  'Ujjain',
  'Sagar',
  'Rewa',
  'Morena',
  'Shivpuri',
  'Satna',
  'Dewas',
  'Ratlam',
  'Singrauli',
  'Katni',
  'Chhindwara',
  'Vidisha',
  'Damoh',
  'Mandsaur',
  'Neemuch',
  'Narmadapuram',
  'Khargone',
  'Khandwa',
  'Sehore',
  'Betul',
  'Seoni',
  'Datia',
  'Bhind',
  'Guna',
  'Ashoknagar',
  'Tikamgarh',
  'Chhatarpur',
  'Panna',
  'Shahdol',
  'Sidhi',
  'Umaria',
  'Anuppur',
  'Balaghat',
  'Mandla',
  'Dindori',
  'Narsinghpur',
  'Raisen',
  'Rajgarh',
  'Shajapur',
  'Agar Malwa',
  'Jhabua',
  'Alirajpur',
  'Barwani',
  'Burhanpur',
  'Harda',
  'Niwari',
  'Maihar',
  'Mauganj',
  'Pandhurna',
];

export const DEFAULT_POPULAR_LOCATIONS: LocationItem[] = [
  { locationId: 'loc-gwalior', state: 'Madhya Pradesh', district: 'Gwalior', city: 'Gwalior', isPopular: true, isActive: true },
  { locationId: 'loc-bhopal', state: 'Madhya Pradesh', district: 'Bhopal', city: 'Bhopal', isPopular: true, isActive: true },
  { locationId: 'loc-indore', state: 'Madhya Pradesh', district: 'Indore', city: 'Indore', isPopular: true, isActive: true },
  { locationId: 'loc-jabalpur', state: 'Madhya Pradesh', district: 'Jabalpur', city: 'Jabalpur', isPopular: true, isActive: true },
  { locationId: 'loc-ujjain', state: 'Madhya Pradesh', district: 'Ujjain', city: 'Ujjain', isPopular: true, isActive: true },
  { locationId: 'loc-sagar', state: 'Madhya Pradesh', district: 'Sagar', city: 'Sagar', isPopular: true, isActive: true },
  { locationId: 'loc-rewa', state: 'Madhya Pradesh', district: 'Rewa', city: 'Rewa', isPopular: true, isActive: true },
  { locationId: 'loc-morena', state: 'Madhya Pradesh', district: 'Morena', city: 'Morena', isPopular: true, isActive: true },
  { locationId: 'loc-shivpuri', state: 'Madhya Pradesh', district: 'Shivpuri', city: 'Shivpuri', isPopular: true, isActive: true },
];

export const DEFAULT_CATEGORIES: PropertyCategory[] = [
  { categoryId: 'cat-rooms', nameEn: 'Rooms', nameHi: 'कमरे', slug: 'rooms', isActive: true, sortOrder: 1, imageUrl: CATEGORY_PHOTO_MAP.rooms },
  { categoryId: 'cat-shops', nameEn: 'Shops', nameHi: 'दुकानें', slug: 'shops', isActive: true, sortOrder: 2, imageUrl: CATEGORY_PHOTO_MAP.shops },
  { categoryId: 'cat-houses', nameEn: 'Houses', nameHi: 'मकान', slug: 'houses', isActive: true, sortOrder: 3, imageUrl: CATEGORY_PHOTO_MAP.houses },
  { categoryId: 'cat-flats', nameEn: 'Flats', nameHi: 'फ्लैट', slug: 'flats', isActive: true, sortOrder: 4, imageUrl: CATEGORY_PHOTO_MAP.flats },
  { categoryId: 'cat-offices', nameEn: 'Offices', nameHi: 'कार्यालय', slug: 'offices', isActive: true, sortOrder: 5, imageUrl: CATEGORY_PHOTO_MAP.offices },
  { categoryId: 'cat-commercial', nameEn: 'Commercial Spaces', nameHi: 'व्यावसायिक स्थान', slug: 'commercial', isActive: true, sortOrder: 6, imageUrl: CATEGORY_PHOTO_MAP.commercial },
  { categoryId: 'cat-pg', nameEn: 'PG / Hostels', nameHi: 'पीजी / हॉस्टल', slug: 'pg_hostels', isActive: true, sortOrder: 7, imageUrl: CATEGORY_PHOTO_MAP.pg_hostels },
  { categoryId: 'cat-warehouses', nameEn: 'Warehouses', nameHi: 'वेयरहाउस', slug: 'warehouses', isActive: true, sortOrder: 8, imageUrl: CATEGORY_PHOTO_MAP.warehouses },
  { categoryId: 'cat-godowns', nameEn: 'Godowns', nameHi: 'गोदाम', slug: 'godowns', isActive: true, sortOrder: 9, imageUrl: CATEGORY_PHOTO_MAP.godowns },
  { categoryId: 'cat-others', nameEn: 'Others', nameHi: 'अन्य', slug: 'others', isActive: true, sortOrder: 10, imageUrl: CATEGORY_PHOTO_MAP.others },
];

export const DEFAULT_SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    planId: 'plan-free',
    name: 'Free Basic',
    priceInr: 0,
    durationDays: 15,
    maxImages: 5,
    description: 'Zero-cost 15-day starter listing for single rooms, PGs & local rentals across MP.',
    isFree: true,
    isActive: true,
    sortOrder: 0,
  },
  {
    planId: 'plan-starter',
    name: 'Starter',
    priceInr: 49,
    durationDays: 7,
    maxImages: 8,
    description: 'Fast 7-day active listing ideal for single rooms, shops, and urgent rentals.',
    isFree: false,
    isActive: true,
    sortOrder: 1,
  },
  {
    planId: 'plan-standard',
    name: 'Standard',
    priceInr: 149,
    durationDays: 30,
    maxImages: 15,
    description: 'Full 30-day visibility with up to 15 photos and priority MP search placement.',
    isFree: false,
    isActive: true,
    sortOrder: 2,
  },
  {
    planId: 'plan-premium',
    name: 'Premium',
    priceInr: 349,
    durationDays: 90,
    maxImages: 15,
    description: 'Extended 90-day visibility for commercial spaces, warehouses, flats, and homes.',
    isFree: false,
    isActive: true,
    sortOrder: 3,
  },
  {
    planId: 'plan-enterprise',
    name: 'Enterprise Pro',
    priceInr: 899,
    durationDays: 365,
    maxImages: 15,
    description: 'Full-year 365-day listing coverage with dedicated support for commercial & multi-unit owners.',
    isFree: false,
    isActive: true,
    sortOrder: 4,
  },
];

export const DEFAULT_WEBSITE_SETTINGS: Omit<WebsiteSettings, 'updatedAt'> = {
  brandName: 'RentMySpace',
  taglineEn: 'Room, Shop, Home, Office & More – Rent Easily, Safely & Smartly!',
  taglineHi: 'कमरा, दुकान, घर, ऑफिस और बहुत कुछ – आसानी से, सुरक्षित और स्मार्ट तरीके से किराए पर लें!',
  supportEmail: 'support@rentmyspace.in',
  supportPhone: '+91 751 400 2200',
  whatsappSupport: '+91 751 400 2200',
  cityFocus: 'Madhya Pradesh',
  requireAdminApproval: true,
  maintenanceMode: false,
  topListingExtraChargeInr: 99,
  contactUnlockFeeInr: 49,
  assistedListingBaseFeeInr: 299,
  ownerGuideVideoUrl: '',
  tenantGuideVideoUrl: '',
  updatedBy: 'system',
};

export const FACILITY_OPTIONS: string[] = [
  '24x7 Water Supply',
  'Power Backup',
  'Wi-Fi / Broadband',
  'CCTV Security',
  'Lift / Elevator',
  'Modular Kitchen',
  'AC Installed',
  'Geyser',
  'Balcony',
  'Attached Washroom',
  'Loading Dock',
  'Three-Phase Power',
  'Main Road Facing',
  'Fire Safety',
];

export function getCategoryFallbackImage(category: string): string {
  return resolveCategoryPhoto(category);
}

export interface LatLngPoint {
  lat: number;
  lng: number;
}

export const MP_CENTER: LatLngPoint = { lat: 23.4733, lng: 77.9479 };

// Reference district centers across Madhya Pradesh for city camera focus and fallback pin placement
export const MP_DISTRICT_COORDS: Record<string, LatLngPoint> = {
  Gwalior: { lat: 26.2183, lng: 78.1828 },
  Bhopal: { lat: 23.2599, lng: 77.4126 },
  Indore: { lat: 22.7196, lng: 75.8577 },
  Jabalpur: { lat: 23.1815, lng: 79.9864 },
  Ujjain: { lat: 23.1765, lng: 75.7885 },
  Sagar: { lat: 23.8388, lng: 78.7378 },
  Rewa: { lat: 24.5362, lng: 81.3037 },
  Morena: { lat: 26.4947, lng: 77.994 },
  Shivpuri: { lat: 25.4235, lng: 77.6612 },
  Satna: { lat: 24.6005, lng: 80.8322 },
  Dewas: { lat: 22.9676, lng: 76.0534 },
  Ratlam: { lat: 23.3315, lng: 75.0367 },
  Singrauli: { lat: 24.1992, lng: 82.6754 },
  Katni: { lat: 23.8343, lng: 80.3894 },
  Chhindwara: { lat: 22.0574, lng: 78.9382 },
  Vidisha: { lat: 23.5251, lng: 77.8081 },
  Damoh: { lat: 23.8323, lng: 79.4387 },
  Mandsaur: { lat: 24.0734, lng: 75.0679 },
  Neemuch: { lat: 24.4738, lng: 74.8726 },
  Narmadapuram: { lat: 22.7519, lng: 77.7289 },
  Khargone: { lat: 21.8235, lng: 75.6102 },
  Khandwa: { lat: 21.8314, lng: 76.3498 },
  Sehore: { lat: 23.2032, lng: 77.0844 },
  Betul: { lat: 21.9006, lng: 77.8961 },
  Seoni: { lat: 22.0869, lng: 79.5435 },
  Datia: { lat: 25.6653, lng: 78.4609 },
  Bhind: { lat: 26.5645, lng: 78.7873 },
  Guna: { lat: 24.6465, lng: 77.3113 },
  Ashoknagar: { lat: 24.5775, lng: 77.7294 },
  Tikamgarh: { lat: 24.7456, lng: 78.8312 },
  Chhatarpur: { lat: 24.9168, lng: 79.5812 },
  Panna: { lat: 24.7215, lng: 80.1882 },
  Shahdol: { lat: 23.2983, lng: 81.3616 },
  Sidhi: { lat: 24.4052, lng: 81.8794 },
  Umaria: { lat: 23.5245, lng: 80.8378 },
  Anuppur: { lat: 23.1032, lng: 81.6901 },
  Balaghat: { lat: 21.8129, lng: 80.1838 },
  Mandla: { lat: 22.5979, lng: 80.3714 },
  Dindori: { lat: 22.9439, lng: 81.0764 },
  Narsinghpur: { lat: 22.9467, lng: 79.1938 },
  Raisen: { lat: 23.3315, lng: 77.7897 },
  Rajgarh: { lat: 24.0067, lng: 76.7263 },
  Shajapur: { lat: 23.4273, lng: 76.273 },
  'Agar Malwa': { lat: 23.7118, lng: 76.015 },
  Jhabua: { lat: 22.7674, lng: 74.5909 },
  Alirajpur: { lat: 22.3033, lng: 74.3587 },
  Barwani: { lat: 22.0355, lng: 74.9006 },
  Burhanpur: { lat: 21.3104, lng: 76.2301 },
  Harda: { lat: 22.3422, lng: 77.0933 },
  Niwari: { lat: 25.3672, lng: 78.7988 },
  Maihar: { lat: 24.2654, lng: 80.7589 },
  Mauganj: { lat: 24.6634, lng: 81.8806 },
  Pandhurna: { lat: 21.5944, lng: 78.5228 },
};

function hashStringToUnit(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

export function getDistrictCenter(district?: string): LatLngPoint {
  if (!district) return MP_CENTER;
  const exact = MP_DISTRICT_COORDS[district];
  if (exact) return exact;
  const foundKey = Object.keys(MP_DISTRICT_COORDS).find(
    (k) => k.toLowerCase() === district.trim().toLowerCase()
  );
  return foundKey ? MP_DISTRICT_COORDS[foundKey] : MP_CENTER;
}

export function resolvePropertyCoordinates(property: {
  propertyId: string;
  district?: string;
  locality?: string;
  latitude?: number;
  longitude?: number;
}): { point: LatLngPoint; isExactPin: boolean } {
  if (
    typeof property.latitude === 'number' &&
    typeof property.longitude === 'number' &&
    Number.isFinite(property.latitude) &&
    Number.isFinite(property.longitude) &&
    (property.latitude !== 0 || property.longitude !== 0)
  ) {
    return {
      point: { lat: property.latitude, lng: property.longitude },
      isExactPin: true,
    };
  }
  const base = getDistrictCenter(property.district);
  // Deterministic non-overlapping spread (~0.5–2.2 km around city center) based on locality + propertyId
  const angle = hashStringToUnit(`${property.propertyId}:${property.locality || ''}:a`) * Math.PI * 2;
  const radius = 0.005 + hashStringToUnit(`${property.propertyId}:r`) * 0.018;
  return {
    point: {
      lat: Number((base.lat + Math.sin(angle) * radius).toFixed(5)),
      lng: Number((base.lng + Math.cos(angle) * radius).toFixed(5)),
    },
    isExactPin: false,
  };
}

