import React, { useEffect, useState } from 'react';
import {
  CalendarCheck,
  Clock,
  Heart,
  Inbox,
  LayoutDashboard,
  MessageSquare,
  Phone,
  Receipt,
  Search,
  Settings,
  Unlock,
} from 'lucide-react';
import {
  Booking,
  Complaint,
  ContactUnlock,
  Conversation,
  Enquiry,
  Favourite,
  PaymentRecord,
  Property,
  PropertyContact,
  RecentlyViewed,
} from '@/src/types';
import { useAuth } from '@/src/contexts/AuthContext';
import { MP_DISTRICTS } from '@/src/data/mpLocations';
import {
  createComplaint,
  createOrUpdateUserAccount,
  formatTimestamp,
  getUnlockedPropertyContact,
  subscribeBookingsByField,
  subscribeConversations,
  subscribeEnquiriesByField,
  subscribeFavourites,
  subscribeOwnerPayments,
  subscribeRecentlyViewed,
  subscribeTenantContactUnlocks,
  subscribeUserComplaints,
  toggleFavouriteProperty,
  updateBookingStatus,
} from '@/src/services/firebase/firestoreService';
import { DashboardLayout, SidebarNavItem } from '@/src/components/DashboardLayout/DashboardLayout';
import { PropertyCard } from '@/src/components/PropertyCard/PropertyCard';
import { MessagesPanel } from '@/src/components/Messaging/MessagesPanel';
import { SeoHead } from '@/src/components/SEO/SeoHead';
import { useSettings } from '@/src/contexts/SettingsContext';
import { formatFirebaseError } from '@/src/services/firebase/errors';

interface TenantDashboardProps {
  activeProperties: Property[];
  onBackHome: () => void;
  onBrowseProperties: () => void;
  onViewProperty: (propertyId: string) => void;
  initialTab?: string;
  initialConversationId?: string | null;
}

export function TenantDashboard({
  activeProperties,
  onBackHome,
  onBrowseProperties,
  onViewProperty,
  initialTab = 'overview',
  initialConversationId = null,
}: TenantDashboardProps) {
  const { firebaseUser, profile, privateInfo, refreshProfile } = useAuth();
  const [activeTab, setActiveTab] = useState(initialTab);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [enquiries, setEnquiries] = useState<Enquiry[]>([]);
  const [favourites, setFavourites] = useState<Favourite[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<RecentlyViewed[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [complaints, setComplaints] = useState<Complaint[]>([]);
  const [contactUnlocks, setContactUnlocks] = useState<ContactUnlock[]>([]);
  const [unlockedContactsMap, setUnlockedContactsMap] = useState<Record<string, PropertyContact>>({});
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [toast, setToast] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [profName, setProfName] = useState(profile?.displayName || '');
  const [profPhone, setProfPhone] = useState(privateInfo?.phone || '');
  const [profDistrict, setProfDistrict] = useState(profile?.district || 'Gwalior');
  const [profCity, setProfCity] = useState(profile?.city || 'Gwalior');
  const [savingProfile, setSavingProfile] = useState(false);

  const [compSubject, setCompSubject] = useState('');
  const [compDesc, setCompDesc] = useState('');

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  useEffect(() => {
    if (!firebaseUser) return;
    const uid = firebaseUser.uid;
    const u1 = subscribeBookingsByField('tenantId', uid, setBookings);
    const u2 = subscribeEnquiriesByField('tenantId', uid, setEnquiries);
    const u3 = subscribeFavourites(uid, setFavourites);
    const u4 = subscribeRecentlyViewed(uid, setRecentlyViewed);
    const u5 = subscribeConversations('tenantId', uid, setConversations);
    const u6 = subscribeUserComplaints(uid, setComplaints);
    const u7 = subscribeTenantContactUnlocks(uid, setContactUnlocks);
    const u8 = subscribeOwnerPayments(uid, setPayments);
    return () => {
      u1();
      u2();
      u3();
      u4();
      u5();
      u6();
      u7();
      u8();
    };
  }, [firebaseUser]);

  useEffect(() => {
    if (contactUnlocks.length === 0) return;
    Promise.all(
      contactUnlocks.map(async (u) => ({
        propertyId: u.propertyId,
        contact: await getUnlockedPropertyContact(u.propertyId),
      }))
    ).then((results) => {
      const next: Record<string, PropertyContact> = {};
      results.forEach((r) => {
        if (r.contact) next[r.propertyId] = r.contact;
      });
      setUnlockedContactsMap(next);
    });
  }, [contactUnlocks]);

  useEffect(() => {
    if (profile) {
      setProfName(profile.displayName);
      setProfDistrict(profile.district || 'Gwalior');
      setProfCity(profile.city || 'Gwalior');
    }
    if (privateInfo) setProfPhone(privateInfo.phone || '');
  }, [profile, privateInfo]);

  const propertyMap = new Map(activeProperties.map((p) => [p.propertyId, p]));
  const favProperties = favourites
    .map((f) => propertyMap.get(f.propertyId))
    .filter((p): p is Property => Boolean(p));
  const recentProperties = recentlyViewed
    .map((r) => propertyMap.get(r.propertyId))
    .filter((p): p is Property => Boolean(p));

  const navItems: SidebarNavItem[] = [
    { id: 'overview', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'browse', label: 'Browse Properties', icon: <Search className="w-4 h-4" /> },
    { id: 'bookings', label: 'My Bookings', icon: <CalendarCheck className="w-4 h-4" />, badge: bookings.length },
    { id: 'unlocked_contacts', label: 'Unlocked Contacts', icon: <Unlock className="w-4 h-4" />, badge: contactUnlocks.length },
    { id: 'enquiries', label: 'My Enquiries', icon: <Inbox className="w-4 h-4" />, badge: enquiries.length },
    { id: 'favourites', label: 'Favourite Properties', icon: <Heart className="w-4 h-4" />, badge: favProperties.length },
    { id: 'messages', label: 'Messages', icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'recent', label: 'Recently Viewed', icon: <Clock className="w-4 h-4" /> },
    { id: 'payments', label: 'Payment History', icon: <Receipt className="w-4 h-4" /> },
    { id: 'profile', label: 'Profile & Support', icon: <Settings className="w-4 h-4" /> },
  ];

  const handleSelectTab = (id: string) => {
    if (id === 'browse') {
      onBrowseProperties();
      return;
    }
    setActiveTab(id);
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
        district: profDistrict,
        city: profCity,
        isNew: false,
      });
      await refreshProfile();
      setToast({ type: 'ok', text: 'Profile settings saved.' });
    } catch (err) {
      setToast({ type: 'err', text: formatFirebaseError(err, 'Failed to save profile settings.') });
    } finally {
      setSavingProfile(false);
    }
  };

  const { settings } = useSettings();

  return (
    <DashboardLayout
      title="Tenant Dashboard"
      subtitle="Search, Book & Track Rentals"
      navItems={navItems}
      activeTab={activeTab}
      onSelectTab={handleSelectTab}
      onBackHome={onBackHome}
    >
      <SeoHead
        title={`Tenant Dashboard | ${settings.brandName || 'RentMySpace'}`}
        description="Track your rental booking requests, favourites, recently viewed properties, unlocked owner contacts, and messages."
        path="/tenant-dashboard"
        noIndex
      />
      {toast && (
        <div
          className={`mb-5 p-3.5 rounded-xl border text-sm flex items-center justify-between gap-3 ${
            toast.type === 'ok'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <span>{toast.text}</span>
          <button type="button" onClick={() => setToast(null)} className="text-xs underline">Dismiss</button>
        </div>
      )}

      {/* OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500">My Bookings</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{bookings.length}</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500">Favourites</p>
              <p className="text-2xl font-extrabold text-rose-600 mt-1 tabular-nums">{favProperties.length}</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500">My Enquiries</p>
              <p className="text-2xl font-extrabold text-blue-600 mt-1 tabular-nums">{enquiries.length}</p>
            </div>
            <div className="bg-white rounded-xl border border-slate-200 p-4">
              <p className="text-xs text-slate-500">Messages</p>
              <p className="text-2xl font-extrabold text-slate-900 mt-1 tabular-nums">{conversations.length}</p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-base font-bold text-slate-900">Recent Booking Requests</h2>
              <button
                type="button"
                onClick={onBrowseProperties}
                className="text-xs font-semibold text-blue-600 hover:underline"
              >
                Browse More Spaces →
              </button>
            </div>
            {bookings.length === 0 ? (
              <p className="text-sm text-slate-500">No bookings requested yet. Browse verified properties to send a request.</p>
            ) : (
              <div className="space-y-3">
                {bookings.slice(0, 4).map((b) => (
                  <div key={b.bookingId} className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-3">
                    <div>
                      <p className="font-bold text-sm text-slate-900">{b.propertyTitle}</p>
                      <p className="text-xs text-slate-500">Move-in: {b.moveInDate} · ₹{b.monthlyRent.toLocaleString('en-IN')}/mo</p>
                    </div>
                    <span className="text-xs font-bold uppercase text-blue-700">{b.status}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* MY BOOKINGS */}
      {activeTab === 'bookings' && (
        <div className="space-y-3">
          <h2 className="font-display text-lg font-bold text-slate-900">My Booking Requests ({bookings.length})</h2>
          {bookings.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              You have not requested any bookings yet.
            </div>
          ) : (
            bookings.map((b) => {
              const prop = propertyMap.get(b.propertyId);
              const isRented = prop?.status === 'rented' || prop?.occupancyStatus === 'rented';
              return (
                <div key={b.bookingId} className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span>Status: <strong className="uppercase text-slate-900">{b.status}</strong> · {formatTimestamp(b.createdAt)}</span>
                      {prop && (
                        <span className={`px-2 py-0.5 rounded font-bold text-[10px] ${isRented ? 'bg-slate-900 text-amber-300' : 'bg-emerald-50 text-emerald-700'}`}>
                          {isRented ? 'Currently Rented' : 'Available'}
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => onViewProperty(b.propertyId)}
                      className="font-bold text-slate-900 hover:text-blue-600 text-left mt-0.5"
                    >
                      {b.propertyTitle}
                    </button>
                    <p className="text-xs text-slate-600 mt-0.5 tabular-nums">
                      Move-in: {b.moveInDate} · {b.durationMonths} Months · ₹{b.monthlyRent.toLocaleString('en-IN')}/mo
                    </p>
                  </div>
                  {(b.status === 'pending' || b.status === 'confirmed') && (
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          await updateBookingStatus(b, 'cancelled', 'tenant');
                          setToast({ type: 'ok', text: 'Booking request cancelled.' });
                        } catch (err) {
                          setToast({ type: 'err', text: formatFirebaseError(err, 'Failed to cancel booking.') });
                        }
                      }}
                      className="px-3.5 py-2 rounded-lg border border-rose-200 text-rose-700 text-xs font-semibold hover:bg-rose-50 shrink-0"
                    >
                      Cancel Request
                    </button>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* UNLOCKED OWNER CONTACTS */}
      {activeTab === 'unlocked_contacts' && (
        <div className="space-y-3">
          <h2 className="font-display text-lg font-bold text-slate-900">
            Unlocked Direct Owner Contacts ({contactUnlocks.length})
          </h2>
          {contactUnlocks.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              You haven't unlocked any owner direct phone numbers yet. Open any property details page to unlock direct call & WhatsApp contact.
            </div>
          ) : (
            contactUnlocks.map((u) => {
              const contact = unlockedContactsMap[u.propertyId];
              return (
                <div key={u.unlockId} className="bg-white rounded-xl border border-slate-200 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <button
                      type="button"
                      onClick={() => onViewProperty(u.propertyId)}
                      className="font-bold text-slate-900 hover:text-blue-600 text-left"
                    >
                      {u.propertyTitle}
                    </button>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Unlocked on {formatTimestamp(u.createdAt)} · Fee Paid: ₹{u.amountInr}
                    </p>
                    {contact && (
                      <p className="font-mono text-sm font-bold text-emerald-700 mt-1">
                        {contact.ownerName}: {contact.phone}
                      </p>
                    )}
                  </div>
                  {contact && (
                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={`tel:${contact.phone}`}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        Call Owner
                      </a>
                      <a
                        href={`https://wa.me/${(contact.whatsappNumber || contact.phone).replace(/[^0-9]/g, '')}`}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3.5 py-2 rounded-lg bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800"
                      >
                        WhatsApp
                      </a>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {/* MY ENQUIRIES */}
      {activeTab === 'enquiries' && (
        <div className="space-y-3">
          <h2 className="font-display text-lg font-bold text-slate-900">My Enquiries ({enquiries.length})</h2>
          {enquiries.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              No enquiries sent yet.
            </div>
          ) : (
            enquiries.map((e) => (
              <div key={e.enquiryId} className="bg-white rounded-xl border border-slate-200 p-4 space-y-2">
                <p className="text-xs text-slate-500 uppercase font-semibold">{e.status} · {formatTimestamp(e.createdAt)}</p>
                <p className="font-bold text-slate-900">{e.propertyTitle} — {e.subject}</p>
                <p className="text-sm text-slate-700">{e.message}</p>
                {e.ownerReply && (
                  <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                    <strong>Owner Reply:</strong> {e.ownerReply}
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {/* FAVOURITE PROPERTIES */}
      {activeTab === 'favourites' && (
        <div className="space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900">Saved Favourites ({favProperties.length})</h2>
          {favProperties.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              No saved properties yet. Tap the heart icon on any listing to bookmark it.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {favProperties.map((prop) => (
                <PropertyCard
                  key={prop.propertyId}
                  property={prop}
                  isFavourite
                  onToggleFavourite={(id) => firebaseUser && toggleFavouriteProperty(firebaseUser.uid, id, true)}
                  onViewDetails={onViewProperty}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* MESSAGES */}
      {activeTab === 'messages' && firebaseUser && (
        <MessagesPanel
          conversations={conversations}
          currentUid={firebaseUser.uid}
          currentRole="tenant"
          initialConversationId={initialConversationId}
        />
      )}

      {/* RECENTLY VIEWED */}
      {activeTab === 'recent' && (
        <div className="space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900">Recently Viewed ({recentProperties.length})</h2>
          {recentProperties.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center text-sm text-slate-500">
              Properties you view will appear here for quick access.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {recentProperties.map((prop) => (
                <PropertyCard
                  key={prop.propertyId}
                  property={prop}
                  onViewDetails={onViewProperty}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {/* PAYMENT HISTORY */}
      {activeTab === 'payments' && (
        <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200">
            <h2 className="font-display text-base font-bold text-slate-900">
              Tenant Contact Unlock & Platform Payments ({payments.length})
            </h2>
          </div>
          {payments.length === 0 ? (
            <div className="p-8 text-center">
              <Receipt className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="text-sm text-slate-500">
                No contact unlock or platform payments recorded yet. Rent is settled directly with verified owners.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm text-left">
                <thead className="bg-slate-50 text-xs text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Receipt</th>
                    <th className="px-4 py-3">Purpose</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {payments.map((pay) => (
                    <tr key={pay.paymentId}>
                      <td className="px-4 py-3 font-mono-num text-xs">{pay.receiptNumber}</td>
                      <td className="px-4 py-3 text-xs capitalize">{(pay.purpose || pay.planId).replace('_', ' ')}</td>
                      <td className="px-4 py-3 text-xs text-slate-600">{formatTimestamp(pay.createdAt)}</td>
                      <td className="px-4 py-3 text-right font-bold tabular-nums">₹{pay.amountInr}</td>
                      <td className="px-4 py-3 text-xs uppercase font-bold text-blue-700">{pay.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* PROFILE & SUPPORT */}
      {activeTab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form onSubmit={handleSaveProfile} className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900">Profile Settings</h2>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
              <input type="text" required value={profName} onChange={(e) => setProfName(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg" />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Number</label>
              <input type="tel" value={profPhone} onChange={(e) => setProfPhone(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Preferred District (MP)</label>
                <select value={profDistrict} onChange={(e) => setProfDistrict(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white">
                  {MP_DISTRICTS.map((d) => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
                <input type="text" value={profCity} onChange={(e) => setProfCity(e.target.value)} className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg" />
              </div>
            </div>
            <button type="submit" disabled={savingProfile} className="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-semibold">
              {savingProfile ? 'Saving...' : 'Save Profile'}
            </button>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900">Raise a Complaint / Support Ticket</h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                if (!firebaseUser || !profile) return;
                try {
                  await createComplaint({
                    userId: firebaseUser.uid,
                    userName: profile.displayName,
                    subject: compSubject,
                    description: compDesc,
                  });
                  setCompSubject('');
                  setCompDesc('');
                  setToast({ type: 'ok', text: 'Support ticket submitted to platform admins.' });
                } catch (err) {
                  setToast({ type: 'err', text: formatFirebaseError(err, 'Failed to submit support ticket.') });
                }
              }}
              className="space-y-3"
            >
              <input
                type="text"
                required
                minLength={3}
                value={compSubject}
                onChange={(e) => setCompSubject(e.target.value)}
                placeholder="Subject"
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
              <textarea
                rows={3}
                required
                minLength={10}
                value={compDesc}
                onChange={(e) => setCompDesc(e.target.value)}
                placeholder="Describe your issue..."
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
              />
              <button type="submit" className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold">
                Submit Ticket
              </button>
            </form>
            {complaints.length > 0 && (
              <div className="pt-3 border-t border-slate-100 space-y-2">
                <p className="text-xs font-semibold text-slate-600">Your Recent Tickets</p>
                {complaints.map((c) => (
                  <div key={c.complaintId} className="p-2.5 rounded-lg bg-slate-50 text-xs">
                    <p className="font-bold text-slate-900">{c.subject} ({c.status})</p>
                    {c.adminNote && <p className="text-slate-600 mt-0.5">Admin note: {c.adminNote}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
