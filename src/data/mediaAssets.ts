import heroHomeForRentImg from '@/src/assets/images/hero_home_for_rent_1794563250300.jpg';
import catRoomsImg from '@/src/assets/images/cat_rooms_1794563250311.jpg';
import catShopsImg from '@/src/assets/images/cat_shops_1794563250941.jpg';
import catHousesImg from '@/src/assets/images/cat_houses_1794563250897.jpg';
import catFlatsImg from '@/src/assets/images/cat_flats_1794563250950.jpg';
import catOfficesImg from '@/src/assets/images/cat_offices_1794563251700.jpg';
import catCommercialImg from '@/src/assets/images/cat_commercial_1794563252621.jpg';
import catPgImg from '@/src/assets/images/cat_pg_1794563252555.jpg';
import catWarehousesImg from '@/src/assets/images/cat_warehouses_1794563253268.jpg';
import catOthersImg from '@/src/assets/images/cat_others_1794563253538.jpg';
import itemCycleImg from '@/src/assets/images/item_cycle_rent_1794566760070.jpg';
import itemBikeImg from '@/src/assets/images/item_bike_rent_1794566760780.jpg';
import itemToolsImg from '@/src/assets/images/item_tools_rent_1794566760822.jpg';
import itemElectronicsImg from '@/src/assets/images/item_electronics_rent_1794566760057.jpg';

export const HERO_HOME_FOR_RENT_IMAGE = heroHomeForRentImg;

export const CATEGORY_PHOTO_MAP: Record<string, string> = {
  rooms: catRoomsImg,
  shops: catShopsImg,
  houses: catHousesImg,
  flats: catFlatsImg,
  offices: catOfficesImg,
  commercial: catCommercialImg,
  pg_hostels: catPgImg,
  warehouses: catWarehousesImg,
  godowns: catWarehousesImg,
  others: catOthersImg,
};

export const ITEM_PHOTO_MAP: Record<string, string> = {
  cycle: itemCycleImg,
  bike: itemBikeImg,
  tools: itemToolsImg,
  electronics: itemElectronicsImg,
  furniture: catRoomsImg,
  events: catCommercialImg,
  others: itemToolsImg,
};

export function resolveCategoryPhoto(slug: string, customUrl?: string): string {
  if (customUrl && (customUrl.startsWith('http') || customUrl.startsWith('/'))) {
    return customUrl;
  }
  return CATEGORY_PHOTO_MAP[slug] || catOthersImg;
}

export function resolveItemPhoto(category: string, customUrl?: string): string {
  if (customUrl && (customUrl.startsWith('http') || customUrl.startsWith('/'))) {
    return customUrl;
  }
  return ITEM_PHOTO_MAP[category] || itemToolsImg;
}
