import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  Building2,
  CalendarCheck,
  CheckCircle2,
  CreditCard,
  Download,
  FileText,
  Globe,
  Handshake,
  Inbox,
  LayoutDashboard,
  Lightbulb,
  MapPin,
  Plus,
  Receipt,
  ShieldAlert,
  Sparkles,
  Star,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import {
  AdminLog,
  AssistedListingRequest,
  AssistedRequestStatus,
  Booking,
  Complaint,
  ComplaintStatus,
  Enquiry,
  LocationItem,
  PaymentRecord,
  Property,
  PropertyCategory,
  PropertyCategorySlug,
  SubscriptionPlan,
  SubscriptionRecord,
  Suggestion,
  SuggestionStatus,
  UserProfile,
} from '@/src/types';
import { useAuth } from '@/src/contexts/AuthContext';
import { useSettings } from '@/src/contexts/SettingsContext';
import { MP_DISTRICTS } from '@/src/data/mpLocations';
import { SeoHead } from '@/src/components/SEO/SeoHead';
import {
  adminCreateAssistedProperty,
  adminReviewProperty,
  adminSaveCategory,
  adminSaveLocation,
  adminSaveSubscriptionPlan,
  adminToggleUserBlock,
  adminUpdateAssistedCharges,
  adminUpdateAssistedRequest,
  adminUpdateComplaint,
  adminUpdateSuggestion,
  createNotification,
  deletePropertyListing,
  deleteSuggestion,
  formatTimestamp,
  makeId,
  saveWebsiteSettings,
  subscribeAdminLogs,
  subscribeAllAssistedRequestsAdmin,
  subscribeAllBookingsAdmin,
  subscribeAllComplaintsAdmin,
  subscribeAllEnquiriesAdmin,
  subscribeAllPaymentsAdmin,
  subscribeAllProfiles,
  subscribeAllPropertiesAdmin,
  subscribeAllSubscriptionsAdmin,
  subscribeAllSuggestionsAdmin,
  timestampToMs,
} from '@/src/services/firebase/firestoreService';
import { DashboardLayout, SidebarNavItem } from '@/src/components/DashboardLayout/DashboardLayout';

interface AdminDashboardProps {
  onBackHome: () => void;
  onViewProperty: (propertyId: string) => void;
}

export function AdminDashboard({ onBackHome, onViewProperty }: AdminDashboardProps) {
  const { firebaseUser, isAdmin } = useAuth();
  const { categories, plans, locations, settings } = useSettings();

  const [activeTab, setActiveTab] = useState('overview');
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [properties, setProperties] = useState<Property[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [subscriptions, setSubscriptions] = useState<SubscriptionRecord[]>([]);
  const [assistedRequests, setAssistedRequests] = useState<AssistedListingRequest[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [suggestionFilter, setSuggestionFilter] = useState<'all' | SuggestionStatus>('all');
  const [suggestionDrafts, setSuggestionDrafts] = useState<
    Record<string, { status: SuggestionStatus; adminReply: string }>
  >({});
  const [logs, setLogs] = useState<AdminLog[]>([]);

  const [userSearch, setUserSearch] = useState('');
  const [userRoleFilter, setUserRoleFilter] = useState<'all' | 'owner' | 'tenant' | 'admin'>('all');
  const [propFilter, setPropFilter] = useState<'all' | 'top' | 'free' | 'assisted' | 'rented'>('all');
  const [rejectReasons, setRejectReasons] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<string | null>(null);

  // Settings form
  const [brandName, setBrandName] = useState(settings.brandName);
  const [taglineEn, setTaglineEn] = useState(settings.taglineEn);
  const [taglineHi, setTaglineHi] = useState(settings.taglineHi);
  const [supportEmail, setSupportEmail] = useState(settings.supportEmail);
  const [supportPhone, setSupportPhone] = useState(settings.supportPhone);
  const [whatsappSupport, setWhatsappSupport] = useState(settings.whatsappSupport || '');
  const [cityFocus, setCityFocus] = useState(settings.cityFocus);
  const [requireApproval, setRequireApproval] = useState(settings.requireAdminApproval);
  const [maintenanceMode, setMaintenanceMode] = useState(settings.maintenanceMode);
  const [topListingExtraChargeInr, setTopListingExtraChargeInr] = useState(settings.topListingExtraChargeInr ?? 99);
  const [contactUnlockFeeInr, setContactUnlockFeeInr] = useState(settings.contactUnlockFeeInr ?? 49);
  const [assistedListingBaseFeeInr, setAssistedListingBaseFeeInr] = useState(settings.assistedListingBaseFeeInr ?? 299);
  const [ownerGuideVideoUrl, setOwnerGuideVideoUrl] = useState(settings.ownerGuideVideoUrl || '');
  const [tenantGuideVideoUrl, setTenantGuideVideoUrl] = useState(settings.tenantGuideVideoUrl || '');

  // Notification broadcast form
  const [notifUserId, setNotifUserId] = useState('');
  const [notifTitle, setNotifTitle] = useState('');
  const [notifBody, setNotifBody] = useState('');

  // Editable Plan state
  const [editingPlan, setEditingPlan] = useState<SubscriptionPlan | null>(null);

  // New Location / Category form
  const [newDistrict, setNewDistrict] = useState('');
  const [newCity, setNewCity] = useState('');
  const [newCatEn, setNewCatEn] = useState('');
  const [newCatHi, setNewCatHi] = useState('');

  // Assisted Listing On-Behalf form
  const [listedByName, setListedByName] = useState('RentMySpace Listing Desk');
  const [assistedOwnerName, setAssistedOwnerName] = useState('');
  const [ownerPhone, setOwnerPhone] = useState('');
  const [aTitle, setATitle] = useState('');
  const [aCategory, setACategory] = useState<PropertyCategorySlug>('rooms');
  const [aDistrict, setADistrict] = useState('Gwalior');
  const [aCity, setACity] = useState('Gwalior');
  const [aLocality, setALocality] = useState('');
  const [aAddress, setAAddress] = useState('');
  const [aPinCode, setAPinCode] = useState('474001');
  const [aRent, setARent] = useState('5000');
  const [aDeposit, setADeposit] = useState('5000');
  const [aArea, setAArea] = useState('250');
  const [aBeds, setABeds] = useState('1');
  const [aBaths, setABaths] = useState('1');
  const [aDescription, setADescription] = useState('');
  const [aServiceCharge, setAServiceCharge] = useState(String(settings.assistedListingBaseFeeInr ?? 299));
  const [aPaid, setAPaid] = useState(false);
  const [aNotes, setANotes] = useState('');
  const [aFeaturedTop, setAFeaturedTop] = useState(false);
  const [aLinkedRequestId, setALinkedRequestId] = useState('');
  const [aSubmitting, setASubmitting] = useState(false);

  const [reqDrafts, setReqDrafts] = useState<
    Record<string, { status: AssistedRequestStatus; chargedFeeInr: number; feePaid: boolean }>
  >({});
  const [propFeeDrafts, setPropFeeDrafts] = useState<
    Record<string, { listingServiceChargeInr: number; serviceChargePaid: boolean; serviceChargeNotes: string; isFeaturedTop: boolean }>
  >({});

  useEffect(() => {
    setBrandName(settings.brandName);
    setTaglineEn(settings.taglineEn);
    setTaglineHi(settings.taglineHi);
    setSupportEmail(settings.supportEmail);
    setSupportPhone(settings.supportPhone);
    setWhatsappSupport(settings.whatsappSupport || '');
    setCityFocus(settings.cityFocus);
    setRequireApproval(settings.requireAdminApproval);
    setMaintenanceMode(settings.maintenanceMode);
    setTopListingExtraChargeInr(settings.topListingExtraChargeInr ?? 99);
    setContactUnlockFeeInr(settings.contactUnlockFeeInr ?? 49);
    setAssistedListingBaseFeeInr(settings.assistedListingBaseFeeInr ?? 299);
    setOwnerGuideVideoUrl(settings.ownerGuideVideoUrl || '');
    setTenantGuideVideoUrl(settings.tenantGuideVideoUrl || '');
  }, [settings]);

  useEffect(() => {
    if (!isAdmin) return;
    const u1 = subscribeAllProfiles(setUsers);
    const u2 = subscribeAllPropertiesAdmin(setProperties);
    const u3 = subscribeAllBookingsAdmin(setBookings);
    const u4 = subscribeAllEnquiriesAdmin(setEnquiries);
    const u5 = subscribeAllPaymentsAdmin(setPayments);
    const u6 = subscribeAllComplaintsAdmin(setComplaints);
    const u7 = subscribeAdminLogs(setLogs);
    const u8 = subscribeAllSubscriptionsAdmin(setSubscriptions);
    const u9 = subscribeAllAssistedRequestsAdmin(setAssistedRequests);
    const u10 = subscribeAllSuggestionsAdmin(setSuggestions);
    return () => {
      u1();
      u2();
      u3();
      u4();
      u5();
      u6();
      u7();
      u8();
      u9();
      u10();
    };
  }, [isAdmin]);

  const stats = useMemo(() => {
    const ownersCount = users.filter((u) => u.role === 'owner').length;
    const tenantsCount = users.filter((u) => u.role === 'tenant').length;
    const activeProps = properties.filter((p) => p.status === 'active').length;
    const pendingProps = properties.filter((p) => p.approvalStatus === 'pending').length;
    const verifiedPayments = payments.filter((p) => p.status === 'verified');
    const totalRevenue = verifiedPayments.reduce((acc, p) => acc + Number(p.amountInr || 0), 0);
    return {
      totalUsers: users.length,
      ownersCount,
      tenantsCount,
      totalProperties: properties.length,
      activeProps,
      pendingProps,
      totalBookings: bookings.length,
      subscriptionSales: verifiedPayments.length,
      totalRevenue,
    };
  }, [users, properties, bookings, payments]);

  // Platform Activity Chart data (Last 6 Months)
  const activitySeries = useMemo(() => {
    const months: Array<{ label: string; key: string; listings: number; bookings: number }> = [];
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months.push({
        label: d.toLocaleString('en-US', { month: 'short' }),
        key: `${d.getFullYear()}-${d.getMonth()}`,
        listings: 0,
        bookings: 0,
      });
    }
    properties.forEach((p) => {
      const ms = timestampToMs(p.createdAt);
      if (!ms) return;
      const d = new Date(ms);
      const slot = months.find((m) => m.key === `${d.getFullYear()}-${d.getMonth()}`);
      if (slot) slot.listings += 1;
    });
    bookings.forEach((b) => {
      const ms = timestampToMs(b.createdAt);
      if (!ms) return;
      const d = new Date(ms);
      const slot = months.find((m) => m.key === `${d.getFullYear()}-${d.getMonth()}`);
      if (slot) slot.bookings += 1;
    });
    return months;
  }, [properties, bookings]);

  if (!isAdmin || !firebaseUser) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="bg-white rounded-2xl border border-slate-200 p-8 max-w-md text-center space-y-3">
          <ShieldAlert className="w-10 h-10 text-rose-600 mx-auto" />
          <h1 className="font-display text-xl font-bold text-slate-900">Administrator Access Required</h1>
          <p className="text-sm text-slate-600">
            This dashboard is strictly protected by role-based Firestore security rules. Only authorized platform administrators may enter.
          </p>
          <button type="button" onClick={onBackHome} className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold">
            Return to Marketplace
          </button>
        </div>
      </div>
    );
  }

  const adminEmail = firebaseUser.email || 'admin';
  const pendingProperties = properties.filter((p) => p.approvalStatus === 'pending');
  const rejectedProperties = properties.filter((p) => p.approvalStatus === 'rejected');

  const navItems: SidebarNavItem[] = [
    { id: 'overview', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'users', label: 'Manage Users', icon: <Users className="w-4 h-4" />, badge: users.length },
    { id: 'approvals', label: 'Pending Approvals', icon: <CheckCircle2 className="w-4 h-4" />, badge: pendingProperties.length },
    { id: 'properties', label: 'All Properties', icon: <Building2 className="w-4 h-4" /> },
    {
      id: 'assisted',
      label: 'Assisted & Service Fees',
      icon: <Handshake className="w-4 h-4" />,
      badge: assistedRequests.filter((r) => r.status === 'pending').length,
    },
    { id: 'bookings', label: 'Bookings', icon: <CalendarCheck className="w-4 h-4" /> },
    { id: 'enquiries', label: 'Enquiries', icon: <Inbox className="w-4 h-4" /> },
    { id: 'payments', label: 'Payments & Reports', icon: <Receipt className="w-4 h-4" /> },
    { id: 'plans', label: 'Subscription Plans', icon: <CreditCard className="w-4 h-4" /> },
    { id: 'catalog', label: 'Categories & MP', icon: <MapPin className="w-4 h-4" /> },
    { id: 'complaints', label: 'Complaints', icon: <AlertTriangle className="w-4 h-4" />, badge: complaints.filter((c) => c.status === 'open').length },
    { id: 'suggestions', label: 'Suggestions & Advice', icon: <Lightbulb className="w-4 h-4" />, badge: suggestions.filter((s) => s.status === 'new').length },
    { id: 'notifications', label: 'Notifications', icon: <Bell className="w-4 h-4" /> },
    { id: 'settings', label: 'Website Settings', icon: <Globe className="w-4 h-4" /> },
    { id: 'logs', label: 'Audit Logs', icon: <FileText className="w-4 h-4" /> },
  ];

  const freeProperties = properties.filter((p) => p.subscriptionPlanId === 'plan-free');
  const freeSubscriptions = subscriptions.filter((s) => s.planId === 'plan-free' || Number(s.amountInr) === 0);
  const assistedProperties = properties.filter((p) => p.listedOnBehalfOfOwner);
  const assistedCollectedTotal =
    assistedProperties.reduce(
      (sum, p) => sum + (p.serviceChargePaid ? Number(p.listingServiceChargeInr || 0) : 0),
      0
    ) +
    assistedRequests
      .filter((r) => !r.listedPropertyId && r.feePaid)
      .reduce((sum, r) => sum + Number(r.chargedFeeInr || 0), 0);

  const filteredAdminProperties = properties.filter((p) => {
    if (propFilter === 'top') return Boolean(p.isFeaturedTop);
    if (propFilter === 'free') return p.subscriptionPlanId === 'plan-free';
    if (propFilter === 'assisted') return Boolean(p.listedOnBehalfOfOwner);
    if (propFilter === 'rented') return p.status === 'rented' || p.occupancyStatus === 'rented';
    return true;
  });

  const exportRevenueCsv = () => {
    const header = 'Receipt,OrderId,PaymentId,OwnerId,PropertyId,PlanId,AmountINR,Status\n';
    const rows = payments
      .map((p) =>
        [
          p.receiptNumber,
          p.razorpayOrderId,
          p.razorpayPaymentId || '',
          p.ownerId,
          p.propertyId,
          p.planId,
          p.amountInr,
          p.status,
        ].join(',')
      )
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rentmyspace_revenue_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredUsers = users.filter((u) => {
    if (userRoleFilter !== 'all' && u.role !== userRoleFilter) return false;
    if (userSearch.trim()) {
      const hay = `${u.displayName} ${u.uid} ${u.district || ''} ${u.city || ''}`.toLowerCase();
      if (!hay.includes(userSearch.trim().toLowerCase())) return false;
    }
    return true;
  });

  return (
    <DashboardLayout
      title="Admin Dashboard"
      subtitle={adminEmail}
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={setActiveTab}
      onBackHome={onBackHome}
    >
      <SeoHead
        title={`Admin Dashboard | ${settings.brandName || 'RentMySpace'}`}
        description="Platform administration portal for moderating Madhya Pradesh rental listings, users, subscriptions, and revenue."
        path="/admin-dashboard"
        noIndex
      />
      {toast && (
        <div className="mb-5 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-800 flex items-center justify-between">
          <span>{toast}</span>
          <button type="button" onClick={() => setToast(null)} className="text-xs underline">Dismiss</button>
        </div>
      )}

      {/* OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500">Total Users</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{stats.totalUsers}</p>
              <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">{stats.ownersCount} Owners · {stats.tenantsCount} Tenants</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500">Total Properties</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{stats.totalProperties}</p>
              <p className="text-[11px] text-emerald-600 mt-0.5 tabular-nums">{stats.activeProps} Active</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500">Pending Approvals</p>
              <p className="text-2xl font-extrabold text-amber-600 mt-1 tabular-nums">{stats.pendingProps}</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500">Total Bookings</p>
              <p className="text-2xl font-extrabold text-blue-600 mt-1 tabular-nums">{stats.totalBookings}</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500">Verified Revenue</p>
              <p className="text-2xl font-extrabold text-emerald-600 mt-1 tabular-nums">
                ₹{stats.totalRevenue.toLocaleString('en-IN')}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5 tabular-nums">{stats.subscriptionSales} Subscriptions</p>
            </div>
          </div>

          {/* Platform Activity Chart */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900">Platform Activity (6 Months)</h2>
                <p className="text-xs text-slate-500">Real-time listings & bookings volume across Madhya Pradesh</p>
              </div>
              <div className="flex items-center gap-4 text-xs font-medium">
                <span className="text-blue-600">● Listings</span>
                <span className="text-amber-500">● Bookings</span>
              </div>
            </div>
            <div className="grid grid-cols-6 gap-3 pt-4">
              {activitySeries.map((m) => (
                <div key={m.key} className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-center">
                  <p className="text-xs font-semibold text-slate-500">{m.label}</p>
                  <p className="text-lg font-extrabold text-blue-600 tabular-nums mt-1">{m.listings}</p>
                  <p className="text-[11px] text-slate-500">Listings</p>
                  <p className="text-sm font-bold text-amber-600 tabular-nums mt-1">{m.bookings}</p>
                  <p className="text-[11px] text-slate-500">Bookings</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* MANAGE USERS */}
      {activeTab === 'users' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Search user name, UID, or district..."
              className="px-3.5 py-2 text-sm border border-slate-200 rounded-xl bg-white w-full sm:w-72"
            />
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
              {(['all', 'owner', 'tenant', 'admin'] as const).map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setUserRoleFilter(r)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold capitalize ${
                    userRoleFilter === r ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">Role</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((u) => (
                  <tr key={u.uid}>
                    <td className="px-4 py-3">
                      <p className="font-bold text-slate-900">{u.displayName}</p>
                      <p className="font-mono-num text-[11px] text-slate-500">{u.uid}</p>
                    </td>
                    <td className="px-4 py-3 capitalize font-medium text-xs">{u.role}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{u.city || '—'}, {u.district || '—'}</td>
                    <td className="px-4 py-3 text-xs font-bold">
                      {u.isBlocked ? <span className="text-rose-600">Blocked</span> : <span className="text-emerald-600">Active</span>}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {u.role !== 'admin' && (
                        <button
                          type="button"
                          onClick={async () => {
                            await adminToggleUserBlock({
                              targetUid: u.uid,
                              isBlocked: !u.isBlocked,
                              adminUid: firebaseUser.uid,
                              adminEmail,
                            });
                            setToast(`${u.isBlocked ? 'Unblocked' : 'Blocked'} ${u.displayName}.`);
                          }}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                            u.isBlocked
                              ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                              : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                          }`}
                        >
                          {u.isBlocked ? 'Unblock' : 'Block'}
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* PENDING APPROVALS */}
      {activeTab === 'approvals' && (
        <div className="space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900">Pending Listing Approvals ({pendingProperties.length})</h2>
          {pendingProperties.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              All submitted listings have been reviewed.
            </div>
          ) : (
            pendingProperties.map((prop) => (
              <div key={prop.propertyId} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-xs font-semibold text-blue-600 uppercase">{prop.category.replace('_', ' ')} · Owner: {prop.ownerName}</p>
                    <h3 className="font-display text-lg font-bold text-slate-900">{prop.title}</h3>
                    <p className="text-xs text-slate-600">{prop.fullAddress}, {prop.locality}, {prop.city}, {prop.district} - {prop.pinCode}</p>
                    <p className="text-sm font-extrabold text-blue-600 tabular-nums">₹{prop.monthlyRent.toLocaleString('en-IN')} / Month</p>
                    <p className="text-sm text-slate-700 pt-2">{prop.description}</p>
                  </div>
                </div>

                {prop.galleryUrls?.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {prop.galleryUrls.map((url) => (
                      <img key={url} src={url} alt={prop.title} className="aspect-[4/3] rounded-lg object-cover border border-slate-200" />
                    ))}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={async () => {
                      await adminReviewProperty({
                        property: prop,
                        decision: 'approve',
                        verifiedBadge: true,
                        adminUid: firebaseUser.uid,
                        adminEmail,
                      });
                      setToast(`Approved & verified "${prop.title}".`);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Approve & Mark Verified
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await adminReviewProperty({
                        property: prop,
                        decision: 'approve',
                        verifiedBadge: false,
                        adminUid: firebaseUser.uid,
                        adminEmail,
                      });
                      setToast(`Approved "${prop.title}".`);
                    }}
                    className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
                  >
                    Approve Standard
                  </button>
                  <div className="flex items-center gap-2 flex-1 min-w-[240px]">
                    <input
                      type="text"
                      value={rejectReasons[prop.propertyId] || ''}
                      onChange={(e) => setRejectReasons({ ...rejectReasons, [prop.propertyId]: e.target.value })}
                      placeholder="Rejection reason..."
                      className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-lg"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        await adminReviewProperty({
                          property: prop,
                          decision: 'reject',
                          rejectionReason: rejectReasons[prop.propertyId] || 'Does not meet listing guidelines.',
                          adminUid: firebaseUser.uid,
                          adminEmail,
                        });
                        setToast(`Rejected "${prop.title}".`);
                      }}
                      className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
                    >
                      <XCircle className="w-4 h-4" />
                      Reject
                    </button>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ALL PROPERTIES & REJECTED */}
      {activeTab === 'properties' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-slate-900">
              All Properties ({properties.length}) · Rejected ({rejectedProperties.length})
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { key: 'all', label: `All (${properties.length})` },
                  { key: 'top', label: `Top Featured (${properties.filter((p) => p.isFeaturedTop).length})` },
                  { key: 'free', label: `Free Plan (${freeProperties.length})` },
                  { key: 'assisted', label: `Assisted (${assistedProperties.length})` },
                  { key: 'rented', label: `Rented (${properties.filter((p) => p.status === 'rented' || p.occupancyStatus === 'rented').length})` },
                ] as const
              ).map((chip) => {
                const selected = propFilter === chip.key;
                return (
                  <button
                    key={chip.key}
                    type="button"
                    onClick={() => setPropFilter(chip.key)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                      selected
                        ? 'scale-[1.04] ring-2 ring-blue-600 bg-blue-600 text-white shadow-sm'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {chip.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Property</th>
                  <th className="px-4 py-3">Location</th>
                  <th className="px-4 py-3 text-right">Rent</th>
                  <th className="px-4 py-3">Plan & Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredAdminProperties.map((p) => (
                  <tr key={p.propertyId}>
                    <td className="px-4 py-3">
                      <button type="button" onClick={() => onViewProperty(p.propertyId)} className="font-bold text-slate-900 hover:text-blue-600 text-left">
                        {p.title}
                      </button>
                      <p className="text-xs text-slate-500">Owner: {p.ownerName}</p>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {p.isFeaturedTop && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[10px] font-bold">
                            Top Featured
                          </span>
                        )}
                        {p.subscriptionPlanId === 'plan-free' && (
                          <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                            Free Plan
                          </span>
                        )}
                        {p.listedOnBehalfOfOwner && (
                          <span className="px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800 text-[10px] font-bold">
                            Assisted Fee ₹{p.listingServiceChargeInr || 0} ({p.serviceChargePaid ? 'Paid' : 'Pending'})
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{p.city}, {p.district}</td>
                    <td className="px-4 py-3 text-right font-bold tabular-nums">₹{p.monthlyRent.toLocaleString('en-IN')}</td>
                    <td className="px-4 py-3 text-xs uppercase font-bold">
                      {p.status} / {p.approvalStatus}
                      {p.occupancyStatus === 'vacating_soon' && (
                        <span className="block text-amber-600 mt-0.5">
                          Vacating Soon{p.vacatingDate ? ` (${p.vacatingDate})` : ''}
                        </span>
                      )}
                      {p.occupancyStatus === 'rented' && (
                        <span className="block text-rose-600 mt-0.5">Booked / Rented</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right space-x-2 whitespace-nowrap">
                      {p.status !== 'active' ? (
                        <button
                          type="button"
                          onClick={() =>
                            adminReviewProperty({
                              property: p,
                              decision: 'activate',
                              verifiedBadge: true,
                              adminUid: firebaseUser.uid,
                              adminEmail,
                            })
                          }
                          className="text-xs font-semibold text-emerald-600 hover:underline"
                        >
                          Activate
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            adminReviewProperty({
                              property: p,
                              decision: 'suspend',
                              verifiedBadge: p.verifiedBadge,
                              adminUid: firebaseUser.uid,
                              adminEmail,
                            })
                          }
                          className="text-xs font-semibold text-amber-600 hover:underline"
                        >
                          Suspend
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => deletePropertyListing(p.propertyId)}
                        className="text-xs font-semibold text-rose-600 hover:underline"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ASSISTED ON-BEHALF LISTINGS & SERVICE CHARGES */}
      {activeTab === 'assisted' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500">Assisted Requests</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{assistedRequests.length}</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500">Pending Calls</p>
              <p className="text-2xl font-extrabold text-amber-600 mt-1 tabular-nums">
                {assistedRequests.filter((r) => r.status === 'pending').length}
              </p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500">On-Behalf Listings</p>
              <p className="text-2xl font-extrabold text-blue-600 mt-1 tabular-nums">{assistedProperties.length}</p>
            </div>
            <div className="bg-white rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
              <p className="text-xs text-emerald-800 font-semibold">Service Charges Paid</p>
              <p className="text-2xl font-extrabold text-emerald-700 mt-1 tabular-nums">
                ₹{assistedCollectedTotal.toLocaleString('en-IN')}
              </p>
            </div>
          </div>

          {/* Create Property On Behalf of Owner */}
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setASubmitting(true);
              try {
                const createdId = await adminCreateAssistedProperty({
                  adminUid: firebaseUser.uid,
                  adminEmail,
                  listedByName: listedByName.trim() || 'RentMySpace Team',
                  assistedOwnerName: assistedOwnerName.trim(),
                  ownerPhone: ownerPhone.trim(),
                  ownerWhatsapp: ownerPhone.trim(),
                  title: aTitle.trim(),
                  description: aDescription.trim() || `Verified assisted listing for ${aTitle.trim()} in ${aLocality}, ${aCity}.`,
                  category: aCategory,
                  propertyType: aCategory,
                  district: aDistrict,
                  city: aCity.trim() || aDistrict,
                  locality: aLocality.trim(),
                  fullAddress: aAddress.trim() || `${aLocality.trim()}, ${aCity.trim()}, Madhya Pradesh`,
                  pinCode: aPinCode.trim() || '474001',
                  monthlyRent: Number(aRent) || 0,
                  securityDeposit: Number(aDeposit) || 0,
                  areaSqFt: Number(aArea) || 200,
                  bedrooms: Number(aBeds) || 1,
                  bathrooms: Number(aBaths) || 1,
                  listingServiceChargeInr: Number(aServiceCharge) || 0,
                  serviceChargePaid: aPaid,
                  serviceChargeNotes: aNotes.trim(),
                  isFeaturedTop: aFeaturedTop,
                  linkedRequestId: aLinkedRequestId || undefined,
                });
                setToast(`Assisted property published (${createdId}) with service fee ₹${aServiceCharge} (${aPaid ? 'Paid' : 'Pending'}).`);
                setAssistedOwnerName('');
                setOwnerPhone('');
                setATitle('');
                setALocality('');
                setAAddress('');
                setADescription('');
                setANotes('');
                setALinkedRequestId('');
              } finally {
                setASubmitting(false);
              }
            }}
            className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-bold text-slate-900">
                  List Property on Behalf of Owner (Third-Party / Assisted)
                </h2>
                <p className="text-xs text-slate-500">
                  When an owner cannot list directly, enter their details here and record how much service charge was collected.
                </p>
              </div>
              {aLinkedRequestId && (
                <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold">
                  Linked Request: {aLinkedRequestId}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Actual Owner Name</label>
                <input type="text" required value={assistedOwnerName} onChange={(e) => setAssistedOwnerName(e.target.value)} placeholder="e.g. Rajesh Sharma" className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Owner Phone / WhatsApp</label>
                <input type="tel" required value={ownerPhone} onChange={(e) => setOwnerPhone(e.target.value)} placeholder="+91 9876543210" className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Listed By (Agent / Admin)</label>
                <input type="text" required value={listedByName} onChange={(e) => setListedByName(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-slate-700 mb-1">Property Title</label>
                <input type="text" required minLength={5} value={aTitle} onChange={(e) => setATitle(e.target.value)} placeholder="e.g. 2 BHK Independent Floor near City Centre" className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                <select value={aCategory} onChange={(e) => setACategory(e.target.value as PropertyCategorySlug)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white">
                  {categories.map((c) => (
                    <option key={c.categoryId} value={c.slug}>{c.nameEn}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">MP District</label>
                <select
                  value={aDistrict}
                  onChange={(e) => {
                    setADistrict(e.target.value);
                    setACity(e.target.value);
                  }}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
                >
                  {MP_DISTRICTS.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                <input type="text" required value={aCity} onChange={(e) => setACity(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Locality</label>
                <input type="text" required value={aLocality} onChange={(e) => setALocality(e.target.value)} placeholder="Morar / Vijay Nagar" className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">PIN Code</label>
                <input type="text" required maxLength={6} minLength={6} value={aPinCode} onChange={(e) => setAPinCode(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg font-mono-num" />
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Monthly Rent (₹)</label>
                <input type="number" min={0} required value={aRent} onChange={(e) => setARent(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg tabular-nums" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Deposit (₹)</label>
                <input type="number" min={0} required value={aDeposit} onChange={(e) => setADeposit(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg tabular-nums" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Area (Sq.Ft.)</label>
                <input type="number" min={10} required value={aArea} onChange={(e) => setAArea(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg tabular-nums" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Bedrooms</label>
                <input type="number" min={0} required value={aBeds} onChange={(e) => setABeds(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg tabular-nums" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Bathrooms</label>
                <input type="number" min={0} required value={aBaths} onChange={(e) => setABaths(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg tabular-nums" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Address</label>
                <input type="text" required value={aAddress} onChange={(e) => setAAddress(e.target.value)} placeholder="House no, Street, Landmark" className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
                <input type="text" value={aDescription} onChange={(e) => setADescription(e.target.value)} placeholder="Short summary of facilities & rules" className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg" />
              </div>
            </div>

            <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-1">Owner Service Charge (₹)</label>
                <input type="number" min={0} required value={aServiceCharge} onChange={(e) => setAServiceCharge(e.target.value)} className="w-full px-3 py-2 text-sm border border-amber-300 bg-white rounded-lg font-bold tabular-nums" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Receipt / Payment Note</label>
                <input type="text" value={aNotes} onChange={(e) => setANotes(e.target.value)} placeholder="UPI / Cash receipt ref" className="w-full px-3 py-2 text-sm border border-slate-200 bg-white rounded-lg" />
              </div>
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer pb-2">
                <input type="checkbox" checked={aPaid} onChange={(e) => setAPaid(e.target.checked)} className="rounded border-slate-300 text-emerald-600" />
                <span>Service Fee Collected (Paid)</span>
              </label>
              <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer pb-2">
                <input type="checkbox" checked={aFeaturedTop} onChange={(e) => setAFeaturedTop(e.target.checked)} className="rounded border-slate-300 text-amber-600" />
                <span>Pin as Top Featured</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={aSubmitting}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold disabled:opacity-60"
            >
              <Plus className="w-4 h-4" />
              {aSubmitting ? 'Publishing...' : 'Publish Assisted Property & Record Fee'}
            </button>
          </form>

          {/* Owner Assisted Requests */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h3 className="font-display text-base font-bold text-slate-900">
              Incoming Owner Requests for Assisted Listing ({assistedRequests.length})
            </h3>
            {assistedRequests.length === 0 ? (
              <p className="text-xs text-slate-500">No assisted listing requests submitted yet.</p>
            ) : (
              <div className="space-y-3">
                {assistedRequests.map((req) => {
                  const draft = reqDrafts[req.requestId] || {
                    status: req.status,
                    chargedFeeInr: Number(req.chargedFeeInr ?? req.quotedFeeInr ?? 299),
                    feePaid: Boolean(req.feePaid),
                  };
                  return (
                    <div key={req.requestId} className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <p className="text-sm font-bold text-slate-900">
                          {req.ownerName} · <span className="font-mono-num text-blue-700">{req.ownerPhone}</span>
                        </p>
                        <p className="text-xs text-slate-600">
                          {req.category.toUpperCase()} in {req.locality}, {req.city} ({req.district}) · Rent: ₹{req.expectedRentInr.toLocaleString('en-IN')}/mo
                        </p>
                        {req.notes && <p className="text-xs text-slate-500 italic">“{req.notes}”</p>}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="number"
                          min={0}
                          value={draft.chargedFeeInr}
                          onChange={(e) =>
                            setReqDrafts({
                              ...reqDrafts,
                              [req.requestId]: { ...draft, chargedFeeInr: Number(e.target.value) },
                            })
                          }
                          className="w-24 px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white font-bold tabular-nums"
                          title="Service Charge INR"
                        />
                        <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 bg-white px-2.5 py-1.5 rounded-lg border border-slate-200">
                          <input
                            type="checkbox"
                            checked={draft.feePaid}
                            onChange={(e) =>
                              setReqDrafts({
                                ...reqDrafts,
                                [req.requestId]: { ...draft, feePaid: e.target.checked },
                              })
                            }
                          />
                          Paid
                        </label>
                        <select
                          value={draft.status}
                          onChange={(e) =>
                            setReqDrafts({
                              ...reqDrafts,
                              [req.requestId]: { ...draft, status: e.target.value as AssistedRequestStatus },
                            })
                          }
                          className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white font-semibold"
                        >
                          <option value="pending">Pending</option>
                          <option value="in_progress">In Progress</option>
                          <option value="listed">Listed</option>
                          <option value="closed">Closed</option>
                        </select>
                        <button
                          type="button"
                          onClick={async () => {
                            await adminUpdateAssistedRequest({
                              requestId: req.requestId,
                              status: draft.status,
                              chargedFeeInr: draft.chargedFeeInr,
                              feePaid: draft.feePaid,
                              adminUid: firebaseUser.uid,
                              adminEmail,
                            });
                            setToast(`Updated assisted request for ${req.ownerName}.`);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-slate-900 text-white text-xs font-semibold"
                        >
                          Save Fee
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAssistedOwnerName(req.ownerName);
                            setOwnerPhone(req.ownerPhone);
                            setACategory(req.category);
                            setADistrict(req.district);
                            setACity(req.city);
                            setALocality(req.locality);
                            setARent(String(req.expectedRentInr));
                            setADeposit(String(req.expectedRentInr));
                            setATitle(`${req.category.replace('_', ' ').toUpperCase()} in ${req.locality}, ${req.city}`);
                            setAServiceCharge(String(draft.chargedFeeInr));
                            setAPaid(draft.feePaid);
                            setALinkedRequestId(req.requestId);
                            setToast(`Loaded ${req.ownerName}'s details into the Assisted Listing form above.`);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold"
                        >
                          Prepare Listing
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Existing Assisted Properties Ledger */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
            <h3 className="font-display text-base font-bold text-slate-900">
              Published On-Behalf Listings & Service Charge Ledger ({assistedProperties.length})
            </h3>
            {assistedProperties.length === 0 ? (
              <p className="text-xs text-slate-500">No on-behalf listings created yet.</p>
            ) : (
              <div className="space-y-3">
                {assistedProperties.map((p) => {
                  const draft = propFeeDrafts[p.propertyId] || {
                    listingServiceChargeInr: Number(p.listingServiceChargeInr || 0),
                    serviceChargePaid: Boolean(p.serviceChargePaid),
                    serviceChargeNotes: p.serviceChargeNotes || '',
                    isFeaturedTop: Boolean(p.isFeaturedTop),
                  };
                  return (
                    <div key={p.propertyId} className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                      <div>
                        <button type="button" onClick={() => onViewProperty(p.propertyId)} className="text-sm font-bold text-slate-900 hover:text-blue-600 text-left">
                          {p.title}
                        </button>
                        <p className="text-xs text-slate-600">
                          Owner: <strong>{p.assistedOwnerName || p.ownerName}</strong> · By: {p.listedByName || 'Admin Team'} · {p.city}, {p.district}
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="number"
                          min={0}
                          value={draft.listingServiceChargeInr}
                          onChange={(e) =>
                            setPropFeeDrafts({
                              ...propFeeDrafts,
                              [p.propertyId]: { ...draft, listingServiceChargeInr: Number(e.target.value) },
                            })
                          }
                          className="w-24 px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white font-bold tabular-nums"
                        />
                        <input
                          type="text"
                          value={draft.serviceChargeNotes}
                          onChange={(e) =>
                            setPropFeeDrafts({
                              ...propFeeDrafts,
                              [p.propertyId]: { ...draft, serviceChargeNotes: e.target.value },
                            })
                          }
                          placeholder="Note / receipt"
                          className="w-36 px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg bg-white"
                        />
                        <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 bg-white px-2.5 py-1.5 rounded-lg border border-slate-200">
                          <input
                            type="checkbox"
                            checked={draft.serviceChargePaid}
                            onChange={(e) =>
                              setPropFeeDrafts({
                                ...propFeeDrafts,
                                [p.propertyId]: { ...draft, serviceChargePaid: e.target.checked },
                              })
                            }
                          />
                          Paid
                        </label>
                        <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800 bg-amber-50 px-2.5 py-1.5 rounded-lg border border-amber-200">
                          <input
                            type="checkbox"
                            checked={draft.isFeaturedTop}
                            onChange={(e) =>
                              setPropFeeDrafts({
                                ...propFeeDrafts,
                                [p.propertyId]: { ...draft, isFeaturedTop: e.target.checked },
                              })
                            }
                          />
                          Top Pin
                        </label>
                        <button
                          type="button"
                          onClick={async () => {
                            await adminUpdateAssistedCharges({
                              propertyId: p.propertyId,
                              listingServiceChargeInr: draft.listingServiceChargeInr,
                              serviceChargePaid: draft.serviceChargePaid,
                              serviceChargeNotes: draft.serviceChargeNotes,
                              isFeaturedTop: draft.isFeaturedTop,
                              adminUid: firebaseUser.uid,
                              adminEmail,
                            });
                            setToast(`Saved service charge details for "${p.title}".`);
                          }}
                          className="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-semibold"
                        >
                          Update
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* BOOKINGS */}
      {activeTab === 'bookings' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="font-display text-base font-bold text-slate-900">All Platform Bookings ({bookings.length})</h2>
          </div>
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Property</th>
                <th className="px-4 py-3">Tenant</th>
                <th className="px-4 py-3">Move-In</th>
                <th className="px-4 py-3 text-right">Rent</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bookings.map((b) => (
                <tr key={b.bookingId}>
                  <td className="px-4 py-3 font-medium text-slate-900">{b.propertyTitle}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">{b.tenantName}</td>
                  <td className="px-4 py-3 text-xs text-slate-600">{b.moveInDate}</td>
                  <td className="px-4 py-3 text-right font-bold tabular-nums">₹{b.monthlyRent.toLocaleString('en-IN')}</td>
                  <td className="px-4 py-3 text-xs uppercase font-bold">{b.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ENQUIRIES */}
      {activeTab === 'enquiries' && (
        <div className="space-y-3">
          <h2 className="font-display text-lg font-bold text-slate-900">All Platform Enquiries ({enquiries.length})</h2>
          {enquiries.map((e) => (
            <div key={e.enquiryId} className="bg-white rounded-xl border border-slate-200 p-4 text-sm">
              <p className="text-xs text-slate-500">{e.tenantName} → {e.propertyTitle} · <strong className="uppercase">{e.status}</strong></p>
              <p className="font-bold text-slate-900 mt-0.5">{e.subject}</p>
              <p className="text-slate-700 mt-1">{e.message}</p>
            </div>
          ))}
        </div>
      )}

      {/* PAYMENTS & REVENUE REPORTS */}
      {activeTab === 'payments' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">Payments & Revenue Report</h2>
              <p className="text-xs text-slate-500 tabular-nums">
                Total Verified Revenue: ₹{stats.totalRevenue.toLocaleString('en-IN')} across {stats.subscriptionSales} transactions
              </p>
            </div>
            <button
              type="button"
              onClick={exportRevenueCsv}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-semibold hover:bg-blue-700"
            >
              <Download className="w-4 h-4" />
              Export CSV Report
            </button>
          </div>
          <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Receipt</th>
                  <th className="px-4 py-3">Razorpay Order</th>
                  <th className="px-4 py-3">Plan</th>
                  <th className="px-4 py-3 text-right">Amount</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => (
                  <tr key={p.paymentId}>
                    <td className="px-4 py-3 font-mono-num text-xs">{p.receiptNumber}</td>
                    <td className="px-4 py-3 font-mono-num text-xs">{p.razorpayOrderId}</td>
                    <td className="px-4 py-3 text-xs">{p.planId}</td>
                    <td className="px-4 py-3 text-right font-bold tabular-nums">₹{p.amountInr}</td>
                    <td className="px-4 py-3 text-xs uppercase font-bold">{p.status}</td>
                    <td className="px-4 py-3 text-xs text-slate-500">{formatTimestamp(p.createdAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUBSCRIPTION PLANS & SEPARATE FREE PLAN OVERVIEW */}
      {activeTab === 'plans' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Listing Subscription Plans ({plans.length} Plans Configured)
              </h2>
              <p className="text-xs text-slate-500">
                Includes Free Basic Plan + Starter, Standard, Premium & Enterprise Pro. Top Featured Boost adds +₹{settings.topListingExtraChargeInr ?? 99}.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setEditingPlan({
                  planId: makeId('plan'),
                  name: 'Custom Plan',
                  priceInr: 199,
                  durationDays: 45,
                  maxImages: 10,
                  description: 'Custom promotional MP listing plan.',
                  isFree: false,
                  isActive: true,
                  sortOrder: plans.length + 1,
                })
              }
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Add New Plan
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {plans.map((p) => {
              const isFree = Boolean(p.isFree || p.priceInr === 0);
              return (
                <div
                  key={p.planId}
                  className={`bg-white rounded-2xl border p-5 space-y-3 ${
                    isFree ? 'border-emerald-300 ring-1 ring-emerald-200' : 'border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-lg font-bold text-slate-900">{p.name}</h3>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        isFree ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {isFree ? 'Free Plan' : 'Paid'}
                    </span>
                  </div>
                  <p className="text-2xl font-extrabold text-blue-600 tabular-nums">
                    ₹{p.priceInr} / {p.durationDays} Days
                  </p>
                  <p className="text-xs text-slate-600">{p.description}</p>
                  <p className="text-[11px] font-semibold text-slate-500">Max Photos: {p.maxImages} · Order #{p.sortOrder}</p>
                  <button
                    type="button"
                    onClick={() => setEditingPlan({ ...p })}
                    className="w-full py-2 rounded-lg border border-slate-200 text-xs font-semibold hover:bg-slate-50"
                  >
                    Edit Plan Pricing
                  </button>
                </div>
              );
            })}
          </div>

          {editingPlan && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 max-w-xl space-y-4">
              <h3 className="font-display text-base font-bold text-slate-900">Edit / Save Plan: {editingPlan.name}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Plan Name</label>
                  <input type="text" value={editingPlan.name} onChange={(e) => setEditingPlan({ ...editingPlan, name: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Sort Order</label>
                  <input type="number" value={editingPlan.sortOrder} onChange={(e) => setEditingPlan({ ...editingPlan, sortOrder: Number(e.target.value) })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg tabular-nums" />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Price (₹)</label>
                  <input type="number" min={0} value={editingPlan.priceInr} onChange={(e) => setEditingPlan({ ...editingPlan, priceInr: Number(e.target.value), isFree: Number(e.target.value) === 0 })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg tabular-nums" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Days</label>
                  <input type="number" min={1} value={editingPlan.durationDays} onChange={(e) => setEditingPlan({ ...editingPlan, durationDays: Number(e.target.value) })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg tabular-nums" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Max Photos</label>
                  <input type="number" min={1} max={15} value={editingPlan.maxImages} onChange={(e) => setEditingPlan({ ...editingPlan, maxImages: Number(e.target.value) })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg tabular-nums" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Description</label>
                <input type="text" value={editingPlan.description || ''} onChange={(e) => setEditingPlan({ ...editingPlan, description: e.target.value })} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg" />
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={async () => {
                    await adminSaveSubscriptionPlan(editingPlan, firebaseUser.uid, adminEmail);
                    setEditingPlan(null);
                    setToast('Subscription plan saved.');
                  }}
                  className="px-4 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold"
                >
                  Save Plan
                </button>
                <button type="button" onClick={() => setEditingPlan(null)} className="px-4 py-2 rounded-lg border border-slate-200 text-xs font-semibold">
                  Cancel
                </button>
              </div>
            </div>
          )}

          {/* SEPARATE FREE PLAN ADMIN VIEW */}
          <div className="bg-white rounded-2xl border-2 border-emerald-200 p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-emerald-100 text-emerald-800 text-[11px] font-bold uppercase mb-1">
                  <Sparkles className="w-3 h-3" /> Separate Free Plan Tracker
                </span>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Free Plan Usage & Active Free Listings
                </h3>
                <p className="text-xs text-slate-600">
                  Dedicated view to monitor owners using the ₹0 Free Basic Plan separately from paid subscriptions.
                </p>
              </div>
              <div className="flex items-center gap-4">
                <div className="px-4 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-center">
                  <p className="text-[11px] text-emerald-700 font-semibold">Free Plan Listings</p>
                  <p className="text-xl font-extrabold text-emerald-800 tabular-nums">{freeProperties.length}</p>
                </div>
                <div className="px-4 py-2 rounded-xl bg-blue-50 border border-blue-200 text-center">
                  <p className="text-[11px] text-blue-700 font-semibold">Free Enrollments</p>
                  <p className="text-xl font-extrabold text-blue-800 tabular-nums">{freeSubscriptions.length}</p>
                </div>
              </div>
            </div>

            {freeProperties.length === 0 ? (
              <p className="text-xs text-slate-500">No properties are currently on the Free Plan.</p>
            ) : (
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-xs text-left">
                  <thead className="bg-emerald-50 text-emerald-900 border-b border-emerald-200">
                    <tr>
                      <th className="px-4 py-2.5">Property Title</th>
                      <th className="px-4 py-2.5">Owner</th>
                      <th className="px-4 py-2.5">Location</th>
                      <th className="px-4 py-2.5">Rent</th>
                      <th className="px-4 py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {freeProperties.map((fp) => (
                      <tr key={fp.propertyId}>
                        <td className="px-4 py-2.5">
                          <button type="button" onClick={() => onViewProperty(fp.propertyId)} className="font-bold text-slate-900 hover:text-blue-600 text-left">
                            {fp.title}
                          </button>
                        </td>
                        <td className="px-4 py-2.5 text-slate-700">{fp.ownerName}</td>
                        <td className="px-4 py-2.5 text-slate-600">{fp.city}, {fp.district}</td>
                        <td className="px-4 py-2.5 font-bold tabular-nums">₹{fp.monthlyRent.toLocaleString('en-IN')}</td>
                        <td className="px-4 py-2.5 uppercase font-bold text-emerald-700">{fp.status} / {fp.approvalStatus}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {freeSubscriptions.length > 0 && (
              <div className="overflow-x-auto border border-slate-200 rounded-xl">
                <table className="w-full text-xs text-left">
                  <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                    <tr>
                      <th className="px-4 py-2">Subscription ID</th>
                      <th className="px-4 py-2">Owner ID</th>
                      <th className="px-4 py-2">Property ID</th>
                      <th className="px-4 py-2">Validity</th>
                      <th className="px-4 py-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {freeSubscriptions.map((fs) => (
                      <tr key={fs.subscriptionId}>
                        <td className="px-4 py-2 font-mono-num">{fs.subscriptionId}</td>
                        <td className="px-4 py-2 font-mono-num">{fs.ownerId}</td>
                        <td className="px-4 py-2 font-mono-num">{fs.propertyId}</td>
                        <td className="px-4 py-2">{fs.durationDays} Days</td>
                        <td className="px-4 py-2 font-bold text-emerald-700 uppercase">{fs.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* CATEGORIES & MP LOCATIONS */}
      {activeTab === 'catalog' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-slate-900">Property Categories ({categories.length})</h2>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {categories.map((c) => (
                <div key={c.categoryId} className="p-2.5 rounded-lg bg-slate-50 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-900">{c.nameEn} / {c.nameHi}</span>
                  <span className="text-slate-500">{c.slug}</span>
                </div>
              ))}
            </div>
            <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-2">
              <input type="text" value={newCatEn} onChange={(e) => setNewCatEn(e.target.value)} placeholder="Name (EN)" className="px-3 py-2 text-xs border border-slate-200 rounded-lg" />
              <input type="text" value={newCatHi} onChange={(e) => setNewCatHi(e.target.value)} placeholder="Name (HI)" className="px-3 py-2 text-xs border border-slate-200 rounded-lg" />
              <button
                type="button"
                onClick={async () => {
                  if (!newCatEn.trim()) return;
                  const cat: PropertyCategory = {
                    categoryId: makeId('cat'),
                    nameEn: newCatEn.trim(),
                    nameHi: newCatHi.trim() || newCatEn.trim(),
                    slug: 'others',
                    isActive: true,
                    sortOrder: categories.length + 1,
                  };
                  await adminSaveCategory(cat, firebaseUser.uid, adminEmail);
                  setNewCatEn('');
                  setNewCatHi('');
                  setToast('Category added.');
                }}
                className="col-span-2 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold"
              >
                Add Category
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <h2 className="font-display text-base font-bold text-slate-900">Madhya Pradesh Locations ({locations.length})</h2>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {locations.map((l) => (
                <div key={l.locationId} className="p-2.5 rounded-lg bg-slate-50 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-900">{l.city}, {l.district}</span>
                  <span className="text-slate-500">{l.state}</span>
                </div>
              ))}
            </div>
            <div className="pt-3 border-t border-slate-100 grid grid-cols-2 gap-2">
              <input type="text" value={newDistrict} onChange={(e) => setNewDistrict(e.target.value)} placeholder="District (e.g. Satna)" className="px-3 py-2 text-xs border border-slate-200 rounded-lg" />
              <input type="text" value={newCity} onChange={(e) => setNewCity(e.target.value)} placeholder="City (e.g. Satna)" className="px-3 py-2 text-xs border border-slate-200 rounded-lg" />
              <button
                type="button"
                onClick={async () => {
                  if (!newDistrict.trim() || !newCity.trim()) return;
                  const loc: LocationItem = {
                    locationId: makeId('loc'),
                    state: 'Madhya Pradesh',
                    district: newDistrict.trim(),
                    city: newCity.trim(),
                    isPopular: true,
                    isActive: true,
                  };
                  await adminSaveLocation(loc, firebaseUser.uid, adminEmail);
                  setNewDistrict('');
                  setNewCity('');
                  setToast('Madhya Pradesh location added.');
                }}
                className="col-span-2 py-2 rounded-lg bg-blue-600 text-white text-xs font-semibold"
              >
                Add MP Location
              </button>
            </div>
          </div>
        </div>
      )}

      {/* COMPLAINTS */}
      {activeTab === 'complaints' && (
        <div className="space-y-3">
          <h2 className="font-display text-lg font-bold text-slate-900">Support Tickets & Complaints ({complaints.length})</h2>
          {complaints.map((c) => (
            <div key={c.complaintId} className="bg-white rounded-xl border border-slate-200 p-4 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-900">{c.userName} · {formatTimestamp(c.createdAt)}</span>
                <span className="uppercase font-bold text-blue-700">{c.status}</span>
              </div>
              <p className="font-bold text-sm text-slate-900">{c.subject}</p>
              <p className="text-sm text-slate-700">{c.description}</p>
              <div className="flex flex-wrap gap-2 pt-2">
                {(['in_review', 'resolved', 'dismissed'] as ComplaintStatus[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={async () => {
                      await adminUpdateComplaint({
                        complaintId: c.complaintId,
                        status: st,
                        adminNote: `Marked ${st} by admin`,
                        adminUid: firebaseUser.uid,
                        adminEmail,
                      });
                      setToast(`Complaint marked ${st}.`);
                    }}
                    className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold capitalize hover:bg-slate-50"
                  >
                    Mark {st.replace('_', ' ')}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* CUSTOMER & RENTER SUGGESTIONS */}
      {activeTab === 'suggestions' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                Customer & Renter Suggestions ({suggestions.length})
              </h2>
              <p className="text-xs text-slate-500">
                Review advice submitted by tenants, item renters, customers, and property owners. Replies notify the user automatically.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {(['all', 'new', 'reviewed', 'planned', 'implemented', 'archived'] as const).map((st) => {
                const count = st === 'all' ? suggestions.length : suggestions.filter((s) => s.status === st).length;
                const active = suggestionFilter === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setSuggestionFilter(st)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize transition-all ${
                      active
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {st} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {suggestions.filter((s) => suggestionFilter === 'all' || s.status === suggestionFilter).length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              No suggestions in this filter yet.
            </div>
          ) : (
            suggestions
              .filter((s) => suggestionFilter === 'all' || s.status === suggestionFilter)
              .map((sug) => {
                const draft = suggestionDrafts[sug.suggestionId] || {
                  status: sug.status,
                  adminReply: sug.adminReply || '',
                };
                return (
                  <div key={sug.suggestionId} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-bold text-slate-900">{sug.userName}</span>
                          <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-semibold uppercase text-[10px]">
                            {sug.senderType.replace('_', ' ')}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-blue-50 text-blue-700 font-semibold uppercase text-[10px]">
                            {sug.category.replace('_', ' ')}
                          </span>
                          {sug.city && <span className="text-slate-500">· {sug.city}</span>}
                          <span className="text-slate-400">· {formatTimestamp(sug.createdAt)}</span>
                        </div>
                        <h3 className="font-display text-base font-bold text-slate-900">{sug.title}</h3>
                      </div>

                      <div className="flex items-center gap-2">
                        {typeof sug.rating === 'number' && sug.rating > 0 && (
                          <span className="inline-flex items-center gap-0.5 px-2 py-1 rounded-lg bg-amber-50 border border-amber-200 text-xs font-bold text-amber-800">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                            {sug.rating}/5
                          </span>
                        )}
                        <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-800 text-[11px] font-bold uppercase">
                          {sug.status}
                        </span>
                        <button
                          type="button"
                          onClick={async () => {
                            await deleteSuggestion(sug.suggestionId);
                            setToast('Suggestion removed.');
                          }}
                          title="Delete suggestion"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">{sug.message}</p>

                    <div className="pt-3 border-t border-slate-100 grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                      <div className="md:col-span-3">
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">Status</label>
                        <select
                          value={draft.status}
                          onChange={(e) =>
                            setSuggestionDrafts((prev) => ({
                              ...prev,
                              [sug.suggestionId]: {
                                ...draft,
                                status: e.target.value as SuggestionStatus,
                              },
                            }))
                          }
                          className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg bg-white font-semibold"
                        >
                          <option value="new">New</option>
                          <option value="reviewed">Reviewed</option>
                          <option value="planned">Planned</option>
                          <option value="implemented">Implemented</option>
                          <option value="archived">Archived</option>
                        </select>
                      </div>
                      <div className="md:col-span-7">
                        <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                          Reply to Customer / Renter (visible in their Suggestion Box)
                        </label>
                        <input
                          type="text"
                          maxLength={1000}
                          value={draft.adminReply}
                          onChange={(e) =>
                            setSuggestionDrafts((prev) => ({
                              ...prev,
                              [sug.suggestionId]: {
                                ...draft,
                                adminReply: e.target.value,
                              },
                            }))
                          }
                          placeholder="Thank you for your suggestion! We have noted this..."
                          className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <button
                          type="button"
                          onClick={async () => {
                            await adminUpdateSuggestion({
                              suggestion: sug,
                              status: draft.status,
                              adminReply: draft.adminReply,
                              adminUid: firebaseUser.uid,
                              adminEmail,
                            });
                            setToast(`Updated suggestion "${sug.title}" to ${draft.status}.`);
                          }}
                          className="w-full px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors"
                        >
                          Save Reply
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
          )}
        </div>
      )}

      {/* NOTIFICATIONS */}
      {activeTab === 'notifications' && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!notifUserId.trim()) return;
            await createNotification({
              userId: notifUserId.trim(),
              type: 'system',
              title: notifTitle.trim(),
              body: notifBody.trim(),
            });
            setNotifTitle('');
            setNotifBody('');
            setToast('Platform notification sent.');
          }}
          className="bg-white rounded-2xl border border-slate-200 p-6 max-w-lg space-y-4"
        >
          <h2 className="font-display text-lg font-bold text-slate-900">Send Platform Notification</h2>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Recipient User</label>
            <select value={notifUserId} onChange={(e) => setNotifUserId(e.target.value)} required className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white">
              <option value="">Select a user...</option>
              {users.map((u) => (
                <option key={u.uid} value={u.uid}>{u.displayName} ({u.role})</option>
              ))}
            </select>
          </div>
          <input type="text" required value={notifTitle} onChange={(e) => setNotifTitle(e.target.value)} placeholder="Notification title" className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg" />
          <textarea rows={3} required value={notifBody} onChange={(e) => setNotifBody(e.target.value)} placeholder="Message body..." className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg" />
          <button type="submit" className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold">
            Send Notification
          </button>
        </form>
      )}

      {/* WEBSITE SETTINGS */}
      {activeTab === 'settings' && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await saveWebsiteSettings(
              {
                brandName,
                taglineEn,
                taglineHi,
                supportEmail,
                supportPhone,
                whatsappSupport,
                cityFocus,
                requireAdminApproval: requireApproval,
                maintenanceMode,
                topListingExtraChargeInr: Number(topListingExtraChargeInr),
                contactUnlockFeeInr: Number(contactUnlockFeeInr),
                assistedListingBaseFeeInr: Number(assistedListingBaseFeeInr),
                ownerGuideVideoUrl: ownerGuideVideoUrl.trim(),
                tenantGuideVideoUrl: tenantGuideVideoUrl.trim(),
                updatedBy: firebaseUser.uid,
              },
              firebaseUser.uid,
              adminEmail
            );
            setToast('Website branding, fees, video manual URLs & settings updated globally.');
          }}
          className="bg-white rounded-2xl border border-slate-200 p-6 max-w-2xl space-y-4"
        >
          <h2 className="font-display text-lg font-bold text-slate-900">Website Branding, Fees & Video Manual Settings</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Brand Name</label>
              <input type="text" required value={brandName} onChange={(e) => setBrandName(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Launch Region Focus</label>
              <input type="text" required value={cityFocus} onChange={(e) => setCityFocus(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Hero Tagline (English)</label>
            <input type="text" required value={taglineEn} onChange={(e) => setTaglineEn(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Hero Tagline (Hindi)</label>
            <input type="text" required value={taglineHi} onChange={(e) => setTaglineHi(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Support Email</label>
              <input type="email" required value={supportEmail} onChange={(e) => setSupportEmail(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Support Phone</label>
              <input type="text" required value={supportPhone} onChange={(e) => setSupportPhone(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">WhatsApp Support</label>
              <input type="text" value={whatsappSupport} onChange={(e) => setWhatsappSupport(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg" />
            </div>
          </div>

          <div className="pt-3 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Top-of-Site Boost Fee (₹)</label>
              <input type="number" min={0} required value={topListingExtraChargeInr} onChange={(e) => setTopListingExtraChargeInr(Number(e.target.value))} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tenant Contact Unlock Fee (₹)</label>
              <input type="number" min={0} required value={contactUnlockFeeInr} onChange={(e) => setContactUnlockFeeInr(Number(e.target.value))} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg tabular-nums" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Assisted Listing Fee (₹)</label>
              <input type="number" min={0} required value={assistedListingBaseFeeInr} onChange={(e) => setAssistedListingBaseFeeInr(Number(e.target.value))} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg tabular-nums" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Owner Video Manual URL (YouTube/MP4, optional)</label>
              <input type="url" value={ownerGuideVideoUrl} onChange={(e) => setOwnerGuideVideoUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=..." className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Tenant Video Manual URL (YouTube/MP4, optional)</label>
              <input type="url" value={tenantGuideVideoUrl} onChange={(e) => setTenantGuideVideoUrl(e.target.value)} placeholder="https://www.youtube.com/watch?v=..." className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg" />
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-2">
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input type="checkbox" checked={requireApproval} onChange={(e) => setRequireApproval(e.target.checked)} className="rounded border-slate-300 text-blue-600" />
              <span>Require Admin Approval before owner properties become publicly visible</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
              <input type="checkbox" checked={maintenanceMode} onChange={(e) => setMaintenanceMode(e.target.checked)} className="rounded border-slate-300 text-blue-600" />
              <span>Enable Maintenance Notice</span>
            </label>
          </div>
          <button type="submit" className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold">
            Save Website Settings
          </button>
        </form>
      )}

      {/* IMMUTABLE AUDIT LOGS */}
      {activeTab === 'logs' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="font-display text-base font-bold text-slate-900">Admin Audit Trail ({logs.length})</h2>
          </div>
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Date</th>
                <th className="px-4 py-3">Admin</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.map((l) => (
                <tr key={l.logId}>
                  <td className="px-4 py-3 text-xs text-slate-500">{formatTimestamp(l.createdAt)}</td>
                  <td className="px-4 py-3 text-xs font-medium">{l.adminEmail}</td>
                  <td className="px-4 py-3 text-xs font-bold text-blue-700">{l.action}</td>
                  <td className="px-4 py-3 text-xs text-slate-700">{l.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DashboardLayout>
  );
}
