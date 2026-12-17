import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Unsubscribe,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from '@/src/services/firebase/config';
import { handleFirestoreError, OperationType } from '@/src/services/firebase/errors';
import {
  AdminLog,
  AppNotification,
  AssistedListingRequest,
  AssistedRequestStatus,
  Booking,
  BookingStatus,
  ChatMessage,
  Complaint,
  ComplaintStatus,
  ContactUnlock,
  Conversation,
  Enquiry,
  Favourite,
  ItemBooking,
  ItemCategorySlug,
  ItemCondition,
  ItemDeliveryOption,
  LocationItem,
  NotificationType,
  OccupancyStatus,
  PaymentRecord,
  Property,
  PropertyCategory,
  PropertyCategorySlug,
  PropertyContact,
  PropertyImageRecord,
  PropertyStatus,
  RecentlyViewed,
  RentalItem,
  Review,
  SubscriptionPlan,
  SubscriptionRecord,
  Suggestion,
  SuggestionCategory,
  SuggestionSenderType,
  SuggestionStatus,
  UserPrivate,
  UserProfile,
  UserRole,
  WebsiteSettings,
} from '@/src/types';
import {
  DEFAULT_CATEGORIES,
  DEFAULT_POPULAR_LOCATIONS,
  DEFAULT_SUBSCRIPTION_PLANS,
  DEFAULT_WEBSITE_SETTINGS,
} from '@/src/data/mpLocations';
import { resolveCategoryPhoto, resolveItemPhoto } from '@/src/data/mediaAssets';

export function makeId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${prefix}_${ts}_${random}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
}

function clampStr(val: string | undefined, max: number): string {
  return (val || '').trim().slice(0, max);
}

export function formatTimestamp(ts: unknown): string {
  if (!ts) return '—';
  if (typeof ts === 'object' && ts !== null && 'toDate' in ts && typeof (ts as { toDate: () => Date }).toDate === 'function') {
    return (ts as { toDate: () => Date }).toDate().toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }
  if (typeof ts === 'string') {
    const d = new Date(ts);
    if (!Number.isNaN(d.getTime())) {
      return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    }
  }
  return '—';
}

export function timestampToMs(ts: unknown): number {
  if (!ts) return 0;
  if (typeof ts === 'object' && ts !== null && 'toMillis' in ts && typeof (ts as { toMillis: () => number }).toMillis === 'function') {
    return (ts as { toMillis: () => number }).toMillis();
  }
  if (typeof ts === 'string') {
    const ms = Date.parse(ts);
    return Number.isNaN(ms) ? 0 : ms;
  }
  return 0;
}

// ---------------------------------------------------------------------------
// Profiles, Private PII & Admin Grants
// ---------------------------------------------------------------------------
export async function getUserProfile(uid: string): Promise<UserProfile | null> {
  const path = `profiles/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'profiles', uid));
    return snap.exists() ? (snap.data() as UserProfile) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function getUserPrivate(uid: string): Promise<UserPrivate | null> {
  const path = `user_private/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'user_private', uid));
    return snap.exists() ? (snap.data() as UserPrivate) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function checkIsAdminGrant(uid: string): Promise<boolean> {
  const path = `admins/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

export async function createOrUpdateUserAccount(params: {
  uid: string;
  displayName: string;
  role: UserRole;
  email: string;
  phone?: string;
  whatsappNumber?: string;
  address?: string;
  district?: string;
  city?: string;
  avatarUrl?: string;
  showPhonePublicly?: boolean;
  isNew: boolean;
}) {
  const profileRef = doc(db, 'profiles', params.uid);
  const privateRef = doc(db, 'user_private', params.uid);
  const safeEmail = clampStr(params.email, 150) || `${params.uid.slice(0, 40)}@rentmyspace.local`;

  try {
    const [existingProfSnap, existingPrivSnap] = await Promise.all([
      getDoc(profileRef),
      getDoc(privateRef),
    ]);

    if (!existingProfSnap.exists()) {
      const profilePayload = {
        uid: params.uid,
        displayName: clampStr(params.displayName, 100) || 'User',
        role: params.role,
        ...(params.avatarUrl ? { avatarUrl: clampStr(params.avatarUrl, 500) } : {}),
        ...(params.district ? { district: clampStr(params.district, 80) } : {}),
        ...(params.city ? { city: clampStr(params.city, 80) } : {}),
        isBlocked: false,
        showPhonePublicly: Boolean(params.showPhonePublicly),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(profileRef, profilePayload);
    } else {
      await updateDoc(profileRef, {
        displayName: clampStr(params.displayName, 100) || 'User',
        ...(params.avatarUrl !== undefined ? { avatarUrl: clampStr(params.avatarUrl, 500) } : {}),
        ...(params.district !== undefined ? { district: clampStr(params.district, 80) } : {}),
        ...(params.city !== undefined ? { city: clampStr(params.city, 80) } : {}),
        ...(params.showPhonePublicly !== undefined ? { showPhonePublicly: Boolean(params.showPhonePublicly) } : {}),
        updatedAt: serverTimestamp(),
      });
    }

    if (!existingPrivSnap.exists()) {
      const privatePayload = {
        uid: params.uid,
        email: safeEmail,
        ...(params.phone ? { phone: clampStr(params.phone, 20) } : {}),
        ...(params.whatsappNumber ? { whatsappNumber: clampStr(params.whatsappNumber, 20) } : {}),
        ...(params.address ? { address: clampStr(params.address, 300) } : {}),
        updatedAt: serverTimestamp(),
      };
      await setDoc(privateRef, privatePayload);
    } else {
      await updateDoc(privateRef, {
        email: safeEmail,
        ...(params.phone !== undefined ? { phone: clampStr(params.phone, 20) } : {}),
        ...(params.whatsappNumber !== undefined ? { whatsappNumber: clampStr(params.whatsappNumber, 20) } : {}),
        ...(params.address !== undefined ? { address: clampStr(params.address, 300) } : {}),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, params.isNew ? OperationType.WRITE : OperationType.UPDATE, `profiles/${params.uid}`);
  }
}

export function subscribeAllProfiles(onData: (rows: UserProfile[]) => void): Unsubscribe {
  const path = 'profiles';
  return onSnapshot(
    collection(db, path),
    (snap) => {
      onData(snap.docs.map((d) => d.data() as UserProfile));
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path)
  );
}

export async function adminToggleUserBlock(params: {
  targetUid: string;
  isBlocked: boolean;
  adminUid: string;
  adminEmail: string;
}) {
  const path = `profiles/${params.targetUid}`;
  try {
    await updateDoc(doc(db, 'profiles', params.targetUid), {
      isBlocked: params.isBlocked,
      updatedAt: serverTimestamp(),
    });
    await writeAdminLog({
      adminId: params.adminUid,
      adminEmail: params.adminEmail,
      action: params.isBlocked ? 'BLOCK_USER' : 'UNBLOCK_USER',
      targetType: 'profile',
      targetId: params.targetUid,
      details: `${params.isBlocked ? 'Blocked' : 'Unblocked'} user ${params.targetUid}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// ---------------------------------------------------------------------------
// Website Settings, Categories, Locations, Subscription Plans
// ---------------------------------------------------------------------------
export function subscribeWebsiteSettings(onData: (settings: WebsiteSettings) => void): Unsubscribe {
  return onSnapshot(
    doc(db, 'website_settings', 'global'),
    (snap) => {
      if (snap.exists()) {
        onData({ ...DEFAULT_WEBSITE_SETTINGS, ...(snap.data() as WebsiteSettings) });
      } else {
        onData({ ...DEFAULT_WEBSITE_SETTINGS, updatedAt: new Date().toISOString() });
      }
    },
    () => {
      onData({ ...DEFAULT_WEBSITE_SETTINGS, updatedAt: new Date().toISOString() });
    }
  );
}

export async function saveWebsiteSettings(
  settings: Omit<WebsiteSettings, 'updatedAt'>,
  adminUid: string,
  adminEmail: string
) {
  const path = 'website_settings/global';
  try {
    await setDoc(doc(db, 'website_settings', 'global'), {
      brandName: clampStr(settings.brandName, 60) || 'RentMySpace',
      taglineEn: clampStr(settings.taglineEn, 160),
      taglineHi: clampStr(settings.taglineHi, 200),
      supportEmail: clampStr(settings.supportEmail, 150),
      supportPhone: clampStr(settings.supportPhone, 30),
      whatsappSupport: clampStr(settings.whatsappSupport, 30),
      cityFocus: clampStr(settings.cityFocus, 80) || 'Madhya Pradesh',
      requireAdminApproval: Boolean(settings.requireAdminApproval),
      maintenanceMode: Boolean(settings.maintenanceMode),
      topListingExtraChargeInr: Math.max(0, Number(settings.topListingExtraChargeInr ?? 99)),
      contactUnlockFeeInr: Math.max(0, Number(settings.contactUnlockFeeInr ?? 49)),
      assistedListingBaseFeeInr: Math.max(0, Number(settings.assistedListingBaseFeeInr ?? 299)),
      ownerGuideVideoUrl: clampStr(settings.ownerGuideVideoUrl, 500),
      tenantGuideVideoUrl: clampStr(settings.tenantGuideVideoUrl, 500),
      updatedAt: serverTimestamp(),
      updatedBy: adminUid,
    });
    await writeAdminLog({
      adminId: adminUid,
      adminEmail,
      action: 'UPDATE_WEBSITE_SETTINGS',
      targetType: 'website_settings',
      targetId: 'global',
      details: `Updated platform settings (brandName=${settings.brandName}, topBoost=₹${settings.topListingExtraChargeInr ?? 99}, contactUnlock=₹${settings.contactUnlockFeeInr ?? 49})`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export function subscribeCategories(onData: (rows: PropertyCategory[]) => void): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'property_categories'), where('isActive', '==', true)),
    (snap) => {
      if (snap.empty) {
        onData(DEFAULT_CATEGORIES);
      } else {
        const list = snap.docs.map((d) => {
          const cat = d.data() as PropertyCategory;
          return { ...cat, imageUrl: resolveCategoryPhoto(cat.slug, cat.imageUrl) };
        });
        onData(list.sort((a, b) => a.sortOrder - b.sortOrder));
      }
    },
    () => onData(DEFAULT_CATEGORIES)
  );
}

export function subscribeSubscriptionPlans(onData: (rows: SubscriptionPlan[]) => void): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'subscription_plans'), where('isActive', '==', true)),
    (snap) => {
      if (snap.empty) {
        onData(DEFAULT_SUBSCRIPTION_PLANS);
      } else {
        const remote = snap.docs.map((d) => d.data() as SubscriptionPlan);
        const byId = new Map<string, SubscriptionPlan>();
        DEFAULT_SUBSCRIPTION_PLANS.forEach((def) => byId.set(def.planId, def));
        remote.forEach((plan) => byId.set(plan.planId, { ...byId.get(plan.planId), ...plan }));
        const merged = Array.from(byId.values()).sort((a, b) => a.sortOrder - b.sortOrder);
        onData(merged);
      }
    },
    () => onData(DEFAULT_SUBSCRIPTION_PLANS)
  );
}

export function subscribeLocations(onData: (rows: LocationItem[]) => void): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'locations'), where('isActive', '==', true)),
    (snap) => {
      if (snap.empty) {
        onData(DEFAULT_POPULAR_LOCATIONS);
      } else {
        onData(snap.docs.map((d) => d.data() as LocationItem));
      }
    },
    () => onData(DEFAULT_POPULAR_LOCATIONS)
  );
}

export async function seedPlatformDefaultsIfAdmin(adminUid: string, adminEmail: string) {
  try {
    const batch = writeBatch(db);
    const settingsRef = doc(db, 'website_settings', 'global');
    const settingsSnap = await getDoc(settingsRef);
    if (!settingsSnap.exists()) {
      batch.set(settingsRef, {
        ...DEFAULT_WEBSITE_SETTINGS,
        updatedBy: adminUid,
        updatedAt: serverTimestamp(),
      });
    }

    const plansSnap = await getDocs(query(collection(db, 'subscription_plans'), where('isActive', '==', true)));
    const existingPlanIds = new Set(plansSnap.docs.map((d) => d.id));
    for (const plan of DEFAULT_SUBSCRIPTION_PLANS) {
      if (!existingPlanIds.has(plan.planId)) {
        batch.set(doc(db, 'subscription_plans', plan.planId), {
          ...plan,
          updatedAt: serverTimestamp(),
        });
      }
    }

    const catsSnap = await getDocs(query(collection(db, 'property_categories'), where('isActive', '==', true)));
    if (catsSnap.empty) {
      for (const cat of DEFAULT_CATEGORIES) {
        batch.set(doc(db, 'property_categories', cat.categoryId), {
          categoryId: cat.categoryId,
          nameEn: cat.nameEn,
          nameHi: cat.nameHi,
          slug: cat.slug,
          isActive: cat.isActive,
          sortOrder: cat.sortOrder,
          updatedAt: serverTimestamp(),
        });
      }
    }

    const locsSnap = await getDocs(query(collection(db, 'locations'), where('isActive', '==', true)));
    if (locsSnap.empty) {
      for (const loc of DEFAULT_POPULAR_LOCATIONS) {
        batch.set(doc(db, 'locations', loc.locationId), {
          ...loc,
          updatedAt: serverTimestamp(),
        });
      }
    }

    await batch.commit();
    await writeAdminLog({
      adminId: adminUid,
      adminEmail,
      action: 'INITIALIZE_PLATFORM_DEFAULTS',
      targetType: 'system',
      targetId: 'defaults',
      details: 'Ensured default categories, MP locations, 5 subscription plans, and global settings exist.',
    });
  } catch (err) {
    console.warn('Platform defaults seed skipped:', err);
  }
}

export async function adminSaveSubscriptionPlan(
  plan: SubscriptionPlan,
  adminUid: string,
  adminEmail: string
) {
  const path = `subscription_plans/${plan.planId}`;
  try {
    await setDoc(doc(db, 'subscription_plans', plan.planId), {
      planId: plan.planId,
      name: clampStr(plan.name, 60),
      priceInr: Number(plan.priceInr),
      durationDays: Number(plan.durationDays),
      maxImages: Number(plan.maxImages),
      description: clampStr(plan.description, 300),
      isFree: Boolean(plan.isFree || Number(plan.priceInr) === 0),
      isActive: Boolean(plan.isActive),
      sortOrder: Number(plan.sortOrder),
      updatedAt: serverTimestamp(),
    });
    await writeAdminLog({
      adminId: adminUid,
      adminEmail,
      action: 'UPSERT_SUBSCRIPTION_PLAN',
      targetType: 'subscription_plan',
      targetId: plan.planId,
      details: `Updated plan ${plan.name} (₹${plan.priceInr} / ${plan.durationDays} days)`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function adminSaveCategory(
  cat: PropertyCategory,
  adminUid: string,
  adminEmail: string
) {
  const path = `property_categories/${cat.categoryId}`;
  try {
    await setDoc(doc(db, 'property_categories', cat.categoryId), {
      categoryId: cat.categoryId,
      nameEn: clampStr(cat.nameEn, 60),
      nameHi: clampStr(cat.nameHi, 80),
      slug: clampStr(cat.slug, 60),
      isActive: Boolean(cat.isActive),
      sortOrder: Number(cat.sortOrder),
      updatedAt: serverTimestamp(),
    });
    await writeAdminLog({
      adminId: adminUid,
      adminEmail,
      action: 'UPSERT_CATEGORY',
      targetType: 'property_category',
      targetId: cat.categoryId,
      details: `Saved category ${cat.nameEn}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function adminSaveLocation(
  loc: LocationItem,
  adminUid: string,
  adminEmail: string
) {
  const path = `locations/${loc.locationId}`;
  try {
    await setDoc(doc(db, 'locations', loc.locationId), {
      locationId: loc.locationId,
      state: clampStr(loc.state, 60) || 'Madhya Pradesh',
      district: clampStr(loc.district, 80),
      city: clampStr(loc.city, 80),
      isPopular: Boolean(loc.isPopular),
      isActive: Boolean(loc.isActive),
      updatedAt: serverTimestamp(),
    });
    await writeAdminLog({
      adminId: adminUid,
      adminEmail,
      action: 'UPSERT_LOCATION',
      targetType: 'location',
      targetId: loc.locationId,
      details: `Saved MP location ${loc.city}, ${loc.district}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

// ---------------------------------------------------------------------------
// Properties & Property Images
// ---------------------------------------------------------------------------
export function subscribePublicActiveProperties(onData: (rows: Property[]) => void): Unsubscribe {
  const path = 'properties';
  const q = query(
    collection(db, path),
    where('status', 'in', ['active', 'rented']),
    where('approvalStatus', '==', 'approved')
  );
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => d.data() as Property);
      rows.sort((a, b) => {
        const aTop = a.isFeaturedTop ? 1 : 0;
        const bTop = b.isFeaturedTop ? 1 : 0;
        if (bTop !== aTop) return bTop - aTop;
        return timestampToMs(b.createdAt) - timestampToMs(a.createdAt);
      });
      onData(rows);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path)
  );
}

export function subscribeOwnerProperties(ownerId: string, onData: (rows: Property[]) => void): Unsubscribe {
  const path = 'properties';
  const q = query(collection(db, path), where('ownerId', '==', ownerId));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => d.data() as Property);
      rows.sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt));
      onData(rows);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path)
  );
}

export function subscribeAllPropertiesAdmin(onData: (rows: Property[]) => void): Unsubscribe {
  const path = 'properties';
  return onSnapshot(
    collection(db, path),
    (snap) => {
      const rows = snap.docs.map((d) => d.data() as Property);
      rows.sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt));
      onData(rows);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path)
  );
}

export async function getPropertyById(propertyId: string): Promise<Property | null> {
  const path = `properties/${propertyId}`;
  try {
    const snap = await getDoc(doc(db, 'properties', propertyId));
    return snap.exists() ? (snap.data() as Property) : null;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }
}

export async function createOwnerProperty(
  input: Omit<
    Property,
    'createdAt' | 'updatedAt' | 'approvalStatus' | 'verifiedBadge'
  >,
  uploadedImages: Array<{
    imageId: string;
    url: string;
    storagePath: string;
    fileName: string;
    mimeType: 'image/jpeg' | 'image/jpg' | 'image/png' | 'image/webp';
    sizeBytes: number;
    isCover: boolean;
    sortOrder: number;
  }>,
  contactInfo?: { phone?: string; whatsappNumber?: string }
): Promise<string> {
  let targetPropertyId = input.propertyId;
  try {
    const existingSnap = await getDoc(doc(db, 'properties', targetPropertyId));
    if (existingSnap.exists()) {
      targetPropertyId = makeId('prop');
    }
  } catch {
    // Proceed with requested ID if read check is unavailable
  }

  const propRef = doc(db, 'properties', targetPropertyId);
  const path = `properties/${targetPropertyId}`;
  const orderedImages = uploadedImages.slice(0, 15);
  const orderedUrls = orderedImages
    .slice()
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((img) => clampStr(img.url, 600))
    .filter((u) => u.length > 0);
  const coverImg = uploadedImages.find((i) => i.isCover)?.url || orderedUrls[0] || '';
  const safeDistrict = clampStr(input.district, 80) || 'Gwalior';
  const safeCity = clampStr(input.city, 80);
  const safePropertyType = clampStr(input.propertyType, 60);

  const payload = {
    propertyId: targetPropertyId,
    ownerId: input.ownerId,
    ownerName: clampStr(input.ownerName, 100) || 'Owner',
    title: clampStr(input.title, 160),
    description: clampStr(input.description, 3000),
    category: input.category,
    propertyType: safePropertyType.length >= 2 ? safePropertyType : input.category,
    state: clampStr(input.state, 60) || 'Madhya Pradesh',
    district: safeDistrict.length >= 2 ? safeDistrict : 'Gwalior',
    city: safeCity.length >= 2 ? safeCity : safeDistrict,
    locality: clampStr(input.locality, 120),
    fullAddress: clampStr(input.fullAddress, 300),
    pinCode: clampStr(input.pinCode, 6),
    monthlyRent: Math.max(0, Math.min(10000000, Number(input.monthlyRent) || 0)),
    securityDeposit: Math.max(0, Math.min(50000000, Number(input.securityDeposit) || 0)),
    areaSqFt: Math.max(10, Math.min(1000000, Number(input.areaSqFt) || 100)),
    bedrooms: Math.max(0, Math.min(50, Number(input.bedrooms) || 0)),
    bathrooms: Math.max(0, Math.min(50, Number(input.bathrooms) || 0)),
    furnishing: input.furnishing,
    ...(input.floorNumber ? { floorNumber: clampStr(input.floorNumber, 30) } : {}),
    parking: input.parking,
    availableFrom: clampStr(input.availableFrom, 30),
    preferredTenant: input.preferredTenant,
    facilities: input.facilities.slice(0, 20).map((f) => clampStr(f, 60)).filter(Boolean),
    galleryUrls: orderedUrls,
    ...(coverImg ? { coverImageUrl: clampStr(coverImg, 600) } : {}),
    imageCount: orderedUrls.length,
    status: input.status === 'draft' ? 'draft' : 'pending_approval',
    occupancyStatus: (input.occupancyStatus || 'available') as OccupancyStatus,
    ...(input.vacatingDate ? { vacatingDate: clampStr(input.vacatingDate, 30) } : {}),
    ...(typeof input.latitude === 'number' && Number.isFinite(input.latitude)
      ? { latitude: Number(input.latitude.toFixed(6)) }
      : {}),
    ...(typeof input.longitude === 'number' && Number.isFinite(input.longitude)
      ? { longitude: Number(input.longitude.toFixed(6)) }
      : {}),
    approvalStatus: 'pending',
    verifiedBadge: false,
    ...(input.subscriptionPlanId ? { subscriptionPlanId: clampStr(input.subscriptionPlanId, 64) } : {}),
    isFeaturedTop: false,
    listedOnBehalfOfOwner: false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(propRef, payload);
    if (contactInfo?.phone && contactInfo.phone.trim().length >= 6) {
      await setDoc(doc(db, 'property_contacts', targetPropertyId), {
        propertyId: targetPropertyId,
        ownerId: input.ownerId,
        ownerName: clampStr(input.ownerName, 100) || 'Owner',
        phone: clampStr(contactInfo.phone, 25),
        whatsappNumber: clampStr(contactInfo.whatsappNumber || contactInfo.phone, 25),
        updatedAt: serverTimestamp(),
      });
    }
    for (let idx = 0; idx < orderedImages.length; idx++) {
      const img = orderedImages[idx];
      const safeMime: PropertyImageRecord['mimeType'] =
        img.mimeType === 'image/png' || img.mimeType === 'image/webp' || img.mimeType === 'image/jpg'
          ? img.mimeType
          : 'image/jpeg';
      const imgPayload: PropertyImageRecord = {
        imageId: img.imageId,
        propertyId: targetPropertyId,
        ownerId: input.ownerId,
        url: clampStr(img.url, 600),
        storagePath: clampStr(img.storagePath, 300) || `properties/${targetPropertyId}/${img.imageId}.jpg`,
        fileName: clampStr(img.fileName, 160) || 'photo.jpg',
        mimeType: safeMime,
        sizeBytes: Math.max(1, Math.min(5242880, Number(img.sizeBytes) || 1)),
        isCover: Boolean(img.isCover),
        sortOrder: Math.max(0, Math.min(20, Number(img.sortOrder ?? idx))),
        createdAt: serverTimestamp(),
      };
      await setDoc(doc(db, 'properties', targetPropertyId, 'images', img.imageId), imgPayload);
    }
    return targetPropertyId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function ownerUpdatePropertyStatus(
  propertyId: string,
  status: 'draft' | 'pending_approval' | 'active' | 'rented' | 'expired'
) {
  const path = `properties/${propertyId}`;
  try {
    const occupancyStatus: OccupancyStatus = status === 'rented' ? 'rented' : 'available';
    await updateDoc(doc(db, 'properties', propertyId), {
      status,
      occupancyStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function ownerToggleOccupancyStatus(
  propertyId: string,
  nextOccupancy: OccupancyStatus,
  vacatingDate?: string
) {
  const path = `properties/${propertyId}`;
  try {
    await updateDoc(doc(db, 'properties', propertyId), {
      occupancyStatus: nextOccupancy,
      status: nextOccupancy === 'rented' ? 'rented' : 'active',
      vacatingDate: nextOccupancy === 'vacating_soon' ? clampStr(vacatingDate, 30) : '',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function ownerUpdatePropertyDetails(
  propertyId: string,
  updates: Partial<
    Pick<
      Property,
      | 'title'
      | 'description'
      | 'monthlyRent'
      | 'securityDeposit'
      | 'areaSqFt'
      | 'availableFrom'
      | 'occupancyStatus'
      | 'vacatingDate'
      | 'latitude'
      | 'longitude'
      | 'galleryUrls'
      | 'coverImageUrl'
      | 'imageCount'
      | 'status'
    >
  >
) {
  const path = `properties/${propertyId}`;
  const cleanUpdates: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(updates)) {
    if (v !== undefined) {
      cleanUpdates[k] = v;
    }
  }
  if (typeof updates.vacatingDate === 'string') {
    cleanUpdates.vacatingDate = clampStr(updates.vacatingDate, 30);
  }
  if (typeof updates.latitude === 'number' && Number.isFinite(updates.latitude)) {
    cleanUpdates.latitude = Number(updates.latitude.toFixed(6));
  } else {
    delete cleanUpdates.latitude;
  }
  if (typeof updates.longitude === 'number' && Number.isFinite(updates.longitude)) {
    cleanUpdates.longitude = Number(updates.longitude.toFixed(6));
  } else {
    delete cleanUpdates.longitude;
  }
  try {
    await updateDoc(doc(db, 'properties', propertyId), {
      ...cleanUpdates,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deletePropertyListing(propertyId: string) {
  const path = `properties/${propertyId}`;
  try {
    await deleteDoc(doc(db, 'properties', propertyId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function adminReviewProperty(params: {
  property: Property;
  decision: 'approve' | 'reject' | 'suspend' | 'activate';
  verifiedBadge?: boolean;
  rejectionReason?: string;
  adminUid: string;
  adminEmail: string;
}) {
  const path = `properties/${params.property.propertyId}`;
  try {
    let status: PropertyStatus = params.property.status;
    let approvalStatus = params.property.approvalStatus;
    let verifiedBadge = Boolean(params.verifiedBadge);

    if (params.decision === 'approve' || params.decision === 'activate') {
      status = 'active';
      approvalStatus = 'approved';
    } else if (params.decision === 'reject') {
      status = 'rejected';
      approvalStatus = 'rejected';
      verifiedBadge = false;
    } else if (params.decision === 'suspend') {
      status = 'suspended';
    }

    await updateDoc(doc(db, 'properties', params.property.propertyId), {
      status,
      approvalStatus,
      verifiedBadge,
      ...(params.rejectionReason ? { rejectionReason: clampStr(params.rejectionReason, 400) } : {}),
      updatedAt: serverTimestamp(),
    });

    await createNotification({
      userId: params.property.ownerId,
      type: 'approval',
      title:
        params.decision === 'approve' || params.decision === 'activate'
          ? 'Property Listing Approved'
          : params.decision === 'reject'
          ? 'Property Listing Rejected'
          : 'Property Listing Suspended',
      body:
        params.decision === 'approve' || params.decision === 'activate'
          ? `"${params.property.title}" is now live on RentMySpace.`
          : params.rejectionReason || `Status updated to ${status} for "${params.property.title}".`,
      linkPath: '/owner',
    });

    await writeAdminLog({
      adminId: params.adminUid,
      adminEmail: params.adminEmail,
      action: `PROPERTY_${params.decision.toUpperCase()}`,
      targetType: 'property',
      targetId: params.property.propertyId,
      details: `${params.decision} property "${params.property.title}" (verified=${verifiedBadge})`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

// ---------------------------------------------------------------------------
// Subscriptions & Verified Razorpay Payments
// ---------------------------------------------------------------------------
export async function activateFreeSubscriptionPlan(params: {
  ownerId: string;
  propertyId: string;
  plan: SubscriptionPlan;
}): Promise<string> {
  const subscriptionId = makeId('sub');
  const now = new Date();
  const expires = new Date(now.getTime() + params.plan.durationDays * 86400000);
  try {
    await setDoc(doc(db, 'subscriptions', subscriptionId), {
      subscriptionId,
      ownerId: params.ownerId,
      propertyId: params.propertyId,
      planId: params.plan.planId,
      planName: clampStr(params.plan.name, 60),
      amountInr: 0,
      durationDays: Number(params.plan.durationDays),
      topBoostIncluded: false,
      topBoostChargeInr: 0,
      status: 'active',
      startsAt: now.toISOString(),
      expiresAt: expires.toISOString(),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await updateDoc(doc(db, 'properties', params.propertyId), {
      subscriptionPlanId: params.plan.planId,
      subscriptionExpiresAt: expires.toISOString(),
      updatedAt: serverTimestamp(),
    });

    await createNotification({
      userId: params.ownerId,
      type: 'subscription',
      title: 'Free Plan Activated',
      body: `${params.plan.name} is active until ${expires.toLocaleDateString('en-IN')}.`,
      linkPath: '/owner',
    });

    return subscriptionId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `subscriptions/${subscriptionId}`);
  }
}

export async function createPendingSubscriptionAndPayment(params: {
  ownerId: string;
  propertyId: string;
  plan: SubscriptionPlan;
  totalAmountInr: number;
  topBoostIncluded: boolean;
  topBoostChargeInr: number;
  razorpayOrderId: string;
}): Promise<{ subscriptionId: string; paymentId: string; receiptNumber: string }> {
  const subscriptionId = makeId('sub');
  const paymentId = makeId('pay');
  const receiptNumber = `RMS-${Date.now().toString().slice(-8)}`;

  try {
    await setDoc(doc(db, 'subscriptions', subscriptionId), {
      subscriptionId,
      ownerId: params.ownerId,
      propertyId: params.propertyId,
      planId: params.plan.planId,
      planName: clampStr(params.plan.name, 60),
      amountInr: Number(params.totalAmountInr),
      durationDays: Number(params.plan.durationDays),
      topBoostIncluded: Boolean(params.topBoostIncluded),
      topBoostChargeInr: Number(params.topBoostChargeInr || 0),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setDoc(doc(db, 'payments', paymentId), {
      paymentId,
      ownerId: params.ownerId,
      propertyId: params.propertyId,
      subscriptionId,
      planId: params.plan.planId,
      purpose: 'subscription',
      razorpayOrderId: clampStr(params.razorpayOrderId, 128),
      amountInr: Number(params.totalAmountInr),
      currency: 'INR',
      status: 'created',
      receiptNumber,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return { subscriptionId, paymentId, receiptNumber };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `payments/${paymentId}`);
  }
}

export async function finalizeVerifiedSubscriptionPayment(params: {
  ownerId: string;
  propertyId: string;
  subscriptionId: string;
  paymentId: string;
  planId: string;
  durationDays: number;
  topBoostIncluded?: boolean;
  topBoostChargeInr?: number;
  razorpayPaymentId: string;
  razorpaySignature: string;
  method?: string;
}) {
  const now = new Date();
  const expires = new Date(now.getTime() + params.durationDays * 86400000);

  try {
    await updateDoc(doc(db, 'payments', params.paymentId), {
      status: 'verified',
      razorpayPaymentId: clampStr(params.razorpayPaymentId, 128),
      razorpaySignature: clampStr(params.razorpaySignature, 256),
      method: clampStr(params.method || 'razorpay', 40),
      updatedAt: serverTimestamp(),
    });

    await updateDoc(doc(db, 'subscriptions', params.subscriptionId), {
      status: 'active',
      paymentId: params.paymentId,
      startsAt: now.toISOString(),
      expiresAt: expires.toISOString(),
      updatedAt: serverTimestamp(),
    });

    await updateDoc(doc(db, 'properties', params.propertyId), {
      subscriptionPlanId: params.planId,
      subscriptionExpiresAt: expires.toISOString(),
      ...(params.topBoostIncluded
        ? {
            isFeaturedTop: true,
            featuredExtraChargeInr: Number(params.topBoostChargeInr || 0),
            featuredExpiresAt: expires.toISOString(),
            featuredPaymentId: params.paymentId,
          }
        : {}),
      updatedAt: serverTimestamp(),
    });

    await createNotification({
      userId: params.ownerId,
      type: 'payment',
      title: params.topBoostIncluded ? 'Plan & Top Featured Boost Confirmed' : 'Subscription Payment Confirmed',
      body: `Your listing plan is active until ${expires.toLocaleDateString('en-IN')}.`,
      linkPath: '/owner',
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `payments/${params.paymentId}`);
  }
}

export async function markSubscriptionPaymentFailed(params: {
  paymentId: string;
  subscriptionId: string;
  status: 'failed' | 'cancelled';
}) {
  try {
    await updateDoc(doc(db, 'payments', params.paymentId), {
      status: params.status,
      updatedAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'subscriptions', params.subscriptionId), {
      status: params.status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `payments/${params.paymentId}`);
  }
}

export async function createPendingContactUnlockPayment(params: {
  tenantId: string;
  propertyId: string;
  amountInr: number;
  razorpayOrderId: string;
}): Promise<{ paymentId: string; receiptNumber: string }> {
  const paymentId = makeId('pay');
  const receiptNumber = `RMS-C-${Date.now().toString().slice(-7)}`;
  try {
    await setDoc(doc(db, 'payments', paymentId), {
      paymentId,
      ownerId: params.tenantId,
      propertyId: params.propertyId,
      subscriptionId: `unlock_${params.propertyId}`,
      planId: 'contact_unlock',
      purpose: 'contact_unlock',
      razorpayOrderId: clampStr(params.razorpayOrderId, 128),
      amountInr: Number(params.amountInr),
      currency: 'INR',
      status: 'created',
      receiptNumber,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { paymentId, receiptNumber };
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `payments/${paymentId}`);
  }
}

export async function finalizeVerifiedContactUnlockPayment(params: {
  tenantId: string;
  propertyId: string;
  propertyTitle: string;
  ownerId: string;
  amountInr: number;
  paymentId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}) {
  const unlockId = `${params.tenantId}_${params.propertyId}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 250);
  try {
    await updateDoc(doc(db, 'payments', params.paymentId), {
      status: 'verified',
      razorpayPaymentId: clampStr(params.razorpayPaymentId, 128),
      razorpaySignature: clampStr(params.razorpaySignature, 256),
      method: 'razorpay',
      updatedAt: serverTimestamp(),
    });

    await setDoc(doc(db, 'contact_unlocks', unlockId), {
      unlockId,
      tenantId: params.tenantId,
      propertyId: params.propertyId,
      propertyTitle: clampStr(params.propertyTitle, 160),
      ownerId: params.ownerId,
      amountInr: Number(params.amountInr),
      paymentId: params.paymentId,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `contact_unlocks/${unlockId}`);
  }
}

export async function markStandalonePaymentFailed(paymentId: string, status: 'failed' | 'cancelled') {
  try {
    await updateDoc(doc(db, 'payments', paymentId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `payments/${paymentId}`);
  }
}

export function subscribeTenantContactUnlocks(
  tenantId: string,
  onData: (rows: ContactUnlock[]) => void
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'contact_unlocks'), where('tenantId', '==', tenantId)),
    (snap) => {
      const rows = snap.docs.map((d) => d.data() as ContactUnlock);
      rows.sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt));
      onData(rows);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'contact_unlocks')
  );
}

export async function getUnlockedPropertyContact(propertyId: string): Promise<PropertyContact | null> {
  try {
    const snap = await getDoc(doc(db, 'property_contacts', propertyId));
    return snap.exists() ? (snap.data() as PropertyContact) : null;
  } catch {
    return null;
  }
}

export function subscribeOwnerPayments(ownerId: string, onData: (rows: PaymentRecord[]) => void): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'payments'), where('ownerId', '==', ownerId)),
    (snap) => {
      const rows = snap.docs.map((d) => d.data() as PaymentRecord);
      rows.sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt));
      onData(rows);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'payments')
  );
}

export function subscribeOwnerSubscriptions(ownerId: string, onData: (rows: SubscriptionRecord[]) => void): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'subscriptions'), where('ownerId', '==', ownerId)),
    (snap) => {
      const rows = snap.docs.map((d) => d.data() as SubscriptionRecord);
      rows.sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt));
      onData(rows);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'subscriptions')
  );
}

export function subscribeAllSubscriptionsAdmin(onData: (rows: SubscriptionRecord[]) => void): Unsubscribe {
  return onSnapshot(
    collection(db, 'subscriptions'),
    (snap) => {
      const rows = snap.docs.map((d) => d.data() as SubscriptionRecord);
      rows.sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt));
      onData(rows);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'subscriptions')
  );
}

export function subscribeAllPaymentsAdmin(onData: (rows: PaymentRecord[]) => void): Unsubscribe {
  return onSnapshot(
    collection(db, 'payments'),
    (snap) => {
      const rows = snap.docs.map((d) => d.data() as PaymentRecord);
      rows.sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt));
      onData(rows);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'payments')
  );
}

// ---------------------------------------------------------------------------
// Bookings, Enquiries, Favourites, Recently Viewed, Reviews
// ---------------------------------------------------------------------------
export async function createBookingRequest(input: {
  property: Property;
  tenantId: string;
  tenantName: string;
  moveInDate: string;
  durationMonths: number;
  message?: string;
}): Promise<string> {
  const bookingId = makeId('bkg');
  const path = `bookings/${bookingId}`;
  try {
    await setDoc(doc(db, 'bookings', bookingId), {
      bookingId,
      propertyId: input.property.propertyId,
      propertyTitle: clampStr(input.property.title, 160),
      ownerId: input.property.ownerId,
      tenantId: input.tenantId,
      tenantName: clampStr(input.tenantName, 100),
      moveInDate: clampStr(input.moveInDate, 30),
      durationMonths: Number(input.durationMonths),
      monthlyRent: Number(input.property.monthlyRent),
      ...(input.message ? { message: clampStr(input.message, 1000) } : {}),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await createNotification({
      userId: input.property.ownerId,
      type: 'booking',
      title: 'New Booking Request',
      body: `${input.tenantName} requested to book "${input.property.title}".`,
      linkPath: '/owner',
    });
    return bookingId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateBookingStatus(
  booking: Booking,
  newStatus: BookingStatus,
  actorRole: 'owner' | 'tenant' | 'admin'
) {
  const path = `bookings/${booking.bookingId}`;
  try {
    await updateDoc(doc(db, 'bookings', booking.bookingId), {
      status: newStatus,
      updatedAt: serverTimestamp(),
    });
    const notifyUid = actorRole === 'tenant' ? booking.ownerId : booking.tenantId;
    await createNotification({
      userId: notifyUid,
      type: 'booking',
      title: `Booking ${newStatus.charAt(0).toUpperCase() + newStatus.slice(1)}`,
      body: `Booking for "${booking.propertyTitle}" is now ${newStatus}.`,
      linkPath: actorRole === 'tenant' ? '/owner' : '/tenant',
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export function subscribeBookingsByField(
  field: 'ownerId' | 'tenantId',
  uid: string,
  onData: (rows: Booking[]) => void
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'bookings'), where(field, '==', uid)),
    (snap) => {
      const rows = snap.docs.map((d) => d.data() as Booking);
      rows.sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt));
      onData(rows);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'bookings')
  );
}

export function subscribeAllBookingsAdmin(onData: (rows: Booking[]) => void): Unsubscribe {
  return onSnapshot(
    collection(db, 'bookings'),
    (snap) => {
      const rows = snap.docs.map((d) => d.data() as Booking);
      rows.sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt));
      onData(rows);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'bookings')
  );
}

export async function createEnquiry(input: {
  property: Property;
  tenantId: string;
  tenantName: string;
  subject: string;
  message: string;
}): Promise<string> {
  const enquiryId = makeId('enq');
  const path = `enquiries/${enquiryId}`;
  try {
    await setDoc(doc(db, 'enquiries', enquiryId), {
      enquiryId,
      propertyId: input.property.propertyId,
      propertyTitle: clampStr(input.property.title, 160),
      ownerId: input.property.ownerId,
      tenantId: input.tenantId,
      tenantName: clampStr(input.tenantName, 100),
      subject: clampStr(input.subject, 160),
      message: clampStr(input.message, 1000),
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await createNotification({
      userId: input.property.ownerId,
      type: 'enquiry',
      title: 'New Property Enquiry',
      body: `${input.tenantName} asked about "${input.property.title}".`,
      linkPath: '/owner',
    });
    return enquiryId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function replyToEnquiry(enquiry: Enquiry, ownerReply: string) {
  const path = `enquiries/${enquiry.enquiryId}`;
  try {
    await updateDoc(doc(db, 'enquiries', enquiry.enquiryId), {
      ownerReply: clampStr(ownerReply, 1000),
      status: 'replied',
      updatedAt: serverTimestamp(),
    });
    await createNotification({
      userId: enquiry.tenantId,
      type: 'enquiry',
      title: 'Owner Replied to Your Enquiry',
      body: `Reply received for "${enquiry.propertyTitle}".`,
      linkPath: '/tenant',
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export function subscribeEnquiriesByField(
  field: 'ownerId' | 'tenantId',
  uid: string,
  onData: (rows: Enquiry[]) => void
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'enquiries'), where(field, '==', uid)),
    (snap) => {
      const rows = snap.docs.map((d) => d.data() as Enquiry);
      rows.sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt));
      onData(rows);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'enquiries')
  );
}

export function subscribeAllEnquiriesAdmin(onData: (rows: Enquiry[]) => void): Unsubscribe {
  return onSnapshot(
    collection(db, 'enquiries'),
    (snap) => {
      const rows = snap.docs.map((d) => d.data() as Enquiry);
      rows.sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt));
      onData(rows);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'enquiries')
  );
}

export function subscribeFavourites(tenantId: string, onData: (rows: Favourite[]) => void): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'favourites'), where('tenantId', '==', tenantId)),
    (snap) => {
      onData(snap.docs.map((d) => d.data() as Favourite));
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'favourites')
  );
}

export async function toggleFavouriteProperty(tenantId: string, propertyId: string, currentlySaved: boolean) {
  const favouriteId = `${tenantId}_${propertyId}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 250);
  const path = `favourites/${favouriteId}`;
  try {
    if (currentlySaved) {
      await deleteDoc(doc(db, 'favourites', favouriteId));
    } else {
      await setDoc(doc(db, 'favourites', favouriteId), {
        favouriteId,
        tenantId,
        propertyId,
        createdAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, currentlySaved ? OperationType.DELETE : OperationType.CREATE, path);
  }
}

export async function recordRecentlyViewed(tenantId: string, propertyId: string) {
  const viewId = `${tenantId}_${propertyId}`.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 250);
  try {
    await setDoc(doc(db, 'recently_viewed', viewId), {
      viewId,
      tenantId,
      propertyId,
      viewedAt: serverTimestamp(),
    });
  } catch {
    // Non-blocking history tracking
  }
}

export function subscribeRecentlyViewed(tenantId: string, onData: (rows: RecentlyViewed[]) => void): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'recently_viewed'), where('tenantId', '==', tenantId)),
    (snap) => {
      const rows = snap.docs.map((d) => d.data() as RecentlyViewed);
      rows.sort((a, b) => timestampToMs(b.viewedAt) - timestampToMs(a.viewedAt));
      onData(rows);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'recently_viewed')
  );
}

export function subscribePropertyReviews(propertyId: string, onData: (rows: Review[]) => void): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'reviews'), where('propertyId', '==', propertyId)),
    (snap) => {
      const rows = snap.docs.map((d) => d.data() as Review);
      rows.sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt));
      onData(rows);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'reviews')
  );
}

export async function submitPropertyReview(input: {
  propertyId: string;
  tenantId: string;
  tenantName: string;
  rating: number;
  comment: string;
}) {
  const reviewId = makeId('rev');
  const path = `reviews/${reviewId}`;
  try {
    await setDoc(doc(db, 'reviews', reviewId), {
      reviewId,
      propertyId: input.propertyId,
      tenantId: input.tenantId,
      tenantName: clampStr(input.tenantName, 100),
      rating: Math.min(5, Math.max(1, Number(input.rating))),
      comment: clampStr(input.comment, 800),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

// ---------------------------------------------------------------------------
// Conversations & Real-time Messaging
// ---------------------------------------------------------------------------
export async function getOrCreateConversation(params: {
  property: Property;
  tenantId: string;
  tenantName: string;
}): Promise<Conversation> {
  const convId = `conv_${params.property.propertyId.slice(0, 24)}_${params.tenantId.slice(0, 24)}`.replace(/[^a-zA-Z0-9_-]/g, '');
  const ref = doc(db, 'conversations', convId);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as Conversation;
    }
    const payload = {
      conversationId: convId,
      propertyId: params.property.propertyId,
      propertyTitle: clampStr(params.property.title, 160),
      ownerId: params.property.ownerId,
      tenantId: params.tenantId,
      ownerName: clampStr(params.property.ownerName, 100),
      tenantName: clampStr(params.tenantName, 100),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, payload);
    const createdSnap = await getDoc(ref);
    return createdSnap.data() as Conversation;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `conversations/${convId}`);
  }
}

export function subscribeConversations(
  field: 'ownerId' | 'tenantId',
  uid: string,
  onData: (rows: Conversation[]) => void
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'conversations'), where(field, '==', uid)),
    (snap) => {
      const rows = snap.docs.map((d) => d.data() as Conversation);
      rows.sort((a, b) => timestampToMs(b.updatedAt) - timestampToMs(a.updatedAt));
      onData(rows);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'conversations')
  );
}

export function subscribeConversationMessages(
  conversationId: string,
  onData: (rows: ChatMessage[]) => void
): Unsubscribe {
  const path = `conversations/${conversationId}/messages`;
  return onSnapshot(
    query(collection(db, 'conversations', conversationId, 'messages'), orderBy('createdAt', 'asc')),
    (snap) => {
      onData(snap.docs.map((d) => d.data() as ChatMessage));
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path)
  );
}

export async function sendConversationMessage(params: {
  conversation: Conversation;
  senderId: string;
  senderRole: UserRole;
  body: string;
}) {
  const messageId = makeId('msg');
  const trimmed = clampStr(params.body, 2000);
  if (!trimmed) return;
  const msgPath = `conversations/${params.conversation.conversationId}/messages/${messageId}`;
  try {
    await setDoc(doc(db, 'conversations', params.conversation.conversationId, 'messages', messageId), {
      messageId,
      conversationId: params.conversation.conversationId,
      ownerId: params.conversation.ownerId,
      tenantId: params.conversation.tenantId,
      senderId: params.senderId,
      senderRole: params.senderRole,
      body: trimmed,
      createdAt: serverTimestamp(),
    });
    await updateDoc(doc(db, 'conversations', params.conversation.conversationId), {
      lastMessage: clampStr(trimmed, 500),
      lastMessageAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, msgPath);
  }
}

// ---------------------------------------------------------------------------
// Notifications, Complaints, Admin Logs
// ---------------------------------------------------------------------------
export async function createNotification(input: {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  linkPath?: string;
}) {
  const notificationId = makeId('ntf');
  try {
    await setDoc(doc(db, 'notifications', notificationId), {
      notificationId,
      userId: input.userId,
      type: input.type,
      title: clampStr(input.title, 120),
      body: clampStr(input.body, 500),
      ...(input.linkPath ? { linkPath: clampStr(input.linkPath, 160) } : {}),
      isRead: false,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `notifications/${notificationId}`);
  }
}

export function subscribeUserNotifications(userId: string, onData: (rows: AppNotification[]) => void): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'notifications'), where('userId', '==', userId)),
    (snap) => {
      const rows = snap.docs.map((d) => d.data() as AppNotification);
      rows.sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt));
      onData(rows);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'notifications')
  );
}

export async function markNotificationRead(notificationId: string) {
  try {
    await updateDoc(doc(db, 'notifications', notificationId), { isRead: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `notifications/${notificationId}`);
  }
}

export async function createComplaint(input: {
  userId: string;
  userName: string;
  propertyId?: string;
  subject: string;
  description: string;
}) {
  const complaintId = makeId('cmp');
  try {
    await setDoc(doc(db, 'complaints', complaintId), {
      complaintId,
      userId: input.userId,
      userName: clampStr(input.userName, 100),
      ...(input.propertyId ? { propertyId: clampStr(input.propertyId, 128) } : {}),
      subject: clampStr(input.subject, 160),
      description: clampStr(input.description, 1500),
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `complaints/${complaintId}`);
  }
}

export function subscribeUserComplaints(userId: string, onData: (rows: Complaint[]) => void): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'complaints'), where('userId', '==', userId)),
    (snap) => {
      const rows = snap.docs.map((d) => d.data() as Complaint);
      rows.sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt));
      onData(rows);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'complaints')
  );
}

export function subscribeAllComplaintsAdmin(onData: (rows: Complaint[]) => void): Unsubscribe {
  return onSnapshot(
    collection(db, 'complaints'),
    (snap) => {
      const rows = snap.docs.map((d) => d.data() as Complaint);
      rows.sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt));
      onData(rows);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'complaints')
  );
}

export async function adminUpdateComplaint(params: {
  complaintId: string;
  status: ComplaintStatus;
  adminNote: string;
  adminUid: string;
  adminEmail: string;
}) {
  try {
    await updateDoc(doc(db, 'complaints', params.complaintId), {
      status: params.status,
      adminNote: clampStr(params.adminNote, 500),
      updatedAt: serverTimestamp(),
    });
    await writeAdminLog({
      adminId: params.adminUid,
      adminEmail: params.adminEmail,
      action: 'UPDATE_COMPLAINT',
      targetType: 'complaint',
      targetId: params.complaintId,
      details: `Set complaint status to ${params.status}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `complaints/${params.complaintId}`);
  }
}

export async function writeAdminLog(input: {
  adminId: string;
  adminEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
}) {
  const logId = makeId('log');
  try {
    await setDoc(doc(db, 'admin_logs', logId), {
      logId,
      adminId: input.adminId,
      adminEmail: clampStr(input.adminEmail, 150),
      action: clampStr(input.action, 80),
      targetType: clampStr(input.targetType, 60),
      targetId: clampStr(input.targetId, 128),
      details: clampStr(input.details, 500),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `admin_logs/${logId}`);
  }
}

export function subscribeAdminLogs(onData: (rows: AdminLog[]) => void): Unsubscribe {
  return onSnapshot(
    collection(db, 'admin_logs'),
    (snap) => {
      const rows = snap.docs.map((d) => d.data() as AdminLog);
      rows.sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt));
      onData(rows);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'admin_logs')
  );
}

// ---------------------------------------------------------------------------
// Assisted / Third-Party On-Behalf Listings & Service Fee Tracking
// ---------------------------------------------------------------------------
export async function createAssistedListingRequest(input: {
  requesterUid: string;
  ownerName: string;
  ownerPhone: string;
  category: PropertyCategorySlug;
  district: string;
  city: string;
  locality: string;
  expectedRentInr: number;
  notes?: string;
  quotedFeeInr: number;
}): Promise<string> {
  const requestId = makeId('asr');
  const path = `assisted_requests/${requestId}`;
  try {
    await setDoc(doc(db, 'assisted_requests', requestId), {
      requestId,
      requesterUid: input.requesterUid,
      ownerName: clampStr(input.ownerName, 100),
      ownerPhone: clampStr(input.ownerPhone, 25),
      category: input.category,
      district: clampStr(input.district, 80),
      city: clampStr(input.city, 80),
      locality: clampStr(input.locality, 120),
      expectedRentInr: Math.max(0, Number(input.expectedRentInr || 0)),
      ...(input.notes ? { notes: clampStr(input.notes, 1000) } : {}),
      quotedFeeInr: Math.max(0, Number(input.quotedFeeInr || 0)),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return requestId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export function subscribeUserAssistedRequests(
  uid: string,
  onData: (rows: AssistedListingRequest[]) => void
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'assisted_requests'), where('requesterUid', '==', uid)),
    (snap) => {
      const rows = snap.docs.map((d) => d.data() as AssistedListingRequest);
      rows.sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt));
      onData(rows);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'assisted_requests')
  );
}

export function subscribeAllAssistedRequestsAdmin(
  onData: (rows: AssistedListingRequest[]) => void
): Unsubscribe {
  return onSnapshot(
    collection(db, 'assisted_requests'),
    (snap) => {
      const rows = snap.docs.map((d) => d.data() as AssistedListingRequest);
      rows.sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt));
      onData(rows);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'assisted_requests')
  );
}

export async function adminCreateAssistedProperty(params: {
  adminUid: string;
  adminEmail: string;
  listedByName: string;
  assistedOwnerName: string;
  ownerPhone: string;
  ownerWhatsapp?: string;
  title: string;
  description: string;
  category: PropertyCategorySlug;
  propertyType: string;
  district: string;
  city: string;
  locality: string;
  fullAddress: string;
  pinCode: string;
  monthlyRent: number;
  securityDeposit: number;
  areaSqFt: number;
  bedrooms: number;
  bathrooms: number;
  listingServiceChargeInr: number;
  serviceChargePaid: boolean;
  serviceChargeNotes?: string;
  isFeaturedTop?: boolean;
  subscriptionPlanId?: string;
  linkedRequestId?: string;
  coverImageUrl?: string;
}): Promise<string> {
  const propertyId = makeId('prop');
  const fallbackImg = params.coverImageUrl || resolveCategoryPhoto(params.category);

  try {
    await setDoc(doc(db, 'properties', propertyId), {
      propertyId,
      ownerId: params.adminUid,
      ownerName: clampStr(params.assistedOwnerName, 100),
      title: clampStr(params.title, 160),
      description: clampStr(params.description, 3000),
      category: params.category,
      propertyType: clampStr(params.propertyType, 60) || params.category,
      state: 'Madhya Pradesh',
      district: clampStr(params.district, 80),
      city: clampStr(params.city, 80),
      locality: clampStr(params.locality, 120),
      fullAddress: clampStr(params.fullAddress, 300),
      pinCode: clampStr(params.pinCode, 6) || '474001',
      monthlyRent: Math.max(0, Number(params.monthlyRent)),
      securityDeposit: Math.max(0, Number(params.securityDeposit)),
      areaSqFt: Math.max(10, Number(params.areaSqFt)),
      bedrooms: Math.max(0, Number(params.bedrooms)),
      bathrooms: Math.max(0, Number(params.bathrooms)),
      furnishing: 'semi_furnished',
      parking: 'two_wheeler',
      availableFrom: new Date().toISOString().slice(0, 10),
      preferredTenant: 'any',
      facilities: ['24x7 Water Supply'],
      galleryUrls: fallbackImg.startsWith('/') || fallbackImg.startsWith('http') ? [clampStr(fallbackImg, 600)] : [],
      ...(fallbackImg.startsWith('/') || fallbackImg.startsWith('http') ? { coverImageUrl: clampStr(fallbackImg, 600) } : {}),
      imageCount: fallbackImg.startsWith('/') || fallbackImg.startsWith('http') ? 1 : 0,
      status: 'active',
      occupancyStatus: 'available',
      approvalStatus: 'approved',
      verifiedBadge: true,
      subscriptionPlanId: clampStr(params.subscriptionPlanId || 'plan-standard', 64),
      isFeaturedTop: Boolean(params.isFeaturedTop),
      listedOnBehalfOfOwner: true,
      listedByName: clampStr(params.listedByName, 100),
      assistedOwnerName: clampStr(params.assistedOwnerName, 100),
      listingServiceChargeInr: Math.max(0, Number(params.listingServiceChargeInr || 0)),
      serviceChargePaid: Boolean(params.serviceChargePaid),
      ...(params.serviceChargeNotes ? { serviceChargeNotes: clampStr(params.serviceChargeNotes, 300) } : {}),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await setDoc(doc(db, 'property_contacts', propertyId), {
      propertyId,
      ownerId: params.adminUid,
      ownerName: clampStr(params.assistedOwnerName, 100),
      phone: clampStr(params.ownerPhone, 25),
      whatsappNumber: clampStr(params.ownerWhatsapp || params.ownerPhone, 25),
      updatedAt: serverTimestamp(),
    });

    if (params.linkedRequestId) {
      await updateDoc(doc(db, 'assisted_requests', params.linkedRequestId), {
        status: 'listed' as AssistedRequestStatus,
        listedPropertyId: propertyId,
        chargedFeeInr: Math.max(0, Number(params.listingServiceChargeInr || 0)),
        feePaid: Boolean(params.serviceChargePaid),
        updatedAt: serverTimestamp(),
      });
    }

    await writeAdminLog({
      adminId: params.adminUid,
      adminEmail: params.adminEmail,
      action: 'CREATE_ASSISTED_LISTING',
      targetType: 'property',
      targetId: propertyId,
      details: `Listed "${params.title}" on behalf of ${params.assistedOwnerName} (Service charge: ₹${params.listingServiceChargeInr}, paid=${params.serviceChargePaid})`,
    });

    return propertyId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `properties/${propertyId}`);
  }
}

export async function adminUpdateAssistedCharges(params: {
  propertyId: string;
  listingServiceChargeInr: number;
  serviceChargePaid: boolean;
  serviceChargeNotes?: string;
  isFeaturedTop?: boolean;
  adminUid: string;
  adminEmail: string;
}) {
  try {
    await updateDoc(doc(db, 'properties', params.propertyId), {
      listingServiceChargeInr: Math.max(0, Number(params.listingServiceChargeInr || 0)),
      serviceChargePaid: Boolean(params.serviceChargePaid),
      ...(params.serviceChargeNotes !== undefined ? { serviceChargeNotes: clampStr(params.serviceChargeNotes, 300) } : {}),
      ...(params.isFeaturedTop !== undefined ? { isFeaturedTop: Boolean(params.isFeaturedTop) } : {}),
      updatedAt: serverTimestamp(),
    });
    await writeAdminLog({
      adminId: params.adminUid,
      adminEmail: params.adminEmail,
      action: 'UPDATE_ASSISTED_FEE',
      targetType: 'property',
      targetId: params.propertyId,
      details: `Updated assisted listing charge ₹${params.listingServiceChargeInr} (paid=${params.serviceChargePaid})`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `properties/${params.propertyId}`);
  }
}

export async function adminUpdateAssistedRequest(params: {
  requestId: string;
  status: AssistedRequestStatus;
  chargedFeeInr: number;
  feePaid: boolean;
  adminUid: string;
  adminEmail: string;
}) {
  try {
    await updateDoc(doc(db, 'assisted_requests', params.requestId), {
      status: params.status,
      chargedFeeInr: Math.max(0, Number(params.chargedFeeInr || 0)),
      feePaid: Boolean(params.feePaid),
      updatedAt: serverTimestamp(),
    });
    await writeAdminLog({
      adminId: params.adminUid,
      adminEmail: params.adminEmail,
      action: 'UPDATE_ASSISTED_REQUEST',
      targetType: 'assisted_request',
      targetId: params.requestId,
      details: `Marked assisted request ${params.status} (charged ₹${params.chargedFeeInr}, paid=${params.feePaid})`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `assisted_requests/${params.requestId}`);
  }
}

// ---------------------------------------------------------------------------
// Rental Items (Cycle, Bike, Tools, Electronics, Furniture, Events)
// ---------------------------------------------------------------------------
export function subscribePublicRentalItems(onData: (rows: RentalItem[]) => void): Unsubscribe {
  const path = 'rental_items';
  const q = query(collection(db, path), where('status', 'in', ['active', 'rented']));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => d.data() as RentalItem);
      rows.sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt));
      onData(rows);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path)
  );
}

export function subscribeOwnerRentalItems(ownerId: string, onData: (rows: RentalItem[]) => void): Unsubscribe {
  const path = 'rental_items';
  const q = query(collection(db, path), where('ownerId', '==', ownerId));
  return onSnapshot(
    q,
    (snap) => {
      const rows = snap.docs.map((d) => d.data() as RentalItem);
      rows.sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt));
      onData(rows);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path)
  );
}

export function subscribeAllRentalItemsAdmin(onData: (rows: RentalItem[]) => void): Unsubscribe {
  const path = 'rental_items';
  return onSnapshot(
    collection(db, path),
    (snap) => {
      const rows = snap.docs.map((d) => d.data() as RentalItem);
      rows.sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt));
      onData(rows);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, path)
  );
}

export async function createRentalItemListing(input: {
  ownerId: string;
  ownerName: string;
  title: string;
  description: string;
  category: ItemCategorySlug;
  condition: ItemCondition;
  district: string;
  city: string;
  locality: string;
  dailyRentInr: number;
  weeklyRentInr?: number;
  monthlyRentInr?: number;
  securityDepositInr: number;
  deliveryOption: ItemDeliveryOption;
  imageUrl?: string;
}): Promise<string> {
  const itemId = makeId('itm');
  const path = `rental_items/${itemId}`;
  const img = input.imageUrl?.trim() || resolveItemPhoto(input.category);
  const safeDistrict = clampStr(input.district, 80) || 'Gwalior';
  const safeCity = clampStr(input.city, 80);

  try {
    await setDoc(doc(db, 'rental_items', itemId), {
      itemId,
      ownerId: input.ownerId,
      ownerName: clampStr(input.ownerName, 100) || 'Owner',
      title: clampStr(input.title, 160),
      description: clampStr(input.description, 2000),
      category: input.category,
      condition: input.condition,
      district: safeDistrict.length >= 2 ? safeDistrict : 'Gwalior',
      city: safeCity.length >= 2 ? safeCity : safeDistrict,
      locality: clampStr(input.locality, 120),
      dailyRentInr: Math.max(0, Math.min(1000000, Number(input.dailyRentInr || 0))),
      ...(input.weeklyRentInr && input.weeklyRentInr > 0 ? { weeklyRentInr: Math.min(5000000, Number(input.weeklyRentInr)) } : {}),
      ...(input.monthlyRentInr && input.monthlyRentInr > 0 ? { monthlyRentInr: Math.min(10000000, Number(input.monthlyRentInr)) } : {}),
      securityDepositInr: Math.max(0, Math.min(10000000, Number(input.securityDepositInr || 0))),
      deliveryOption: input.deliveryOption,
      ...(img ? { imageUrl: clampStr(img, 600) } : {}),
      status: 'active',
      occupancyStatus: 'available',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return itemId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function toggleRentalItemOccupancy(itemId: string, nextOccupancy: OccupancyStatus) {
  const path = `rental_items/${itemId}`;
  try {
    await updateDoc(doc(db, 'rental_items', itemId), {
      occupancyStatus: nextOccupancy,
      status: nextOccupancy === 'rented' ? 'rented' : 'active',
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteRentalItemListing(itemId: string) {
  const path = `rental_items/${itemId}`;
  try {
    await deleteDoc(doc(db, 'rental_items', itemId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function createItemBookingRequest(input: {
  item: RentalItem;
  renterId: string;
  renterName: string;
  startDate: string;
  durationDays: number;
  message?: string;
}): Promise<string> {
  const bookingId = makeId('ibkg');
  const path = `item_bookings/${bookingId}`;
  try {
    await setDoc(doc(db, 'item_bookings', bookingId), {
      bookingId,
      itemId: input.item.itemId,
      itemTitle: clampStr(input.item.title, 160),
      ownerId: input.item.ownerId,
      renterId: input.renterId,
      renterName: clampStr(input.renterName, 100),
      startDate: clampStr(input.startDate, 30),
      durationDays: Math.max(1, Number(input.durationDays || 1)),
      dailyRentInr: Math.max(0, Number(input.item.dailyRentInr || 0)),
      ...(input.message ? { message: clampStr(input.message, 1000) } : {}),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    await createNotification({
      userId: input.item.ownerId,
      type: 'booking',
      title: 'New Item Rental Request',
      body: `${input.renterName} requested to rent "${input.item.title}" for ${input.durationDays} day(s).`,
      linkPath: '/items',
    });
    return bookingId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateItemBookingStatus(
  booking: ItemBooking,
  status: BookingStatus,
  actorRole: 'owner' | 'renter' | 'admin'
) {
  const path = `item_bookings/${booking.bookingId}`;
  try {
    await updateDoc(doc(db, 'item_bookings', booking.bookingId), {
      status,
      updatedAt: serverTimestamp(),
    });
    const notifyUid = actorRole === 'renter' ? booking.ownerId : booking.renterId;
    await createNotification({
      userId: notifyUid,
      type: 'booking',
      title: `Item Booking ${status.charAt(0).toUpperCase() + status.slice(1)}`,
      body: `Request for "${booking.itemTitle}" is now ${status}.`,
      linkPath: '/items',
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export function subscribeItemBookingsByField(
  field: 'ownerId' | 'renterId',
  uid: string,
  onData: (rows: ItemBooking[]) => void
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'item_bookings'), where(field, '==', uid)),
    (snap) => {
      const rows = snap.docs.map((d) => d.data() as ItemBooking);
      rows.sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt));
      onData(rows);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'item_bookings')
  );
}

// ---------------------------------------------------------------------------
// Customer, Tenant, Renter & Owner Suggestions / Advice
// ---------------------------------------------------------------------------
export async function createSuggestion(input: {
  userId: string;
  userName: string;
  senderType: SuggestionSenderType;
  category: SuggestionCategory;
  city?: string;
  title: string;
  message: string;
  rating?: number;
}): Promise<string> {
  const suggestionId = makeId('sug');
  const path = `suggestions/${suggestionId}`;
  const cleanCity = clampStr(input.city, 80);
  const validRating =
    typeof input.rating === 'number' && Number.isFinite(input.rating) && input.rating >= 1 && input.rating <= 5
      ? Math.round(input.rating)
      : undefined;

  try {
    await setDoc(doc(db, 'suggestions', suggestionId), {
      suggestionId,
      userId: input.userId,
      userName: clampStr(input.userName, 100) || 'Customer',
      senderType: input.senderType,
      category: input.category,
      ...(cleanCity ? { city: cleanCity } : {}),
      title: clampStr(input.title, 140),
      message: clampStr(input.message, 1500),
      ...(validRating ? { rating: validRating } : {}),
      status: 'new',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return suggestionId;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export function subscribeUserSuggestions(
  userId: string,
  onData: (rows: Suggestion[]) => void
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'suggestions'), where('userId', '==', userId), limit(30)),
    (snap) => {
      const rows = snap.docs.map((d) => d.data() as Suggestion);
      rows.sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt));
      onData(rows);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'suggestions')
  );
}

export function subscribeAllSuggestionsAdmin(
  onData: (rows: Suggestion[]) => void
): Unsubscribe {
  return onSnapshot(
    query(collection(db, 'suggestions'), limit(100)),
    (snap) => {
      const rows = snap.docs.map((d) => d.data() as Suggestion);
      rows.sort((a, b) => timestampToMs(b.createdAt) - timestampToMs(a.createdAt));
      onData(rows);
    },
    (err) => handleFirestoreError(err, OperationType.LIST, 'suggestions')
  );
}

export async function adminUpdateSuggestion(params: {
  suggestion: Suggestion;
  status: SuggestionStatus;
  adminReply: string;
  adminUid: string;
  adminEmail: string;
}) {
  const path = `suggestions/${params.suggestion.suggestionId}`;
  const cleanReply = clampStr(params.adminReply, 1000);
  try {
    await updateDoc(doc(db, 'suggestions', params.suggestion.suggestionId), {
      status: params.status,
      ...(cleanReply ? { adminReply: cleanReply } : {}),
      updatedAt: serverTimestamp(),
    });

    await createNotification({
      userId: params.suggestion.userId,
      type: 'system',
      title: `Suggestion Update: ${params.status.charAt(0).toUpperCase() + params.status.slice(1)}`,
      body: cleanReply
        ? `Reply on "${params.suggestion.title}": ${cleanReply.slice(0, 140)}`
        : `Your suggestion "${params.suggestion.title}" was marked as ${params.status}.`,
      linkPath: '/',
    });

    await writeAdminLog({
      adminId: params.adminUid,
      adminEmail: params.adminEmail,
      action: 'UPDATE_SUGGESTION',
      targetType: 'suggestion',
      targetId: params.suggestion.suggestionId,
      details: `Updated suggestion "${params.suggestion.title}" to status=${params.status}`,
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deleteSuggestion(suggestionId: string) {
  const path = `suggestions/${suggestionId}`;
  try {
    await deleteDoc(doc(db, 'suggestions', suggestionId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

