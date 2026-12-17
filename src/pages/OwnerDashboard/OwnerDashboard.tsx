import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  CalendarCheck,
  Check,
  CheckCircle2,
  Clock,
  CreditCard,
  Edit3,
  Handshake,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  Lock,
  MapPin,
  MessageSquare,
  PlusCircle,
  Receipt,
  Settings,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  AssistedListingRequest,
  Booking,
  Conversation,
  Enquiry,
  FurnishingStatus,
  OccupancyStatus,
  ParkingOption,
  PaymentRecord,
  PreferredTenantType,
  Property,
  PropertyCategorySlug,
  SubscriptionPlan,
  SubscriptionRecord,
} from '@/src/types';
import { useAuth } from '@/src/contexts/AuthContext';
import { useSettings } from '@/src/contexts/SettingsContext';
import { FACILITY_OPTIONS, MP_DISTRICTS } from '@/src/data/mpLocations';
import { resolveCategoryPhoto } from '@/src/data/mediaAssets';
import {
  createOrUpdateUserAccount,
  createOwnerProperty,
  deletePropertyListing,
  formatTimestamp,
  makeId,
  ownerToggleOccupancyStatus,
  ownerUpdatePropertyDetails,
  ownerUpdatePropertyStatus,
  replyToEnquiry,
  subscribeBookingsByField,
  subscribeConversations,
  subscribeEnquiriesByField,
  subscribeOwnerPayments,
  subscribeOwnerProperties,
  subscribeOwnerSubscriptions,
  subscribeUserAssistedRequests,
  timestampToMs,
  updateBookingStatus,
} from '@/src/services/firebase/firestoreService';
import { DashboardLayout, SidebarNavItem } from '@/src/components/DashboardLayout/DashboardLayout';
import { SeoHead } from '@/src/components/SEO/SeoHead';
import { ImageUploader } from '@/src/components/ImageUploader/ImageUploader';
import { UploadedImageItem } from '@/src/services/storage/uploadService';
import { MessagesPanel } from '@/src/components/Messaging/MessagesPanel';
import { ReceiptModal } from '@/src/components/Modals/ReceiptModal';
import { AssistedRequestModal } from '@/src/components/AssistedListing/AssistedRequestModal';
import { LocationPinPicker } from '@/src/components/RentalMap/LocationPinPicker';
import { getAvailabilityMeta, getPropertyAvailability } from '@/src/utils/availability';
import {
  fetchPaymentGatewayStatus,
  RazorpayConfigStatus,
  startSubscriptionCheckout,
} from '@/src/services/payments/razorpayService';
import { formatFirebaseError } from '@/src/services/firebase/errors';

interface OwnerDashboardProps {
  onBackHome: () => void;
  onViewProperty: (propertyId: string) => void;
  initialTab?: string;
  initialConversationId?: string | null;
}

export function OwnerDashboard({
  onBackHome,
  onViewProperty,
  initialTab = 'overview',
  initialConversationId = null,
}: OwnerDashboardProps) {
  const { firebaseUser, profile, privateInfo, refreshProfile } = useAuth();
  const { categories, plans, settings } = useSettings();

  const [activeTab, setActiveTab] = useState(initialTab);
  const [properties, setProperties] = useState<Property[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [subscriptions, setSubscriptions] = useState<SubscriptionRecord[]>([]);
  const [assistedRequests, setAssistedRequests] = useState<AssistedListingRequest[]>([]);
  const [assistedModalOpen, setAssistedModalOpen] = useState(false);
  const [gatewayStatus, setGatewayStatus] = useState<RazorpayConfigStatus | null>(null);
  const [selectedReceipt, setSelectedReceipt] = useState<PaymentRecord | null>(null);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // 5-Step Add Property Wizard state
  const [step, setStep] = useState(1);
  const [draftPropId, setDraftPropId] = useState(() => makeId('prop'));
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<PropertyCategorySlug>('rooms');
  const [propertyType, setPropertyType] = useState('Single Room');
  const [description, setDescription] = useState('');
  const [stateName] = useState('Madhya Pradesh');
  const [district, setDistrict] = useState('Gwalior');
  const [city, setCity] = useState('Gwalior');
  const [locality, setLocality] = useState('');
  const [fullAddress, setFullAddress] = useState('');
  const [pinCode, setPinCode] = useState('474001');
  const [monthlyRent, setMonthlyRent] = useState('4500');
  const [securityDeposit, setSecurityDeposit] = useState('4500');
  const [areaSqFt, setAreaSqFt] = useState('250');
  const [bedrooms, setBedrooms] = useState('1');
  const [bathrooms, setBathrooms] = useState('1');
  const [furnishing, setFurnishing] = useState<FurnishingStatus>('semi_furnished');
  const [floorNumber, setFloorNumber] = useState('Ground');
  const [parking, setParking] = useState<ParkingOption>('two_wheeler');
  const [availableFrom, setAvailableFrom] = useState(() => new Date().toISOString().slice(0, 10));
  const [wizardOccupancy, setWizardOccupancy] = useState<OccupancyStatus>('available');
  const [wizardVacatingDate, setWizardVacatingDate] = useState('');
  const [pinLat, setPinLat] = useState<number | undefined>(undefined);
  const [pinLng, setPinLng] = useState<number | undefined>(undefined);
  const [preferredTenant, setPreferredTenant] = useState<PreferredTenantType>('any');
  const [facilities, setFacilities] = useState<string[]>(['24x7 Water Supply']);
  const [uploadedImages, setUploadedImages] = useState<UploadedImageItem[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState<string>('plan-free');
  const [includeTopBoost, setIncludeTopBoost] = useState(false);
  const [submittingProp, setSubmittingProp] = useState(false);

  // Inline vacating-soon date editor for My Properties
  const [vacatingPromptPropId, setVacatingPromptPropId] = useState<string | null>(null);
  const [vacatingDraftDate, setVacatingDraftDate] = useState('');

  // Edit property modal state
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);
  const [editRent, setEditRent] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editOccupancy, setEditOccupancy] = useState<OccupancyStatus>('available');
  const [editVacatingDate, setEditVacatingDate] = useState('');
  const [editLat, setEditLat] = useState<number | undefined>(undefined);
  const [editLng, setEditLng] = useState<number | undefined>(undefined);

  // Reply enquiry state
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});

  // Subscription checkout selection
  const [subscribePropId, setSubscribePropId] = useState('');
  const [payingPlanId, setPayingPlanId] = useState<string | null>(null);

  // Profile form state
  const [profName, setProfName] = useState(profile?.displayName || '');
  const [profPhone, setProfPhone] = useState(privateInfo?.phone || '');
  const [profWhatsapp, setProfWhatsapp] = useState(privateInfo?.whatsappNumber || '');
  const [profDistrict, setProfDistrict] = useState(profile?.district || 'Gwalior');
  const [profCity, setProfCity] = useState(profile?.city || 'Gwalior');
  const [profPublicPhone, setProfPublicPhone] = useState(Boolean(profile?.showPhonePublicly));
  const [savingProfile, setSavingProfile] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const u1 = subscribeOwnerProperties(uid, setProperties);
    const u2 = subscribeBookingsByField('ownerId', uid, setBookings);
    const u3 = subscribeEnquiriesByField('ownerId', uid, setEnquiries);
    const u4 = subscribeConversations('ownerId', uid, setConversations);
    const u5 = subscribeOwnerPayments(uid, setPayments);
    const u6 = subscribeOwnerSubscriptions(uid, setSubscriptions);
    const u7 = subscribeUserAssistedRequests(uid, setAssistedRequests);
    fetchPaymentGatewayStatus().then(setGatewayStatus);
    return () => {
      u1();
      u2();
      u3();
      u4();
      u5();
      u6();
      u7();
    };
  }, [firebaseUser]);

  useEffect(() => {
    if (properties.length > 0 && !subscribePropId) {
      setSubscribePropId(properties[0].propertyId);
    }
  }, [properties, subscribePropId]);

  useEffect(() => {
    if (profile) {
      setProfName(profile.displayName);
      setProfDistrict(profile.district || 'Gwalior');
      setProfCity(profile.city || 'Gwalior');
      setProfPublicPhone(Boolean(profile.showPhonePublicly));
    }
    if (privateInfo) {
      setProfPhone(privateInfo.phone || '');
      setProfWhatsapp(privateInfo.whatsappNumber || '');
    }
  }, [profile, privateInfo]);

  const stats = useMemo(() => {
    const activeCount = properties.filter((p) => p.status === 'active').length;
    const pendingCount = properties.filter((p) => p.status === 'pending_approval').length;
    const verifiedBookingsIncome = bookings
      .filter((b) => b.status === 'confirmed' || b.status === 'completed')
      .reduce((acc, b) => acc + Number(b.monthlyRent || 0), 0);
    return {
      totalProperties: properties.length,
      activeCount,
      pendingCount,
      totalEnquiries: enquiries.length,
      totalBookings: bookings.length,
      confirmedRentValue: verifiedBookingsIncome,
    };
  }, [properties, bookings, enquiries]);

  // 6-Month Activity Bar Data computed from real bookings & properties
  const monthlyChartData = useMemo(() => {
    const months: Array<{ label: string; key: string; count: number }> = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        label: d.toLocaleString('en-US', { month: 'short' }),
        key: `${d.getFullYear()}-${d.getMonth()}`,
        count: 0,
      });
    }
    bookings.forEach((b) => {
      const ms = timestampToMs(b.createdAt);
      if (!ms) return;
      const d = new Date(ms);
      const k = `${d.getFullYear()}-${d.getMonth()}`;
      const slot = months.find((m) => m.key === k);
      if (slot) slot.count += 1;
    });
    const maxVal = Math.max(1, ...months.map((m) => m.count));
    return { months, maxVal };
  }, [bookings]);

  const navItems: SidebarNavItem[] = [
    { id: 'overview', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'add_property', label: 'Add New Property', icon: <PlusCircle className="w-4 h-4" /> },
    { id: 'my_properties', label: 'My Properties', icon: <Building2 className="w-4 h-4" />, badge: properties.length },
    { id: 'images', label: 'Property Images', icon: <ImageIcon className="w-4 h-4" /> },
    { id: 'bookings', label: 'Booking Requests', icon: <CalendarCheck className="w-4 h-4" />, badge: bookings.filter((b) => b.status === 'pending').length },
    { id: 'enquiries', label: 'Tenant Enquiries', icon: <Inbox className="w-4 h-4" />, badge: enquiries.filter((e) => e.status === 'open').length },
    { id: 'messages', label: 'Messages', icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'payments', label: 'Payment History', icon: <Receipt className="w-4 h-4" /> },
    { id: 'subscriptions', label: 'Subscription Plans', icon: <CreditCard className="w-4 h-4" /> },
    { id: 'profile', label: 'Profile Settings', icon: <Settings className="w-4 h-4" /> },
  ];

  const toggleFacility = (fac: string) => {
    setFacilities((prev) =>
      prev.includes(fac) ? prev.filter((item) => item !== fac) : [...prev, fac].slice(0, 20)
    );
  };

  const resetWizard = () => {
    setStep(1);
    setDraftPropId(makeId('prop'));
    setTitle('');
    setDescription('');
    setLocality('');
    setFullAddress('');
    setPinLat(undefined);
    setPinLng(undefined);
    setWizardOccupancy('available');
    setWizardVacatingDate('');
    setUploadedImages([]);
  };

  const handleCreateProperty = async (asDraft: boolean) => {
    if (!firebaseUser || !profile) {
      setToast({
        type: 'err',
        text: 'Please sign in and complete your Property Owner profile before submitting a listing.',
      });
      return;
    }
    if (title.trim().length < 3 || description.trim().length < 10) {
      setToast({ type: 'err', text: 'Title (min 3 chars) and Description (min 10 chars) are required.' });
      setStep(1);
      return;
    }
    if (
      locality.trim().length < 2 ||
      fullAddress.trim().length < 5 ||
      (city.trim() || district).length < 2 ||
      !/^\d{6}$/.test(pinCode.trim())
    ) {
      setToast({
        type: 'err',
        text: 'Locality (min 2 chars), Full Address (min 5 chars), City, and a valid 6-digit PIN Code are required.',
      });
      setStep(2);
      return;
    }
    const parsedRent = Number(monthlyRent);
    const parsedDeposit = Number(securityDeposit);
    const parsedArea = Number(areaSqFt);
    if (!Number.isFinite(parsedRent) || parsedRent < 0 || !Number.isFinite(parsedDeposit) || parsedDeposit < 0) {
      setToast({ type: 'err', text: 'Monthly rent and security deposit must be valid non-negative numbers.' });
      setStep(3);
      return;
    }
    if (!Number.isFinite(parsedArea) || parsedArea < 10) {
      setToast({ type: 'err', text: 'Property area must be at least 10 Sq. Ft.' });
      setStep(3);
      return;
    }

    setSubmittingProp(true);
    setToast(null);
    try {
      await createOwnerProperty(
        {
          propertyId: draftPropId,
          ownerId: firebaseUser.uid,
          ownerName: profile.displayName,
          title: title.trim(),
          description: description.trim(),
          category,
          propertyType: propertyType.trim().length >= 2 ? propertyType.trim() : category,
          state: stateName,
          district,
          city: city.trim() || district,
          locality: locality.trim(),
          fullAddress: fullAddress.trim(),
          pinCode: pinCode.trim(),
          monthlyRent: parsedRent,
          securityDeposit: parsedDeposit,
          areaSqFt: parsedArea,
          bedrooms: Number(bedrooms) || 0,
          bathrooms: Number(bathrooms) || 0,
          furnishing,
          floorNumber: floorNumber.trim(),
          parking,
          availableFrom,
          preferredTenant,
          facilities,
          galleryUrls: uploadedImages.map((i) => i.url),
          coverImageUrl: uploadedImages.find((i) => i.isCover)?.url || uploadedImages[0]?.url,
          imageCount: uploadedImages.length,
          status: asDraft ? 'draft' : 'pending_approval',
          occupancyStatus: wizardOccupancy,
          vacatingDate: wizardOccupancy === 'vacating_soon' ? wizardVacatingDate || availableFrom : '',
          latitude: pinLat,
          longitude: pinLng,
          subscriptionPlanId: selectedPlanId,
        },
        uploadedImages,
        {
          phone: privateInfo?.phone,
          whatsappNumber: privateInfo?.whatsappNumber,
        }
      );
      setToast({
        type: 'ok',
        text: asDraft
          ? 'Property saved as Draft.'
          : 'Property submitted for Admin Approval! Activate a plan (Free or Paid + Top Boost) in Subscription Plans.',
      });
      setSubscribePropId(draftPropId);
      resetWizard();
      setActiveTab('my_properties');
    } catch (err) {
      setToast({ type: 'err', text: formatFirebaseError(err, 'Failed to save property.') });
    } finally {
      setSubmittingProp(false);
    }
  };

  const topBoostExtraInr = Number(settings.topListingExtraChargeInr ?? 99);

  const handlePayPlan = async (plan: SubscriptionPlan) => {
    if (!firebaseUser || !profile) return;
    const targetProp = properties.find((p) => p.propertyId === subscribePropId);
    if (!targetProp) {
      setToast({ type: 'err', text: 'Please select one of your properties first (or create a listing first).' });
      return;
    }
    setPayingPlanId(plan.planId);
    setToast(null);
    try {
      const res = await startSubscriptionCheckout({
        ownerId: firebaseUser.uid,
        ownerName: profile.displayName,
        ownerEmail: privateInfo?.email || firebaseUser.email || '',
        ownerPhone: privateInfo?.phone,
        propertyId: targetProp.propertyId,
        propertyTitle: targetProp.title,
        plan,
        includeTopBoost,
        topBoostExtraInr,
        brandName: settings.brandName || 'RentMySpace',
      });
      setToast({ type: res.ok ? 'ok' : 'err', text: res.message });
    } catch (err) {
      setToast({ type: 'err', text: formatFirebaseError(err, 'Unable to start payment.') });
    } finally {
      setPayingPlanId(null);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !profile) return;
    setSavingProfile(true);
    try {
      await createOrUpdateUserAccount({
        uid: firebaseUser.uid,
        displayName: profName,
        role: profile.role,
        email: privateInfo?.email || firebaseUser.email || '',
        phone: profPhone,
        whatsappNumber: profWhatsapp,
        district: profDistrict,
        city: profCity,
        showPhonePublicly: profPublicPhone,
        isNew: false,
      });
      await refreshProfile();
      setToast({ type: 'ok', text: 'Owner profile & privacy settings updated.' });
    } catch (err) {
      setToast({ type: 'err', text: formatFirebaseError(err, 'Failed to update profile.') });
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <DashboardLayout
      title="Owner Dashboard"
      subtitle="Property Management Portal"
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onBackHome={onBackHome}
    >
      <SeoHead
        title={`Owner Dashboard | ${settings.brandName || 'RentMySpace'}`}
        description="Manage your Madhya Pradesh rental listings, photos, booking requests, tenant enquiries, and subscription plans."
        path="/owner-dashboard"
        noIndex
      />
      {toast && (
        <div
          className={`mb-5 p-3.5 rounded-xl border text-sm font-medium flex items-center justify-between gap-3 ${
            toast.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)} className="text-xs underline">
            Dismiss
          </button>
        </div>
      )}

      {/* OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500">Total Properties</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{stats.totalProperties}</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500">Active Listings</p>
              <p className="text-2xl font-extrabold text-emerald-600 mt-1 tabular-nums">{stats.activeCount}</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500">Pending Approval</p>
              <p className="text-2xl font-extrabold text-amber-600 mt-1 tabular-nums">{stats.pendingCount}</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500">Total Enquiries</p>
              <p className="text-2xl font-extrabold text-blue-600 mt-1 tabular-nums">{stats.totalEnquiries}</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500">Total Bookings</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{stats.totalBookings}</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500">Confirmed Rent Value</p>
              <p className="text-2xl font-extrabold text-blue-600 mt-1 tabular-nums">
                ₹{stats.confirmedRentValue.toLocaleString('en-IN')}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Bookings Activity Chart */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900">Booking Activity (Last 6 Months)</h2>
                  <p className="text-xs text-slate-500">Computed from live Firestore booking requests</p>
                </div>
              </div>
              <div className="h-44 flex items-end gap-4 pt-4">
                {monthlyChartData.months.map((m) => {
                  const pct = Math.max(8, Math.round((m.count / monthlyChartData.maxVal) * 100));
                  return (
                    <div key={m.key} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                      <span className="text-xs font-semibold text-slate-700 tabular-nums">{m.count}</span>
                      <div className="w-full max-w-[44px] bg-blue-100 rounded-t-lg overflow-hidden h-full flex items-end">
                        <div
                          className="w-full bg-blue-600 rounded-t-lg transition-all"
                          style={{ height: `${pct}%` }}
                        />
                      </div>
                      <span className="text-xs text-slate-500">{m.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Quick Actions */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-6 flex flex-col justify-between">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900 mb-3">Quick Actions</h2>
                <p className="text-sm text-slate-600 mb-4">
                  Publish spaces in Madhya Pradesh with verified photos and track every tenant booking request.
                </p>
              </div>
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('add_property')}
                  className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
                >
                  + Add New Property
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('subscriptions')}
                  className="w-full py-2.5 px-4 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-800 text-sm font-semibold"
                >
                  Manage Subscription Plans
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5-STEP ADD PROPERTY WIZARD */}
      {activeTab === 'add_property' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 max-w-4xl">
          <div className="flex flex-wrap items-center gap-2 pb-5 mb-6 border-b border-slate-200">
            {[
              { n: 1, label: 'Basic Info' },
              { n: 2, label: 'Location (MP)' },
              { n: 3, label: 'Property Details' },
              { n: 4, label: 'Upload Photos' },
              { n: 5, label: 'Review & Submit' },
            ].map((s) => (
              <button
                key={s.n}
                type="button"
                onClick={() => setStep(s.n)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  step === s.n
                    ? 'bg-blue-600 text-white'
                    : step > s.n
                    ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {s.n}. {s.label}
              </button>
            ))}
          </div>

          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Property Title</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Spacious Furnished Room near Morar Market"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Property Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as PropertyCategorySlug)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-white"
                  >
                    {categories.map((c) => (
                      <option key={c.categoryId} value={c.slug}>{c.nameEn}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Property Type</label>
                  <input
                    type="text"
                    value={propertyType}
                    onChange={(e) => setPropertyType(e.target.value)}
                    placeholder="e.g. 2 BHK, Retail Shop, Warehouse Shed"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Property Description</label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe layout, nearby landmarks, water/power supply, and lease terms..."
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold"
                >
                  Next: Location
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">State</label>
                  <input
                    type="text"
                    value={stateName}
                    readOnly
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-slate-50 text-slate-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">District (MP)</label>
                  <select
                    value={district}
                    onChange={(e) => {
                      setDistrict(e.target.value);
                      setCity(e.target.value);
                    }}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-white"
                  >
                    {MP_DISTRICTS.map((d) => (
                      <option key={d} value={d}>{d}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">City / Town</label>
                  <input
                    type="text"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Area / Locality</label>
                  <input
                    type="text"
                    value={locality}
                    onChange={(e) => setLocality(e.target.value)}
                    placeholder="e.g. Morar, City Centre, MP Nagar, Vijay Nagar"
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">PIN Code (6 Digits)</label>
                  <input
                    type="text"
                    maxLength={6}
                    value={pinCode}
                    onChange={(e) => setPinCode(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl font-mono-num"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Street Address</label>
                <input
                  type="text"
                  value={fullAddress}
                  onChange={(e) => setFullAddress(e.target.value)}
                  placeholder="House/Shop No., Street, Landmark"
                  className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
                />
              </div>
              <LocationPinPicker
                district={district}
                latitude={pinLat}
                longitude={pinLng}
                onChange={({ latitude, longitude }) => {
                  setPinLat(latitude);
                  setPinLng(longitude);
                }}
              />
              <div className="flex justify-between">
                <button type="button" onClick={() => setStep(1)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold">
                  Back
                </button>
                <button type="button" onClick={() => setStep(3)} className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold">
                  Next: Property Details
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Monthly Rent (₹)</label>
                  <input type="number" min={0} value={monthlyRent} onChange={(e) => setMonthlyRent(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl tabular-nums" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Security Deposit (₹)</label>
                  <input type="number" min={0} value={securityDeposit} onChange={(e) => setSecurityDeposit(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl tabular-nums" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Area (Sq. Ft.)</label>
                  <input type="number" min={10} value={areaSqFt} onChange={(e) => setAreaSqFt(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl tabular-nums" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Bedrooms</label>
                  <input type="number" min={0} value={bedrooms} onChange={(e) => setBedrooms(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl tabular-nums" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Bathrooms</label>
                  <input type="number" min={0} value={bathrooms} onChange={(e) => setBathrooms(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl tabular-nums" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Floor Number</label>
                  <input type="text" value={floorNumber} onChange={(e) => setFloorNumber(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Furnishing</label>
                  <select value={furnishing} onChange={(e) => setFurnishing(e.target.value as FurnishingStatus)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white">
                    <option value="unfurnished">Unfurnished</option>
                    <option value="semi_furnished">Semi-Furnished</option>
                    <option value="fully_furnished">Fully Furnished</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Parking</label>
                  <select value={parking} onChange={(e) => setParking(e.target.value as ParkingOption)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white">
                    <option value="none">No Parking</option>
                    <option value="two_wheeler">Two Wheeler</option>
                    <option value="four_wheeler">Four Wheeler</option>
                    <option value="both">Both 2W & 4W</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Available From</label>
                  <input type="date" value={availableFrom} onChange={(e) => setAvailableFrom(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl" />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Preferred Tenant</label>
                  <select value={preferredTenant} onChange={(e) => setPreferredTenant(e.target.value as PreferredTenantType)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl bg-white">
                    <option value="any">Any</option>
                    <option value="family">Family</option>
                    <option value="bachelors">Bachelors</option>
                    <option value="students">Students</option>
                    <option value="business">Business / Commercial</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Current Occupancy Status (Shown on Map)</label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setWizardOccupancy('available')}
                      className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                        wizardOccupancy === 'available'
                          ? 'bg-emerald-600 text-white border-emerald-700 shadow-sm'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Available Now</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setWizardOccupancy('vacating_soon');
                        if (!wizardVacatingDate) setWizardVacatingDate(availableFrom);
                      }}
                      className={`inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl border text-xs font-bold transition-all ${
                        wizardOccupancy === 'vacating_soon'
                          ? 'bg-amber-500 text-slate-950 border-amber-600 shadow-sm'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" />
                      <span>Vacating Soon</span>
                    </button>
                  </div>
                  {wizardOccupancy === 'vacating_soon' && (
                    <div className="mt-2">
                      <label className="block text-[11px] font-semibold text-amber-800 mb-1">Expected Vacating Date</label>
                      <input
                        type="date"
                        value={wizardVacatingDate}
                        onChange={(e) => setWizardVacatingDate(e.target.value)}
                        className="w-full px-3 py-1.5 text-xs border border-amber-300 rounded-lg bg-amber-50/40"
                      />
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">Facilities</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {FACILITY_OPTIONS.map((fac) => {
                    const checked = facilities.includes(fac);
                    return (
                      <label
                        key={fac}
                        className={`flex items-center gap-2 text-xs cursor-pointer p-2.5 rounded-xl border transition-all ${
                          checked
                            ? 'scale-[1.03] ring-2 ring-blue-600 border-blue-600 bg-blue-50 text-blue-950 font-bold shadow-sm z-10'
                            : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleFacility(fac)}
                          className="rounded border-slate-300 text-blue-600"
                        />
                        <span className="flex-1">{fac}</span>
                        {checked && (
                          <span className="px-1.5 py-0.5 rounded bg-blue-600 text-white text-[9px] font-bold">
                            Selected
                          </span>
                        )}
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-between">
                <button type="button" onClick={() => setStep(2)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold">Back</button>
                <button type="button" onClick={() => setStep(4)} className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold">Next: Upload Photos</button>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4">
              <ImageUploader
                propertyId={draftPropId}
                images={uploadedImages}
                onChange={setUploadedImages}
                maxImages={15}
              />
              <div className="flex justify-between pt-2">
                <button type="button" onClick={() => setStep(3)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold">Back</button>
                <button type="button" onClick={() => setStep(5)} className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold">Next: Review & Submit</button>
              </div>
            </div>
          )}

          {step === 5 && (
            <div className="space-y-5">
              <div className="p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-sm">
                <p className="text-xs font-semibold text-blue-600 uppercase">{category.replace('_', ' ')} · {propertyType}</p>
                <h3 className="font-display text-xl font-bold text-slate-900">{title || 'Untitled Listing'}</h3>
                <p className="text-slate-600">{fullAddress}, {locality}, {city}, {district}, {stateName} - {pinCode}</p>
                <p className="text-lg font-extrabold text-blue-600 tabular-nums">
                  ₹{Number(monthlyRent || 0).toLocaleString('en-IN')} / Month · Deposit ₹{Number(securityDeposit || 0).toLocaleString('en-IN')}
                </p>
                <p className="text-xs text-slate-600">
                  {areaSqFt} Sq.Ft. · {bedrooms} Bed · {bathrooms} Bath · {furnishing.replace('_', ' ')} · {uploadedImages.length} Photos
                </p>
                <p className="text-sm text-slate-700 pt-2 border-t border-slate-200">{description}</p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">
                  Select Listing Plan (5 Plans Including Free Basic)
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                  {plans.map((p) => {
                    const selected = selectedPlanId === p.planId;
                    const isFree = Boolean(p.isFree || p.priceInr === 0);
                    return (
                      <button
                        key={p.planId}
                        type="button"
                        onClick={() => setSelectedPlanId(p.planId)}
                        className={`p-3.5 rounded-xl border text-left transition-all ${
                          selected
                            ? 'scale-[1.04] ring-2 ring-blue-600 border-blue-600 bg-blue-50/90 shadow-md z-10'
                            : 'border-slate-200 bg-white hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <span
                            className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                              isFree ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            {isFree ? 'Free Plan' : `${p.durationDays}d`}
                          </span>
                          {selected && (
                            <span className="px-1.5 py-0.5 rounded bg-blue-600 text-white text-[9px] font-bold">
                              Selected
                            </span>
                          )}
                        </div>
                        <p className="font-bold text-sm text-slate-900">{p.name}</p>
                        <p className="text-blue-600 font-extrabold tabular-nums">
                          ₹{p.priceInr} <span className="text-[11px] font-normal text-slate-500">/ {p.durationDays}d</span>
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <button type="button" onClick={() => setStep(4)} className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-semibold">
                  Back
                </button>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    disabled={submittingProp}
                    onClick={() => handleCreateProperty(true)}
                    className="px-4 py-2.5 rounded-xl border border-slate-300 text-slate-800 text-sm font-semibold hover:bg-slate-50"
                  >
                    Save as Draft
                  </button>
                  <button
                    type="button"
                    disabled={submittingProp}
                    onClick={() => handleCreateProperty(false)}
                    className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
                  >
                    {submittingProp ? 'Submitting...' : 'Submit for Admin Approval'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* MY PROPERTIES */}
      {activeTab === 'my_properties' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-slate-900">My Property Listings ({properties.length})</h2>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setAssistedModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-blue-200 bg-blue-50 text-blue-800 text-xs font-semibold hover:bg-blue-100"
              >
                <Handshake className="w-3.5 h-3.5" />
                Request Assisted Listing
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('add_property')}
                className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
              >
                + Add Property
              </button>
            </div>
          </div>

          {properties.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center text-sm text-slate-600">
              You haven't listed any properties yet. Click "+ Add Property" or "Request Assisted Listing" to publish your first space.
            </div>
          ) : (
            <div className="space-y-3">
              {properties.map((p) => {
                const availState = getPropertyAvailability(p);
                const availMeta = getAvailabilityMeta(p, 'en');
                const hasExactPin =
                  typeof p.latitude === 'number' &&
                  typeof p.longitude === 'number' &&
                  (p.latitude !== 0 || p.longitude !== 0);
                const canToggleOccupancy =
                  p.approvalStatus === 'approved' && (p.status === 'active' || p.status === 'rented');
                const isEditingVacating = vacatingPromptPropId === p.propertyId;
                return (
                  <div key={p.propertyId} className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="flex items-start gap-4 min-w-0">
                        <img
                          src={p.coverImageUrl || p.galleryUrls?.[0] || resolveCategoryPhoto(p.category)}
                          alt={p.title}
                          className="w-24 h-18 rounded-lg object-cover bg-slate-100 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5 mb-1">
                            <span className="text-xs text-slate-500 capitalize">
                              {p.category.replace('_', ' ')} · Approval: <strong className="text-slate-900">{p.approvalStatus}</strong>
                            </span>
                            {p.isFeaturedTop && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-400 text-slate-950 text-[10px] font-extrabold">
                                <Sparkles className="w-3 h-3" />
                                Top Featured
                              </span>
                            )}
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-bold ${
                                p.status === 'active' || p.status === 'rented'
                                  ? availMeta.badgeClass
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {p.status === 'active' || p.status === 'rented' ? (
                                <>
                                  {availState === 'available' && <CheckCircle2 className="w-3 h-3" />}
                                  {availState === 'vacating_soon' && <Clock className="w-3 h-3" />}
                                  {availState === 'rented' && <Lock className="w-3 h-3" />}
                                  <span>{availMeta.label}</span>
                                </>
                              ) : (
                                <span>{p.status.replace('_', ' ')}</span>
                              )}
                            </span>
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-semibold ${
                                hasExactPin
                                  ? 'bg-blue-50 text-blue-700 border border-blue-200'
                                  : 'bg-slate-100 text-slate-600'
                              }`}
                            >
                              <MapPin className="w-3 h-3" />
                              {hasExactPin ? 'Exact Map Pin' : 'City Area Pin'}
                            </span>
                          </div>
                          <h3 className="font-display text-base font-bold text-slate-900 truncate">{p.title}</h3>
                          <p className="text-xs text-slate-600">{p.locality}, {p.city}, {p.district}</p>
                          <p className="text-sm font-extrabold text-blue-600 tabular-nums mt-1">
                            ₹{Number(p.monthlyRent).toLocaleString('en-IN')} / Month
                          </p>
                          {p.rejectionReason && p.approvalStatus === 'rejected' && (
                            <p className="text-xs text-rose-600 mt-1">Rejection reason: {p.rejectionReason}</p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {canToggleOccupancy && (
                          <div className="flex flex-wrap items-center gap-1.5 mr-1">
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await ownerToggleOccupancyStatus(p.propertyId, 'available', '');
                                  setVacatingPromptPropId(null);
                                  setToast({ type: 'ok', text: `"${p.title}" is now marked Available (Green on Map).` });
                                } catch (err) {
                                  setToast({ type: 'err', text: formatFirebaseError(err, 'Failed to update availability.') });
                                }
                              }}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-bold transition-all whitespace-nowrap ${
                                availState === 'available'
                                  ? 'ring-2 ring-emerald-600 border-emerald-600 bg-emerald-50 text-emerald-900 shadow-sm'
                                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                              }`}
                            >
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              Available
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setVacatingPromptPropId(isEditingVacating ? null : p.propertyId);
                                setVacatingDraftDate(
                                  p.vacatingDate || new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10)
                                );
                              }}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-bold transition-all whitespace-nowrap ${
                                availState === 'vacating_soon'
                                  ? 'ring-2 ring-amber-500 border-amber-500 bg-amber-50 text-amber-950 shadow-sm'
                                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                              }`}
                            >
                              <Clock className="w-3.5 h-3.5 text-amber-600" />
                              Vacating Soon
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                try {
                                  await ownerToggleOccupancyStatus(p.propertyId, 'rented', '');
                                  setVacatingPromptPropId(null);
                                  setToast({ type: 'ok', text: `"${p.title}" marked as Booked / Rented (Red on Map).` });
                                } catch (err) {
                                  setToast({ type: 'err', text: formatFirebaseError(err, 'Failed to update availability.') });
                                }
                              }}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-xs font-bold transition-all whitespace-nowrap ${
                                availState === 'rented'
                                  ? 'ring-2 ring-rose-600 border-rose-600 bg-rose-600 text-white shadow-sm'
                                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                              }`}
                            >
                              <Lock className="w-3.5 h-3.5" />
                              Booked
                            </button>
                          </div>
                        )}

                        {(p.status === 'active' || p.status === 'rented') && (
                          <button
                            type="button"
                            onClick={() => onViewProperty(p.propertyId)}
                            className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            View Public
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setEditingProperty(p);
                            setEditTitle(p.title);
                            setEditRent(String(p.monthlyRent));
                            setEditOccupancy(getPropertyAvailability(p));
                            setEditVacatingDate(p.vacatingDate || '');
                            setEditLat(p.latitude);
                            setEditLng(p.longitude);
                          }}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          Edit / Pin
                        </button>
                        {p.status === 'draft' && (
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await ownerUpdatePropertyStatus(p.propertyId, 'pending_approval');
                                setToast({ type: 'ok', text: `"${p.title}" submitted for Admin Approval.` });
                              } catch (err) {
                                setToast({ type: 'err', text: formatFirebaseError(err, 'Failed to submit listing.') });
                              }
                            }}
                            className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold"
                          >
                            Submit
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setSubscribePropId(p.propertyId);
                            setActiveTab('subscriptions');
                          }}
                          className="px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 text-xs font-bold"
                        >
                          Plan & Boost
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await deletePropertyListing(p.propertyId);
                              setToast({ type: 'ok', text: `"${p.title}" deleted.` });
                            } catch (err) {
                              setToast({ type: 'err', text: formatFirebaseError(err, 'Failed to delete listing.') });
                            }
                          }}
                          className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                          title="Delete listing"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {isEditingVacating && (
                      <div className="pt-3 border-t border-amber-200 bg-amber-50/70 -mx-4 -mb-4 px-4 py-3 rounded-b-xl flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-2 text-xs text-amber-950">
                          <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                          <span className="font-semibold">Set expected vacating date (shown as Amber pin on live map):</span>
                          <input
                            type="date"
                            value={vacatingDraftDate}
                            onChange={(e) => setVacatingDraftDate(e.target.value)}
                            className="px-2.5 py-1.5 rounded-lg border border-amber-300 bg-white text-xs font-medium text-slate-900"
                          />
                        </div>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setVacatingPromptPropId(null)}
                            className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={async () => {
                              try {
                                await ownerToggleOccupancyStatus(
                                  p.propertyId,
                                  'vacating_soon',
                                  vacatingDraftDate
                                );
                                setVacatingPromptPropId(null);
                                setToast({
                                  type: 'ok',
                                  text: `"${p.title}" marked as Vacating Soon (${vacatingDraftDate || 'soon'}) on Map.`,
                                });
                              } catch (err) {
                                setToast({ type: 'err', text: formatFirebaseError(err, 'Failed to update vacating date.') });
                              }
                            }}
                            className="px-3.5 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 text-xs font-bold"
                          >
                            Save Vacating Date
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {assistedRequests.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2.5">
              <h3 className="font-display text-sm font-bold text-slate-900">
                My Assisted Listing Requests ({assistedRequests.length})
              </h3>
              {assistedRequests.map((req) => (
                <div key={req.requestId} className="p-3 rounded-xl bg-slate-50 border border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <p className="font-bold text-slate-900">
                      {req.category.replace('_', ' ')} in {req.locality}, {req.city} ({req.district})
                    </p>
                    <p className="text-slate-600">
                      Quoted Fee: ₹{req.quotedFeeInr} {req.chargedFeeInr !== undefined ? `· Charged: ₹${req.chargedFeeInr} (${req.feePaid ? 'Paid' : 'Pending'})` : ''}
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded bg-blue-50 text-blue-700 font-bold uppercase">
                    {req.status.replace('_', ' ')}
                  </span>
                </div>
              ))}
            </div>
          )}

          {editingProperty && (
            <div className="fixed inset-0 z-50 bg-slate-950/60 flex items-center justify-center p-4 overflow-y-auto">
              <div className="bg-white rounded-2xl border border-slate-200 max-w-2xl w-full p-6 space-y-4 my-6">
                <h3 className="font-display text-base font-bold text-slate-900">Edit Listing, Availability & Map Pin</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Title</label>
                    <input
                      type="text"
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Monthly Rent (₹)</label>
                    <input
                      type="number"
                      value={editRent}
                      onChange={(e) => setEditRent(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg tabular-nums"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Availability Indicator</label>
                    <select
                      value={editOccupancy}
                      onChange={(e) => setEditOccupancy(e.target.value as OccupancyStatus)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                    >
                      <option value="available">Available Now (Green)</option>
                      <option value="vacating_soon">Vacating Soon (Amber)</option>
                      <option value="rented">Booked / Rented (Red)</option>
                    </select>
                  </div>
                  {editOccupancy === 'vacating_soon' && (
                    <div>
                      <label className="block text-xs font-semibold text-amber-800 mb-1">Expected Vacating Date</label>
                      <input
                        type="date"
                        value={editVacatingDate}
                        onChange={(e) => setEditVacatingDate(e.target.value)}
                        className="w-full px-3 py-2 text-sm border border-amber-300 rounded-lg"
                      />
                    </div>
                  )}
                </div>

                <LocationPinPicker
                  district={editingProperty.district}
                  latitude={editLat}
                  longitude={editLng}
                  onChange={({ latitude, longitude }) => {
                    setEditLat(latitude);
                    setEditLng(longitude);
                  }}
                />

                <div className="flex justify-end gap-2 pt-2">
                  <button type="button" onClick={() => setEditingProperty(null)} className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold">
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (editTitle.trim().length < 3) {
                        setToast({ type: 'err', text: 'Property title must be at least 3 characters.' });
                        return;
                      }
                      const parsedEditRent = Number(editRent);
                      if (!Number.isFinite(parsedEditRent) || parsedEditRent < 0) {
                        setToast({ type: 'err', text: 'Monthly rent must be a valid non-negative number.' });
                        return;
                      }
                      try {
                        await ownerUpdatePropertyDetails(editingProperty.propertyId, {
                          title: editTitle.trim(),
                          monthlyRent: parsedEditRent,
                          occupancyStatus: editOccupancy,
                          vacatingDate: editOccupancy === 'vacating_soon' ? editVacatingDate : '',
                          latitude: editLat,
                          longitude: editLng,
                        });
                        if (
                          editingProperty.approvalStatus === 'approved' &&
                          (editingProperty.status === 'active' || editingProperty.status === 'rented')
                        ) {
                          await ownerToggleOccupancyStatus(
                            editingProperty.propertyId,
                            editOccupancy,
                            editOccupancy === 'vacating_soon' ? editVacatingDate : ''
                          );
                        }
                        setEditingProperty(null);
                        setToast({ type: 'ok', text: 'Property details, availability & map pin updated.' });
                      } catch (err) {
                        setToast({ type: 'err', text: formatFirebaseError(err, 'Failed to update property details.') });
                      }
                    }}
                    className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold"
                  >
                    Save Changes
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* PROPERTY IMAGES TAB */}
      {activeTab === 'images' && (
        <div className="space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900">Property Photo Gallery</h2>
          {properties.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              No properties found. Upload images when creating a property.
            </div>
          ) : (
            properties.map((p) => (
              <div key={p.propertyId} className="bg-white rounded-xl border border-slate-200 p-5">
                <p className="font-bold text-sm text-slate-900 mb-3">{p.title} ({p.galleryUrls?.length || 0} photos)</p>
                {p.galleryUrls?.length ? (
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {p.galleryUrls.map((url) => (
                      <img key={url} src={url} alt={p.title} className="aspect-[4/3] rounded-lg object-cover border border-slate-200" />
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500">No photos uploaded for this property yet.</p>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* BOOKING REQUESTS */}
      {activeTab === 'bookings' && (
        <div className="space-y-3">
          <h2 className="font-display text-lg font-bold text-slate-900">Booking Requests ({bookings.length})</h2>
          {bookings.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              No booking requests received yet.
            </div>
          ) : (
            bookings.map((b) => (
              <div key={b.bookingId} className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-slate-500">
                    Status: <strong className="uppercase text-slate-900">{b.status}</strong> · Move-in: {b.moveInDate} · {b.durationMonths} months
                  </p>
                  <p className="font-bold text-slate-900 mt-0.5">{b.propertyTitle}</p>
                  <p className="text-xs text-slate-600 mt-0.5">Tenant: {b.tenantName} · Rent ₹{b.monthlyRent.toLocaleString('en-IN')}/mo</p>
                  {b.message && <p className="text-xs text-slate-600 mt-1 italic">"{b.message}"</p>}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {b.status === 'pending' && (
                    <>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await updateBookingStatus(b, 'confirmed', 'owner');
                            setToast({ type: 'ok', text: 'Booking confirmed.' });
                          } catch (err) {
                            setToast({ type: 'err', text: formatFirebaseError(err, 'Failed to confirm booking.') });
                          }
                        }}
                        className="px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await updateBookingStatus(b, 'rejected', 'owner');
                            setToast({ type: 'ok', text: 'Booking rejected.' });
                          } catch (err) {
                            setToast({ type: 'err', text: formatFirebaseError(err, 'Failed to reject booking.') });
                          }
                        }}
                        className="px-3.5 py-2 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
                      >
                        Reject
                      </button>
                    </>
                  )}
                  {b.status === 'confirmed' && (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await updateBookingStatus(b, 'completed', 'owner');
                          setToast({ type: 'ok', text: 'Booking marked completed.' });
                        } catch (err) {
                          setToast({ type: 'err', text: formatFirebaseError(err, 'Failed to update booking.') });
                        }
                      }}
                      className="px-3.5 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold"
                    >
                      Mark Completed
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* TENANT ENQUIRIES */}
      {activeTab === 'enquiries' && (
        <div className="space-y-3">
          <h2 className="font-display text-lg font-bold text-slate-900">Tenant Enquiries ({enquiries.length})</h2>
          {enquiries.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              No enquiries received yet.
            </div>
          ) : (
            enquiries.map((enq) => (
              <div key={enq.enquiryId} className="bg-white rounded-xl border border-slate-200 p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs text-slate-500">From {enq.tenantName} · Status: <strong className="uppercase">{enq.status}</strong></p>
                    <p className="font-bold text-slate-900">{enq.propertyTitle} — {enq.subject}</p>
                    <p className="text-sm text-slate-700 mt-1">{enq.message}</p>
                  </div>
                </div>
                {enq.ownerReply ? (
                  <div className="p-3 rounded-lg bg-blue-50 text-xs text-blue-900">
                    <strong>Your Reply:</strong> {enq.ownerReply}
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={replyDrafts[enq.enquiryId] || ''}
                      onChange={(e) => setReplyDrafts({ ...replyDrafts, [enq.enquiryId]: e.target.value })}
                      placeholder="Write a reply to tenant..."
                      className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        const text = (replyDrafts[enq.enquiryId] || '').trim();
                        if (!text) return;
                        try {
                          await replyToEnquiry(enq, text);
                          setToast({ type: 'ok', text: 'Reply sent to tenant.' });
                        } catch (err) {
                          setToast({ type: 'err', text: formatFirebaseError(err, 'Failed to send reply.') });
                        }
                      }}
                      className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold"
                    >
                      Send Reply
                    </button>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* MESSAGES */}
      {activeTab === 'messages' && firebaseUser && (
        <MessagesPanel
          conversations={conversations}
          currentUid={firebaseUser.uid}
          currentRole="owner"
          initialConversationId={initialConversationId}
        />
      )}

      {/* PAYMENT HISTORY */}
      {activeTab === 'payments' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="font-display text-base font-bold text-slate-900">Subscription Payment History</h2>
          </div>
          {payments.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">No subscription payment records yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Receipt</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Plan</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payments.map((pay) => (
                    <tr key={pay.paymentId}>
                      <td className="px-4 py-3 font-mono-num text-xs">{pay.receiptNumber}</td>
                      <td className="px-4 py-3 text-xs text-slate-600">{formatTimestamp(pay.createdAt)}</td>
                      <td className="px-4 py-3 text-xs font-medium">{pay.planId}</td>
                      <td className="px-4 py-3 text-right font-bold tabular-nums">₹{pay.amountInr}</td>
                      <td className="px-4 py-3 text-xs uppercase font-semibold">{pay.status}</td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedReceipt(pay)}
                          className="text-xs font-semibold text-blue-600 hover:underline"
                        >
                          Receipt
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* SUBSCRIPTION PLANS */}
      {activeTab === 'subscriptions' && (
        <div className="space-y-6">
          {gatewayStatus && !gatewayStatus.configured && (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold">Razorpay Test Mode Credentials Required</p>
                <p className="mt-0.5">
                  Configure <code className="font-mono">RAZORPAY_KEY_ID</code> and <code className="font-mono">RAZORPAY_KEY_SECRET</code> in server environment variables to process live/test UPI, Card, Net Banking, and Wallet checkouts. Unconfigured gateways never simulate fake payments.
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch">
            <div className="lg:col-span-6 bg-white rounded-xl border border-slate-200 p-5">
              <label className="block text-xs font-semibold text-slate-700 mb-2">
                Select Property to Subscribe / Renew
              </label>
              <select
                value={subscribePropId}
                onChange={(e) => setSubscribePropId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-white"
              >
                {properties.length === 0 ? (
                  <option value="">Create a property first</option>
                ) : (
                  properties.map((p) => (
                    <option key={p.propertyId} value={p.propertyId}>
                      {p.title} ({p.city}) {p.isFeaturedTop ? '★ Top Featured' : ''}
                    </option>
                  ))
                )}
              </select>
            </div>

            {/* Top-of-Website Featured Boost Optional Add-On */}
            <button
              type="button"
              onClick={() => setIncludeTopBoost((prev) => !prev)}
              className={`lg:col-span-6 rounded-xl border p-5 text-left transition-all flex items-center justify-between gap-4 ${
                includeTopBoost
                  ? 'scale-[1.02] ring-2 ring-amber-500 border-amber-500 bg-amber-50/90 shadow-md z-10'
                  : 'border-slate-200 bg-white hover:bg-slate-50'
              }`}
            >
              <div className="flex items-start gap-3">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${includeTopBoost ? 'bg-amber-400 text-slate-950' : 'bg-amber-50 text-amber-600'}`}>
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-display text-sm font-bold text-slate-900">
                      Show Property at Top of Website
                    </p>
                    {includeTopBoost && (
                      <span className="px-2 py-0.5 rounded bg-amber-500 text-slate-950 text-[10px] font-extrabold">
                        Selected (+₹{topBoostExtraInr})
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Pin your listing above normal properties in Featured Rentals & Browse Search. Adds +₹{topBoostExtraInr} to your chosen plan total.
                  </p>
                </div>
              </div>
              <span className="text-base font-extrabold text-blue-600 tabular-nums shrink-0">
                +₹{topBoostExtraInr}
              </span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {plans.map((plan) => {
              const isSelected = selectedPlanId === plan.planId;
              const isFree = Boolean(plan.isFree || plan.priceInr === 0);
              const totalCharge = plan.priceInr + (includeTopBoost ? topBoostExtraInr : 0);
              return (
                <div
                  key={plan.planId}
                  onClick={() => setSelectedPlanId(plan.planId)}
                  className={`cursor-pointer bg-white rounded-2xl border p-5 flex flex-col justify-between transition-all ${
                    isSelected
                      ? 'scale-[1.03] ring-2 ring-blue-600 border-blue-600 bg-blue-50/40 shadow-lg z-10'
                      : 'border-slate-200 hover:border-blue-300'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          isFree ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {isFree ? 'Free Plan' : `${plan.durationDays} Days`}
                      </span>
                      {isSelected && (
                        <span className="px-2 py-0.5 rounded bg-blue-600 text-white text-[10px] font-bold">
                          Selected
                        </span>
                      )}
                    </div>
                    <h3 className="font-display text-base font-bold text-slate-900">{plan.name}</h3>
                    <p className="mt-2 text-2xl font-extrabold text-blue-600 tabular-nums">
                      ₹{totalCharge}
                      <span className="text-xs font-medium text-slate-500 ml-1">/ {plan.durationDays}d</span>
                    </p>
                    {includeTopBoost && (
                      <p className="text-[11px] font-semibold text-amber-700 mt-0.5 tabular-nums">
                        Plan ₹{plan.priceInr} + Top Boost ₹{topBoostExtraInr}
                      </p>
                    )}
                    <p className="mt-2.5 text-xs text-slate-600">{plan.description}</p>
                    <p className="mt-3 text-[11px] text-slate-700 flex items-center gap-1.5">
                      <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      Up to {plan.maxImages} photos
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={!subscribePropId || payingPlanId === plan.planId}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedPlanId(plan.planId);
                      handlePayPlan(plan);
                    }}
                    className="mt-5 w-full py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-50"
                  >
                    {payingPlanId === plan.planId
                      ? 'Opening Razorpay...'
                      : totalCharge === 0
                      ? 'Activate Free Plan (₹0)'
                      : `Pay ₹${totalCharge} via Razorpay`}
                  </button>
                </div>
              );
            })}
          </div>

          {subscriptions.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-5">
              <h3 className="font-display text-sm font-bold text-slate-900 mb-3">Active & Past Subscriptions</h3>
              <div className="space-y-2 text-xs">
                {subscriptions.map((sub) => (
                  <div key={sub.subscriptionId} className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg bg-slate-50 border border-slate-100">
                    <span className="font-semibold text-slate-900">
                      {sub.planName} (₹{sub.amountInr}) {sub.topBoostIncluded ? '· +Top Featured Boost' : ''} · Property {sub.propertyId}
                    </span>
                    <span className="uppercase font-bold text-blue-700">{sub.status}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* PROFILE SETTINGS */}
      {activeTab === 'profile' && (
        <form onSubmit={handleSaveProfile} className="bg-white rounded-2xl border border-slate-200 p-6 max-w-xl space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900">Owner Profile & Privacy</h2>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Display Name</label>
            <input type="text" required value={profName} onChange={(e) => setProfName(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Number</label>
              <input type="tel" value={profPhone} onChange={(e) => setProfPhone(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">WhatsApp Number</label>
              <input type="tel" value={profWhatsapp} onChange={(e) => setProfWhatsapp(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">District (MP)</label>
              <select value={profDistrict} onChange={(e) => setProfDistrict(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white">
                {MP_DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
              <input type="text" value={profCity} onChange={(e) => setProfCity(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg" />
            </div>
          </div>
          <label className="flex items-start gap-2 text-xs text-slate-700 cursor-pointer">
            <input type="checkbox" checked={profPublicPhone} onChange={(e) => setProfPublicPhone(e.target.checked)} className="mt-0.5 rounded border-slate-300 text-blue-600" />
            <span>Allow WhatsApp contact link for verified tenant enquiries</span>
          </label>
          <button type="submit" disabled={savingProfile} className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold">
            {savingProfile ? 'Saving...' : 'Save Settings'}
          </button>
        </form>
      )}

      <ReceiptModal payment={selectedReceipt} onClose={() => setSelectedReceipt(null)} />
      <AssistedRequestModal
        open={assistedModalOpen}
        onClose={() => setAssistedModalOpen(false)}
        onOpenAuth={() => {}}
      />
    </DashboardLayout>
  );
}
