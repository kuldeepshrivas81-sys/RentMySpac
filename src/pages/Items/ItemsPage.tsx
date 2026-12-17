import React, { useEffect, useMemo, useState } from 'react';
import {
  Bike,
  Calendar,
  Camera,
  CheckCircle2,
  MapPin,
  MessageCircle,
  Package,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Truck,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import {
  ItemBooking,
  ItemCategorySlug,
  ItemCondition,
  ItemDeliveryOption,
  OccupancyStatus,
  RentalItem,
} from '@/src/types';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLanguage } from '@/src/contexts/LanguageContext';
import { useSettings } from '@/src/contexts/SettingsContext';
import { MP_DISTRICTS } from '@/src/data/mpLocations';
import { resolveItemPhoto } from '@/src/data/mediaAssets';
import {
  createItemBookingRequest,
  createRentalItemListing,
  deleteRentalItemListing,
  makeId,
  subscribeItemBookingsByField,
  subscribeOwnerRentalItems,
  subscribePublicRentalItems,
  toggleRentalItemOccupancy,
  updateItemBookingStatus,
} from '@/src/services/firebase/firestoreService';
import { uploadPropertyImageFile } from '@/src/services/storage/uploadService';
import { formatFirebaseError } from '@/src/services/firebase/errors';
import { SeoHead } from '@/src/components/SEO/SeoHead';

interface ItemsPageProps {
  onOpenAuth: () => void;
  initialOpenForm?: boolean;
}

const ITEM_CATEGORIES: Array<{
  slug: ItemCategorySlug;
  labelEn: string;
  labelHi: string;
  hint: string;
}> = [
  { slug: 'cycle', labelEn: 'Cycles', labelHi: 'साइकिल', hint: 'Gear, City & Kids Cycles' },
  { slug: 'bike', labelEn: 'Bikes & Scooters', labelHi: 'बाइक / स्कूटर', hint: 'Commuter Bikes, Activa & EVs' },
  { slug: 'tools', labelEn: 'Tools & Machinery', labelHi: 'टूल्स / मशीनरी', hint: 'Drills, Ladders, Cutters, Kits' },
  { slug: 'electronics', labelEn: 'Camera & Electronics', labelHi: 'कैमरा / इलेक्ट्रॉनिक्स', hint: 'DSLR, Generators, Projectors' },
  { slug: 'furniture', labelEn: 'Furniture & Appliances', labelHi: 'फर्नीचर / उपकरण', hint: 'Cooler, Fridge, Bed, Study Desk' },
  { slug: 'events', labelEn: 'Tent, Sound & Events', labelHi: 'टेंट / साउंड', hint: 'DJ, Speakers, Chairs, Lighting' },
  { slug: 'others', labelEn: 'Sports & Others', labelHi: 'खेल और अन्य सामान', hint: 'Camping, Cricket, Medical Gear' },
];

export function ItemsPage({ onOpenAuth, initialOpenForm = false }: ItemsPageProps) {
  const { firebaseUser, profile, isAdmin } = useAuth();
  const { lang } = useLanguage();
  const { settings } = useSettings();

  const [items, setItems] = useState<RentalItem[]>([]);
  const [myItems, setMyItems] = useState<RentalItem[]>([]);
  const [incomingBookings, setIncomingBookings] = useState<ItemBooking[]>([]);
  const [myRentBookings, setMyRentBookings] = useState<ItemBooking[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedDistrict, setSelectedDistrict] = useState<string>('all');
  const [availabilityFilter, setAvailabilityFilter] = useState<'all' | 'available' | 'rented'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [showListForm, setShowListForm] = useState(initialOpenForm);
  const [showMyPanel, setShowMyPanel] = useState(false);

  // List Item Form state
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ItemCategorySlug>('cycle');
  const [condition, setCondition] = useState<ItemCondition>('good');
  const [district, setDistrict] = useState(profile?.district || 'Gwalior');
  const [city, setCity] = useState(profile?.city || 'Gwalior');
  const [locality, setLocality] = useState('');
  const [dailyRentInr, setDailyRentInr] = useState('150');
  const [weeklyRentInr, setWeeklyRentInr] = useState('800');
  const [monthlyRentInr, setMonthlyRentInr] = useState('2500');
  const [securityDepositInr, setSecurityDepositInr] = useState('500');
  const [deliveryOption, setDeliveryOption] = useState<ItemDeliveryOption>('pickup_only');
  const [description, setDescription] = useState('');
  const [uploadedImageUrl, setUploadedImageUrl] = useState('');
  const [uploadingImg, setUploadingImg] = useState(false);
  const [submittingItem, setSubmittingItem] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Item Booking Modal state
  const [bookingItem, setBookingItem] = useState<RentalItem | null>(null);
  const [startDate, setStartDate] = useState(new Date().toISOString().slice(0, 10));
  const [durationDays, setDurationDays] = useState('3');
  const [bookingMessage, setBookingMessage] = useState('');
  const [bookingBusy, setBookingBusy] = useState(false);

  useEffect(() => {
    setShowListForm(initialOpenForm);
  }, [initialOpenForm]);

  useEffect(() => {
    const unsub = subscribePublicRentalItems((rows) => {
      setItems(rows);
      setLoading(false);
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (!firebaseUser) {
      setMyItems([]);
      setIncomingBookings([]);
      setMyRentBookings([]);
      return;
    }
    const u1 = subscribeOwnerRentalItems(firebaseUser.uid, setMyItems);
    const u2 = subscribeItemBookingsByField('ownerId', firebaseUser.uid, setIncomingBookings);
    const u3 = subscribeItemBookingsByField('renterId', firebaseUser.uid, setMyRentBookings);
    return () => {
      u1();
      u2();
      u3();
    };
  }, [firebaseUser]);

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
      if (selectedDistrict !== 'all' && item.district !== selectedDistrict) return false;
      if (availabilityFilter === 'available' && (item.occupancyStatus === 'rented' || item.status === 'rented')) {
        return false;
      }
      if (availabilityFilter === 'rented' && item.occupancyStatus !== 'rented' && item.status !== 'rented') {
        return false;
      }
      if (searchQuery.trim()) {
        const hay = `${item.title} ${item.description} ${item.locality} ${item.city} ${item.district} ${item.category}`.toLowerCase();
        if (!hay.includes(searchQuery.trim().toLowerCase())) return false;
      }
      return true;
    });
  }, [items, selectedCategory, selectedDistrict, availabilityFilter, searchQuery]);

  const handlePhotoUpload = async (file: File | undefined) => {
    if (!file) return;
    if (!firebaseUser) {
      onOpenAuth();
      return;
    }
    setUploadingImg(true);
    setError(null);
    try {
      const uploaded = await uploadPropertyImageFile(
        file,
        makeId('itm_img'),
        0,
        true
      );
      setUploadedImageUrl(uploaded.url);
    } catch (err) {
      setError(formatFirebaseError(err, 'Unable to upload photo.'));
    } finally {
      setUploadingImg(false);
    }
  };

  const handlePublishItem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) {
      onOpenAuth();
      return;
    }
    const cleanCity = (city.trim() || district).trim();
    if (title.trim().length < 3 || description.trim().length < 5) {
      setError('Item title (min 3 chars) and description (min 5 chars) are required.');
      return;
    }
    if (locality.trim().length < 2 || cleanCity.length < 2) {
      setError('Locality and City must each be at least 2 characters.');
      return;
    }
    const parsedDaily = Number(dailyRentInr);
    const parsedDeposit = Number(securityDepositInr);
    if (!Number.isFinite(parsedDaily) || parsedDaily < 0 || !Number.isFinite(parsedDeposit) || parsedDeposit < 0) {
      setError('Daily rent and security deposit must be valid non-negative numbers.');
      return;
    }

    setSubmittingItem(true);
    setError(null);
    try {
      await createRentalItemListing({
        ownerId: firebaseUser.uid,
        ownerName: profile?.displayName || firebaseUser.displayName || 'MP Owner',
        title: title.trim(),
        description: description.trim(),
        category,
        condition,
        district,
        city: cleanCity,
        locality: locality.trim(),
        dailyRentInr: parsedDaily,
        weeklyRentInr: Number(weeklyRentInr) > 0 ? Number(weeklyRentInr) : undefined,
        monthlyRentInr: Number(monthlyRentInr) > 0 ? Number(monthlyRentInr) : undefined,
        securityDepositInr: parsedDeposit,
        deliveryOption,
        imageUrl: uploadedImageUrl.trim() || undefined,
      });
      setNotice(
        lang === 'hi'
          ? 'आपका आइटम सफलतापूर्वक किराए के लिए लाइव हो गया है!'
          : 'Your rental item is now live on the marketplace!'
      );
      setTitle('');
      setDescription('');
      setLocality('');
      setUploadedImageUrl('');
      setShowListForm(false);
    } catch (err) {
      setError(formatFirebaseError(err, 'Unable to publish item.'));
    } finally {
      setSubmittingItem(false);
    }
  };

  const handleBookItemSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bookingItem || !firebaseUser) {
      onOpenAuth();
      return;
    }
    setBookingBusy(true);
    setError(null);
    try {
      await createItemBookingRequest({
        item: bookingItem,
        renterId: firebaseUser.uid,
        renterName: profile?.displayName || firebaseUser.displayName || 'Renter',
        startDate,
        durationDays: Number(durationDays) || 1,
        message: bookingMessage.trim(),
      });
      setNotice(`Rental request sent for "${bookingItem.title}".`);
      setBookingItem(null);
      setBookingMessage('');
    } catch (err) {
      setError(formatFirebaseError(err, 'Unable to send rental request.'));
    } finally {
      setBookingBusy(false);
    }
  };

  const rawWhatsapp = (settings.whatsappSupport || settings.supportPhone || '+917514002200').replace(/[^0-9]/g, '');
  const waDigits = rawWhatsapp.length === 10 ? `91${rawWhatsapp}` : rawWhatsapp || '917514002200';

  const brand = settings.brandName || 'RentMySpace';
  const activeCatObj = ITEM_CATEGORIES.find((c) => c.slug === selectedCategory);
  const catName = activeCatObj
    ? activeCatObj.labelEn
    : 'Cycles, Bikes, Tools & Equipment';
  const locSuffix =
    selectedDistrict && selectedDistrict !== 'all'
      ? `${selectedDistrict}, MP`
      : 'Madhya Pradesh';
  const itemSeoTitle = `Rent ${catName} in ${locSuffix} | ${brand}`;
  const itemSeoDesc = `Rent or list ${catName.toLowerCase()} on daily, weekly, or monthly rent across ${locSuffix}. Check live Available/Rented status and contact owners directly on ${brand}.`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      <SeoHead
        title={itemSeoTitle}
        description={itemSeoDesc}
        path="/items"
        structuredData={{
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: itemSeoTitle,
          description: itemSeoDesc,
        }}
      />
      {/* Header Banner */}
      <div className="bg-[#0B2447] text-white rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6 shadow-md">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4" />
            {lang === 'hi' ? 'मध्य प्रदेश आइटम रेंटल मार्केटप्लेस' : 'Madhya Pradesh Item & Equipment Rentals'}
          </p>
          <h1 className="font-display text-2xl sm:text-4xl font-extrabold leading-tight">
            {lang === 'hi'
              ? 'साइकिल, बाइक, टूल्स, कैमरा और सामान किराए पर लें या दें'
              : 'Rent or List Cycles, Bikes, Power Tools, Cameras & More'}
          </h1>
          <p className="text-sm text-slate-300">
            {lang === 'hi'
              ? 'कमरे और मकान के अलावा अब आप अपनी साइकिल, बाइक, ड्रिल मशीन, सीढ़ी, कैमरा या टेंट भी आसानी से किराए पर लिस्ट कर सकते हैं।'
              : 'Beyond rooms and buildings — list your bicycle, scooter, drill kit, ladder, DSLR camera, generator, or furniture for daily, weekly, or monthly rent.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (!firebaseUser) {
                onOpenAuth();
                return;
              }
              setShowListForm((prev) => !prev);
            }}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-extrabold shadow-md transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>{lang === 'hi' ? 'आइटम किराए पर लिस्ट करें' : 'List Item for Rent'}</span>
          </button>

          {firebaseUser && (
            <button
              type="button"
              onClick={() => setShowMyPanel((prev) => !prev)}
              className="inline-flex items-center gap-2 px-4 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs sm:text-sm font-semibold border border-white/20 whitespace-nowrap"
            >
              <Package className="w-4 h-4 text-amber-300" />
              <span>
                {lang === 'hi' ? 'मेरे आइटम व रिक्वेस्ट' : 'My Items & Requests'} ({myItems.length})
              </span>
            </button>
          )}
        </div>
      </div>

      {notice && (
        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 flex items-center justify-between gap-3">
          <span>{notice}</span>
          <button type="button" onClick={() => setNotice(null)} className="text-xs font-semibold underline">
            Dismiss
          </button>
        </div>
      )}

      {error && (
        <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 text-sm text-rose-800">
          {error}
        </div>
      )}

      {/* LIST AN ITEM FORM */}
      {showListForm && (
        <form
          onSubmit={handlePublishItem}
          className="bg-white rounded-2xl border-2 border-blue-200 p-6 space-y-5 shadow-sm"
        >
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-bold text-slate-900">
                {lang === 'hi' ? 'किराए के लिए नया आइटम जोड़ें' : 'List Your Item for Rent (Cycle, Bike, Tool, Camera...)'}
              </h2>
              <p className="text-xs text-slate-500">
                Set daily / weekly / monthly rent and security deposit. Toggle Available or Rented anytime.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowListForm(false)}
              className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Item Category Selector with Distinct Large Highlight */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-2">Select Item Category</label>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2.5">
              {ITEM_CATEGORIES.map((c) => {
                const selected = category === c.slug;
                return (
                  <button
                    key={c.slug}
                    type="button"
                    onClick={() => setCategory(c.slug)}
                    className={`p-3 rounded-xl border text-left transition-all ${
                      selected
                        ? 'scale-[1.04] ring-2 ring-blue-600 border-blue-600 bg-blue-50 text-blue-900 shadow-md z-10'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-blue-300'
                    }`}
                  >
                    <p className="text-xs font-bold">{lang === 'hi' ? c.labelHi : c.labelEn}</p>
                    <p className="text-[10px] text-slate-500 mt-0.5 line-clamp-1">{c.hint}</p>
                    {selected && (
                      <span className="inline-block mt-1 px-1.5 py-0.5 rounded bg-blue-600 text-white text-[9px] font-bold">
                        Selected
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-700 mb-1">Item Name / Title</label>
              <input
                type="text"
                required
                minLength={3}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Hero Gear Cycle / Honda Activa / Bosch Hammer Drill Kit"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Item Condition</label>
              <select
                value={condition}
                onChange={(e) => setCondition(e.target.value as ItemCondition)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl bg-white"
              >
                <option value="like_new">Like New</option>
                <option value="good">Good Condition</option>
                <option value="used">Well Used / Working</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">MP District</label>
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">City</label>
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Area / Locality</label>
              <input
                type="text"
                required
                minLength={2}
                value={locality}
                onChange={(e) => setLocality(e.target.value)}
                placeholder="e.g. Morar, MP Nagar, Vijay Nagar"
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Daily Rent (₹/Day)</label>
              <input
                type="number"
                min={0}
                required
                value={dailyRentInr}
                onChange={(e) => setDailyRentInr(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl tabular-nums font-bold"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Weekly Rent (₹, Optional)</label>
              <input
                type="number"
                min={0}
                value={weeklyRentInr}
                onChange={(e) => setWeeklyRentInr(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Monthly Rent (₹, Optional)</label>
              <input
                type="number"
                min={0}
                value={monthlyRentInr}
                onChange={(e) => setMonthlyRentInr(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Security Deposit (₹)</label>
              <input
                type="number"
                min={0}
                required
                value={securityDepositInr}
                onChange={(e) => setSecurityDepositInr(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-start">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Description & Usage Terms</label>
              <textarea
                rows={3}
                required
                minLength={5}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Mention specs, accessories included (helmet/charger/bits), ID proof requirement, etc."
                className="w-full px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl"
              />
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Handover Option</label>
                <div className="grid grid-cols-2 gap-2">
                  {(
                    [
                      { val: 'pickup_only', label: 'Self Pickup' },
                      { val: 'delivery_available', label: 'Delivery Available' },
                    ] as const
                  ).map((opt) => {
                    const selected = deliveryOption === opt.val;
                    return (
                      <button
                        key={opt.val}
                        type="button"
                        onClick={() => setDeliveryOption(opt.val)}
                        className={`px-3 py-2 rounded-xl border text-xs font-bold transition-all ${
                          selected
                            ? 'scale-[1.03] ring-2 ring-blue-600 border-blue-600 bg-blue-50 text-blue-900'
                            : 'border-slate-200 text-slate-700 bg-white'
                        }`}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Item Photo (Optional — defaults to category photo)</label>
                <div className="flex items-center gap-3">
                  <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-blue-600" />
                    <span>{uploadingImg ? 'Uploading...' : 'Upload Photo'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(e) => handlePhotoUpload(e.target.files?.[0])}
                      className="hidden"
                    />
                  </label>
                  {uploadedImageUrl && (
                    <span className="text-xs text-emerald-700 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Photo Ready
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={submittingItem || uploadingImg}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold disabled:opacity-60"
          >
            <Plus className="w-4 h-4" />
            {submittingItem ? 'Publishing Item...' : 'Publish Item for Rent Now'}
          </button>
        </form>
      )}

      {/* MY LISTED ITEMS & RENTAL REQUESTS PANEL */}
      {showMyPanel && firebaseUser && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-6">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              My Listed Rental Items ({myItems.length})
            </h2>
            <p className="text-xs text-slate-500">Switch status between Available and Currently Rented anytime.</p>
          </div>

          {myItems.length === 0 ? (
            <p className="text-xs text-slate-500">You haven't listed any items yet. Click "List Item for Rent" above.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {myItems.map((it) => {
                const isRented = it.occupancyStatus === 'rented' || it.status === 'rented';
                return (
                  <div key={it.itemId} className="p-4 rounded-xl border border-slate-200 bg-slate-50 flex flex-col justify-between gap-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-bold text-sm text-slate-900">{it.title}</p>
                        <p className="text-xs text-slate-500">{it.locality}, {it.city} · ₹{it.dailyRentInr}/day</p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          setError(null);
                          try {
                            await deleteRentalItemListing(it.itemId);
                            setNotice(`Deleted "${it.title}".`);
                          } catch (err) {
                            setError(formatFirebaseError(err, 'Unable to delete item.'));
                          }
                        }}
                        className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                        title="Delete Item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex items-center gap-2">
                      {(['available', 'rented'] as OccupancyStatus[]).map((st) => {
                        const active = (st === 'rented') === isRented;
                        return (
                          <button
                            key={st}
                            type="button"
                            onClick={async () => {
                              setError(null);
                              try {
                                await toggleRentalItemOccupancy(it.itemId, st);
                                setNotice(`Updated "${it.title}" status to ${st === 'available' ? 'Available' : 'Currently Rented'}.`);
                              } catch (err) {
                                setError(formatFirebaseError(err, 'Unable to update item status.'));
                              }
                            }}
                            className={`flex-1 py-1.5 px-3 rounded-lg text-xs font-bold border transition-all ${
                              active
                                ? st === 'rented'
                                  ? 'scale-[1.03] ring-2 ring-rose-500 bg-rose-600 text-white border-rose-600'
                                  : 'scale-[1.03] ring-2 ring-emerald-600 bg-emerald-600 text-white border-emerald-600'
                                : 'bg-white text-slate-600 border-slate-200'
                            }`}
                          >
                            {st === 'available' ? 'Available' : 'Currently Rented'}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {incomingBookings.length > 0 && (
            <div className="pt-4 border-t border-slate-200 space-y-3">
              <h3 className="font-display text-base font-bold text-slate-900">
                Incoming Requests for My Items ({incomingBookings.length})
              </h3>
              {incomingBookings.map((b) => (
                <div key={b.bookingId} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div>
                    <p className="font-bold text-slate-900">{b.itemTitle} — {b.renterName}</p>
                    <p className="text-slate-600">
                      From {b.startDate} · {b.durationDays} Day(s) · ₹{b.dailyRentInr}/day · <strong className="uppercase">{b.status}</strong>
                    </p>
                  </div>
                  {b.status === 'pending' && (
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={async () => {
                          setError(null);
                          try {
                            await updateItemBookingStatus(b, 'confirmed', 'owner');
                            setNotice('Item booking confirmed.');
                          } catch (err) {
                            setError(formatFirebaseError(err, 'Unable to confirm item booking.'));
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          setError(null);
                          try {
                            await updateItemBookingStatus(b, 'rejected', 'owner');
                            setNotice('Item booking rejected.');
                          } catch (err) {
                            setError(formatFirebaseError(err, 'Unable to reject item booking.'));
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-semibold"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}

          {myRentBookings.length > 0 && (
            <div className="pt-4 border-t border-slate-200 space-y-2">
              <h3 className="font-display text-base font-bold text-slate-900">
                Items I Requested to Rent ({myRentBookings.length})
              </h3>
              {myRentBookings.map((b) => (
                <div key={b.bookingId} className="p-3 rounded-xl bg-blue-50/50 border border-blue-100 flex items-center justify-between text-xs">
                  <span>
                    <strong>{b.itemTitle}</strong> · {b.startDate} ({b.durationDays} days)
                  </span>
                  <span className="uppercase font-bold text-blue-700">{b.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ITEM CATEGORY VISUAL TILES */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3">
        <button
          type="button"
          onClick={() => setSelectedCategory('all')}
          className={`p-3 rounded-xl border text-center flex flex-col items-center justify-center gap-1.5 transition-all active:scale-95 ${
            selectedCategory === 'all'
              ? 'scale-[1.04] ring-2 ring-blue-600 border-blue-600 bg-blue-600 text-white shadow-md z-10'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-800 dark:text-slate-200 hover:border-blue-400 dark:hover:border-blue-500'
          }`}
        >
          <Package className="w-5 h-5" />
          <span className="text-xs font-bold">{lang === 'hi' ? 'सभी आइटम' : 'All Items'}</span>
        </button>

        {ITEM_CATEGORIES.map((cat) => {
          const isSelected = selectedCategory === cat.slug;
          return (
            <button
              key={cat.slug}
              type="button"
              onClick={() => setSelectedCategory(cat.slug)}
              className={`rounded-xl border overflow-hidden text-center flex flex-col transition-all active:scale-95 ${
                isSelected
                  ? 'scale-[1.04] ring-2 ring-blue-600 border-blue-600 bg-blue-50 dark:bg-blue-950/60 shadow-md z-10'
                  : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:border-blue-400 dark:hover:border-blue-500'
              }`}
            >
              <div className="aspect-[16/10] w-full bg-slate-100 dark:bg-slate-800 overflow-hidden relative">
                <img
                  src={resolveItemPhoto(cat.slug)}
                  alt={cat.labelEn}
                  className="w-full h-full object-cover"
                />
                {isSelected && (
                  <span className="absolute top-1 right-1 px-1.5 py-0.5 rounded bg-blue-600 text-white text-[9px] font-bold">
                    Selected
                  </span>
                )}
              </div>
              <div className="p-2">
                <p className="text-[11px] font-bold text-slate-900 dark:text-slate-100 truncate">
                  {lang === 'hi' ? cat.labelHi : cat.labelEn}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* SEARCH & OCCUPANCY FILTER BAR */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-col md:flex-row items-stretch md:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search cycle, bike, Activa, drill, camera, tent, locality..."
            className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
          />
        </div>

        <select
          value={selectedDistrict}
          onChange={(e) => setSelectedDistrict(e.target.value)}
          className="px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-slate-100"
        >
          <option value="all">All MP Districts</option>
          {MP_DISTRICTS.map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>

        <div className="flex items-center gap-1.5">
          {(
            [
              { key: 'all', label: 'All' },
              { key: 'available', label: 'Available' },
              { key: 'rented', label: 'Currently Rented' },
            ] as const
          ).map((opt) => {
            const active = availabilityFilter === opt.key;
            return (
              <button
                key={opt.key}
                type="button"
                onClick={() => setAvailabilityFilter(opt.key)}
                className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all active:scale-95 whitespace-nowrap ${
                  active
                    ? 'scale-[1.03] ring-2 ring-blue-600 bg-blue-600 text-white border-blue-600'
                    : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* ITEMS GRID */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-80 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse" />
          ))}
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-10 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto">
            {category === 'tools' ? (
              <Wrench className="w-6 h-6" />
            ) : category === 'electronics' ? (
              <Camera className="w-6 h-6" />
            ) : (
              <Bike className="w-6 h-6" />
            )}
          </div>
          <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
            {lang === 'hi' ? 'अभी कोई रेंटल आइटम उपलब्ध नहीं है' : 'No rental items listed yet in this filter'}
          </h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            {lang === 'hi'
              ? 'अपनी साइकिल, बाइक, ड्रिल मशीन, कैमरा या कोई भी सामान किराए पर देने के लिए ऊपर "आइटम किराए पर लिस्ट करें" पर क्लिक करें।'
              : 'Be the first in your MP city to list a cycle, bike, scooter, power tool, camera, or event item for rent!'}
          </p>
          <button
            type="button"
            onClick={() => {
              if (!firebaseUser) {
                onOpenAuth();
                return;
              }
              setShowListForm(true);
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
          >
            <Plus className="w-4 h-4" />
            List Your First Item
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredItems.map((item) => {
            const isRented = item.occupancyStatus === 'rented' || item.status === 'rented';
            const imgSrc = resolveItemPhoto(item.category, item.imageUrl);
            const waUrl = `https://wa.me/${waDigits}?text=${encodeURIComponent(
              `Hello! I am interested in renting "${item.title}" in ${item.city} (₹${item.dailyRentInr}/day) on ${settings.brandName || 'RentMySpace'}.`
            )}`;

            return (
              <article
                key={item.itemId}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xs hover:shadow-md hover:border-blue-400 dark:hover:border-blue-500 transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="relative aspect-[4/3] bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <img src={imgSrc} alt={item.title} className="w-full h-full object-cover" />
                    <div className="absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
                      <span
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold shadow ${
                          isRented ? 'bg-rose-600 text-white' : 'bg-emerald-600 text-white'
                        }`}
                      >
                        {isRented ? 'Currently Rented' : 'Available'}
                      </span>
                      <span className="px-2 py-1 rounded-lg bg-slate-900/80 text-white text-[10px] font-semibold uppercase">
                        {item.category}
                      </span>
                    </div>
                  </div>

                  <div className="p-4 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-base font-bold text-slate-900 dark:text-white line-clamp-1">
                        {item.title}
                      </h3>
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 shrink-0 capitalize">
                        {item.condition.replace('_', ' ')}
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-400 flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0" />
                      {item.locality}, {item.city}, {item.district}
                    </p>

                    <div className="flex items-baseline gap-2 pt-1">
                      <span className="text-xl font-extrabold text-blue-600 dark:text-blue-400 tabular-nums">
                        ₹{item.dailyRentInr.toLocaleString('en-IN')}
                      </span>
                      <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">/ Day</span>
                      {item.weeklyRentInr ? (
                        <span className="text-[11px] text-slate-500 dark:text-slate-400 ml-auto tabular-nums">
                          ₹{item.weeklyRentInr.toLocaleString('en-IN')}/wk
                        </span>
                      ) : null}
                    </div>

                    <p className="text-xs text-slate-600 dark:text-slate-400 line-clamp-2">{item.description}</p>

                    <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                        Deposit ₹{item.securityDepositInr.toLocaleString('en-IN')}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Truck className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                        {item.deliveryOption === 'delivery_available' ? 'Delivery Available' : 'Self Pickup'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="p-4 pt-0 flex items-center gap-2">
                  <button
                    type="button"
                    disabled={isRented}
                    onClick={() => {
                      if (!firebaseUser) {
                        onOpenAuth();
                        return;
                      }
                      setBookingItem(item);
                    }}
                    className={`flex-1 py-2.5 px-3 rounded-xl text-xs font-bold transition-colors ${
                      isRented
                        ? 'bg-slate-200 text-slate-500 cursor-not-allowed'
                        : 'bg-blue-600 hover:bg-blue-700 text-white'
                    }`}
                  >
                    {isRented ? 'Currently Rented' : 'Request to Rent'}
                  </button>
                  <a
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shrink-0"
                  >
                    <MessageCircle className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </a>
                  {(isAdmin || firebaseUser?.uid === item.ownerId) && (
                    <button
                      type="button"
                      onClick={async () => {
                        setError(null);
                        try {
                          await deleteRentalItemListing(item.itemId);
                          setNotice(`Deleted "${item.title}".`);
                        } catch (err) {
                          setError(formatFirebaseError(err, 'Unable to delete item.'));
                        }
                      }}
                      className="p-2.5 rounded-xl border border-rose-200 text-rose-600 hover:bg-rose-50 shrink-0"
                      title="Delete Item"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* ITEM BOOKING MODAL */}
      {bookingItem && (
        <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleBookItemSubmit}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-md w-full p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                Request Item Rental
              </h3>
              <button type="button" onClick={() => setBookingItem(null)} className="p-1 text-slate-500 dark:text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Item: <strong className="text-slate-900 dark:text-white">{bookingItem.title}</strong> · ₹{bookingItem.dailyRentInr}/day (Deposit ₹{bookingItem.securityDepositInr})
            </p>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  <Calendar className="w-3.5 h-3.5 inline mr-1" />
                  Start Date
                </label>
                <input
                  type="date"
                  required
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Days</label>
                <input
                  type="number"
                  min={1}
                  max={365}
                  required
                  value={durationDays}
                  onChange={(e) => setDurationDays(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 tabular-nums"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Message to Owner</label>
              <textarea
                rows={3}
                value={bookingMessage}
                onChange={(e) => setBookingMessage(e.target.value)}
                placeholder="Pickup time, purpose, or ID verification note..."
                className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
              />
            </div>
            <button
              type="submit"
              disabled={bookingBusy}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold disabled:opacity-60"
            >
              {bookingBusy ? 'Sending Request...' : 'Send Rental Request'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
