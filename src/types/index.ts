export type UserRole = 'tenant' | 'owner' | 'admin';

export type PropertyCategorySlug =
  | 'rooms'
  | 'pg_hostels'
  | 'shops'
  | 'houses'
  | 'flats'
  | 'offices'
  | 'commercial'
  | 'warehouses'
  | 'godowns'
  | 'others';

export type PropertyStatus =
  | 'draft'
  | 'pending_approval'
  | 'approved'
  | 'rejected'
  | 'active'
  | 'rented'
  | 'expired'
  | 'suspended';

export type OccupancyStatus = 'available' | 'vacating_soon' | 'rented';

export type ApprovalStatus = 'pending' | 'approved' | 'rejected';

export type FurnishingStatus = 'unfurnished' | 'semi_furnished' | 'fully_furnished';

export type ParkingOption = 'none' | 'two_wheeler' | 'four_wheeler' | 'both';

export type PreferredTenantType = 'any' | 'family' | 'bachelors' | 'students' | 'business';

export type BookingStatus = 'pending' | 'confirmed' | 'rejected' | 'cancelled' | 'completed';

export type EnquiryStatus = 'open' | 'replied' | 'closed';

export type SubscriptionStatus = 'pending' | 'active' | 'expired' | 'cancelled' | 'failed';

export type PaymentStatus = 'created' | 'verified' | 'failed' | 'cancelled';

export type PaymentPurpose = 'subscription' | 'contact_unlock';

export type ComplaintStatus = 'open' | 'in_review' | 'resolved' | 'dismissed';

export type AssistedRequestStatus = 'pending' | 'in_progress' | 'listed' | 'closed';

export type NotificationType =
  | 'booking'
  | 'enquiry'
  | 'approval'
  | 'subscription'
  | 'payment'
  | 'system';

export interface UserProfile {
  uid: string;
  displayName: string;
  role: UserRole;
  avatarUrl?: string;
  district?: string;
  city?: string;
  isBlocked: boolean;
  showPhonePublicly: boolean;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface UserPrivate {
  uid: string;
  email: string;
  phone?: string;
  whatsappNumber?: string;
  address?: string;
  updatedAt: unknown;
}

export interface PropertyImageRecord {
  imageId: string;
  propertyId: string;
  ownerId: string;
  url: string;
  storagePath: string;
  fileName: string;
  mimeType: 'image/jpeg' | 'image/jpg' | 'image/png' | 'image/webp';
  sizeBytes: number;
  isCover: boolean;
  sortOrder: number;
  createdAt: unknown;
}

export interface Property {
  propertyId: string;
  ownerId: string;
  ownerName: string;
  title: string;
  description: string;
  category: PropertyCategorySlug;
  propertyType: string;
  state: string;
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
  furnishing: FurnishingStatus;
  floorNumber?: string;
  parking: ParkingOption;
  availableFrom: string;
  preferredTenant: PreferredTenantType;
  facilities: string[];
  galleryUrls: string[];
  coverImageUrl?: string;
  imageCount: number;
  status: PropertyStatus;
  occupancyStatus?: OccupancyStatus;
  vacatingDate?: string;
  latitude?: number;
  longitude?: number;
  approvalStatus: ApprovalStatus;
  rejectionReason?: string;
  verifiedBadge: boolean;
  subscriptionPlanId?: string;
  subscriptionExpiresAt?: string;
  isFeaturedTop?: boolean;
  featuredExtraChargeInr?: number;
  featuredExpiresAt?: string;
  listedOnBehalfOfOwner?: boolean;
  listedByName?: string;
  assistedOwnerName?: string;
  listingServiceChargeInr?: number;
  serviceChargePaid?: boolean;
  serviceChargeNotes?: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface PropertyContact {
  propertyId: string;
  ownerId: string;
  ownerName: string;
  phone: string;
  whatsappNumber?: string;
  updatedAt: unknown;
}

export interface ContactUnlock {
  unlockId: string;
  tenantId: string;
  propertyId: string;
  propertyTitle: string;
  ownerId: string;
  amountInr: number;
  paymentId: string;
  createdAt: unknown;
}

export interface AssistedListingRequest {
  requestId: string;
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
  chargedFeeInr?: number;
  feePaid?: boolean;
  listedPropertyId?: string;
  status: AssistedRequestStatus;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface PropertyCategory {
  categoryId: string;
  nameEn: string;
  nameHi: string;
  slug: PropertyCategorySlug;
  isActive: boolean;
  sortOrder: number;
  imageUrl?: string;
  updatedAt?: unknown;
}

export interface LocationItem {
  locationId: string;
  state: string;
  district: string;
  city: string;
  isPopular: boolean;
  isActive: boolean;
  updatedAt?: unknown;
}

export interface SubscriptionPlan {
  planId: string;
  name: string;
  priceInr: number;
  durationDays: number;
  maxImages: number;
  description?: string;
  isFree?: boolean;
  isActive: boolean;
  sortOrder: number;
  updatedAt?: unknown;
}

export interface SubscriptionRecord {
  subscriptionId: string;
  ownerId: string;
  propertyId: string;
  planId: string;
  planName: string;
  amountInr: number;
  durationDays: number;
  topBoostIncluded?: boolean;
  topBoostChargeInr?: number;
  status: SubscriptionStatus;
  paymentId?: string;
  startsAt?: string;
  expiresAt?: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface PaymentRecord {
  paymentId: string;
  ownerId: string;
  propertyId: string;
  subscriptionId: string;
  planId: string;
  purpose?: PaymentPurpose;
  razorpayOrderId: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
  amountInr: number;
  currency: 'INR';
  method?: string;
  status: PaymentStatus;
  receiptNumber: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface Booking {
  bookingId: string;
  propertyId: string;
  propertyTitle: string;
  ownerId: string;
  tenantId: string;
  tenantName: string;
  moveInDate: string;
  durationMonths: number;
  monthlyRent: number;
  message?: string;
  status: BookingStatus;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface Enquiry {
  enquiryId: string;
  propertyId: string;
  propertyTitle: string;
  ownerId: string;
  tenantId: string;
  tenantName: string;
  subject: string;
  message: string;
  ownerReply?: string;
  status: EnquiryStatus;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface Favourite {
  favouriteId: string;
  tenantId: string;
  propertyId: string;
  createdAt: unknown;
}

export interface RecentlyViewed {
  viewId: string;
  tenantId: string;
  propertyId: string;
  viewedAt: unknown;
}

export interface Conversation {
  conversationId: string;
  propertyId: string;
  propertyTitle: string;
  ownerId: string;
  tenantId: string;
  ownerName: string;
  tenantName: string;
  lastMessage?: string;
  lastMessageAt?: unknown;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface ChatMessage {
  messageId: string;
  conversationId: string;
  ownerId: string;
  tenantId: string;
  senderId: string;
  senderRole: UserRole;
  body: string;
  createdAt: unknown;
}

export interface AppNotification {
  notificationId: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  linkPath?: string;
  isRead: boolean;
  createdAt: unknown;
}

export interface Review {
  reviewId: string;
  propertyId: string;
  tenantId: string;
  tenantName: string;
  rating: number;
  comment: string;
  createdAt: unknown;
}

export interface Complaint {
  complaintId: string;
  userId: string;
  userName: string;
  propertyId?: string;
  subject: string;
  description: string;
  status: ComplaintStatus;
  adminNote?: string;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface AdminLog {
  logId: string;
  adminId: string;
  adminEmail: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  createdAt: unknown;
}

export interface WebsiteSettings {
  brandName: string;
  taglineEn: string;
  taglineHi: string;
  supportEmail: string;
  supportPhone: string;
  whatsappSupport?: string;
  cityFocus: string;
  requireAdminApproval: boolean;
  maintenanceMode: boolean;
  topListingExtraChargeInr?: number;
  contactUnlockFeeInr?: number;
  assistedListingBaseFeeInr?: number;
  ownerGuideVideoUrl?: string;
  tenantGuideVideoUrl?: string;
  updatedAt: unknown;
  updatedBy: string;
}

export interface SearchFilterState {
  query: string;
  category: string;
  district: string;
  city: string;
  locality: string;
  minRent: string;
  maxRent: string;
  bedrooms: string;
  bathrooms: string;
  furnishing: string;
  availableFrom: string;
  availability: 'all' | 'available' | 'vacating_soon' | 'rented';
  sortBy: 'newest' | 'rent_asc' | 'rent_desc';
}

export type ItemCategorySlug =
  | 'cycle'
  | 'bike'
  | 'tools'
  | 'electronics'
  | 'furniture'
  | 'events'
  | 'others';

export type ItemCondition = 'like_new' | 'good' | 'used';

export type ItemDeliveryOption = 'pickup_only' | 'delivery_available';

export interface RentalItem {
  itemId: string;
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
  status: 'active' | 'rented' | 'suspended';
  occupancyStatus: OccupancyStatus;
  createdAt: unknown;
  updatedAt: unknown;
}

export interface ItemBooking {
  bookingId: string;
  itemId: string;
  itemTitle: string;
  ownerId: string;
  renterId: string;
  renterName: string;
  startDate: string;
  durationDays: number;
  dailyRentInr: number;
  message?: string;
  status: BookingStatus;
  createdAt: unknown;
  updatedAt: unknown;
}

export type SuggestionStatus = 'new' | 'reviewed' | 'planned' | 'implemented' | 'archived';

export type SuggestionSenderType = 'tenant' | 'owner' | 'item_renter' | 'customer';

export type SuggestionCategory =
  | 'website_feature'
  | 'property_search'
  | 'pricing_plans'
  | 'support_safety'
  | 'new_city'
  | 'other';

export interface Suggestion {
  suggestionId: string;
  userId: string;
  userName: string;
  senderType: SuggestionSenderType;
  category: SuggestionCategory;
  city?: string;
  title: string;
  message: string;
  rating?: number;
  status: SuggestionStatus;
  adminReply?: string;
  createdAt: unknown;
  updatedAt: unknown;
}

