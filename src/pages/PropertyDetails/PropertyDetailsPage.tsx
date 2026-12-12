import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bath,
  BedDouble,
  Calendar,
  Car,
  CheckCircle2,
  Clock,
  Heart,
  Lock,
  MapPin,
  Maximize2,
  MessageSquare,
  Phone,
  Send,
  Shield,
  Sparkles,
  Star,
  Unlock,
  User,
} from 'lucide-react';
import { ContactUnlock, Property, PropertyContact, Review } from '@/src/types';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLanguage } from '@/src/contexts/LanguageContext';
import { useSettings } from '@/src/contexts/SettingsContext';
import {
  createBookingRequest,
  createEnquiry,
  getOrCreateConversation,
  getUnlockedPropertyContact,
  recordRecentlyViewed,
  subscribePropertyReviews,
  subscribeTenantContactUnlocks,
  submitPropertyReview,
} from '@/src/services/firebase/firestoreService';
import { startContactUnlockCheckout } from '@/src/services/payments/razorpayService';
import { PropertyGallery } from '@/src/components/PropertyGallery/PropertyGallery';
import { PropertyCard } from '@/src/components/PropertyCard/PropertyCard';
import { RentalAvailabilityMap } from '@/src/components/RentalMap/RentalAvailabilityMap';
import { SeoHead } from '@/src/components/SEO/SeoHead';
import { formatShortDate, getAvailabilityMeta } from '@/src/utils/availability';

interface PropertyDetailsPageProps {
  property: Property;
  allActiveProperties: Property[];
  isFavourite: boolean;
  onToggleFavourite: (propertyId: string) => void;
  onBack: () => void;
  onOpenAuth: () => void;
  onOpenMessages: (conversationId: string) => void;
  onViewProperty: (propertyId: string) => void;
  onOpenCityMap?: (district: string) => void;
}

export function PropertyDetailsPage({
  property,
  allActiveProperties,
  isFavourite,
  onToggleFavourite,
  onBack,
  onOpenAuth,
  onOpenMessages,
  onViewProperty,
  onOpenCityMap,
}: PropertyDetailsPageProps) {
  const { firebaseUser, profile, privateInfo, isAdmin } = useAuth();
  const { lang } = useLanguage();
  const { settings } = useSettings();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [contactUnlocks, setContactUnlocks] = useState<ContactUnlock[]>([]);
  const [revealedContact, setRevealedContact] = useState<PropertyContact | null>(null);
  const [unlockingContact, setUnlockingContact] = useState(false);

  // Booking modal state
  const [moveInDate, setMoveInDate] = useState(
    property.vacatingDate || property.availableFrom || new Date().toISOString().slice(0, 10)
  );
  const [durationMonths, setDurationMonths] = useState(11);
  const [bookingMessage, setBookingMessage] = useState('');
  const [bookingSaving, setBookingSaving] = useState(false);

  // Enquiry state
  const [enquirySubject, setEnquirySubject] = useState(`Enquiry for ${property.title}`);
  const [enquiryMessage, setEnquiryMessage] = useState('');
  const [enquirySaving, setEnquirySaving] = useState(false);

  // Review state
  const [rating, setRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSaving, setReviewSaving] = useState(false);

  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const availMeta = getAvailabilityMeta(property, lang);
  const isRented = availMeta.state === 'rented';
  const isVacatingSoon = availMeta.state === 'vacating_soon';

  const nearbyMapProperties = useMemo(() => {
    const sameDistrict = allActiveProperties.filter(
      (p) => p.propertyId === property.propertyId || p.district === property.district
    );
    if (!sameDistrict.some((p) => p.propertyId === property.propertyId)) {
      return [property, ...sameDistrict];
    }
    return sameDistrict;
  }, [allActiveProperties, property]);
  const contactUnlockFee = Number(settings.contactUnlockFeeInr ?? 49);
  const hasUnlocked = Boolean(
    firebaseUser &&
      (firebaseUser.uid === property.ownerId ||
        isAdmin ||
        contactUnlocks.some((u) => u.propertyId === property.propertyId))
  );

  useEffect(() => {
    const unsub = subscribePropertyReviews(property.propertyId, setReviews);
    if (firebaseUser) {
      recordRecentlyViewed(firebaseUser.uid, property.propertyId);
    }
    return unsub;
  }, [property.propertyId, firebaseUser]);

  useEffect(() => {
    if (!firebaseUser) {
      setContactUnlocks([]);
      return;
    }
    return subscribeTenantContactUnlocks(firebaseUser.uid, setContactUnlocks);
  }, [firebaseUser]);

  useEffect(() => {
    if (!hasUnlocked) {
      setRevealedContact(null);
      return;
    }
    getUnlockedPropertyContact(property.propertyId).then(setRevealedContact);
  }, [hasUnlocked, property.propertyId]);

  const similarProperties = allActiveProperties
    .filter((p) => p.propertyId !== property.propertyId && (p.category === property.category || p.district === property.district))
    .slice(0, 3);

  const handleBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !profile) {
      onOpenAuth();
      return;
    }
    setBookingSaving(true);
    setFeedback(null);
    try {
      await createBookingRequest({
        property,
        tenantId: firebaseUser.uid,
        tenantName: profile.displayName,
        moveInDate,
        durationMonths,
        message: bookingMessage,
      });
      setBookingMessage('');
      setFeedback({ type: 'ok', text: 'Booking request sent! Track status in your Tenant Dashboard.' });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Failed to send booking request.' });
    } finally {
      setBookingSaving(false);
    }
  };

  const handleEnquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !profile) {
      onOpenAuth();
      return;
    }
    if (enquiryMessage.trim().length < 5) {
      setFeedback({ type: 'err', text: 'Please enter at least 5 characters for your enquiry.' });
      return;
    }
    setEnquirySaving(true);
    setFeedback(null);
    try {
      await createEnquiry({
        property,
        tenantId: firebaseUser.uid,
        tenantName: profile.displayName,
        subject: enquirySubject,
        message: enquiryMessage,
      });
      setEnquiryMessage('');
      setFeedback({ type: 'ok', text: 'Enquiry sent to the property owner.' });
    } catch (err) {
      setFeedback({ type: 'err', text: err instanceof Error ? err.message : 'Failed to send enquiry.' });
    } finally {
      setEnquirySaving(false);
    }
  };

  const handleStartChat = async () => {
    if (!firebaseUser || !profile) {
      onOpenAuth();
      return;
    }
    const conv = await getOrCreateConversation({
      property,
      tenantId: firebaseUser.uid,
      tenantName: profile.displayName,
    });
    onOpenMessages(conv.conversationId);
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !profile) {
      onOpenAuth();
      return;
    }
    if (reviewComment.trim().length < 3) return;
    setReviewSaving(true);
    try {
      await submitPropertyReview({
        propertyId: property.propertyId,
        tenantId: firebaseUser.uid,
        tenantName: profile.displayName,
        rating,
        comment: reviewComment.trim(),
      });
      setReviewComment('');
    } finally {
      setReviewSaving(false);
    }
  };

  const handleUnlockContact = async () => {
    if (!firebaseUser || !profile) {
      onOpenAuth();
      return;
    }
    setUnlockingContact(true);
    setFeedback(null);
    try {
      const res = await startContactUnlockCheckout({
        tenantId: firebaseUser.uid,
        tenantName: profile.displayName,
        tenantEmail: privateInfo?.email || firebaseUser.email || '',
        tenantPhone: privateInfo?.phone,
        propertyId: property.propertyId,
        propertyTitle: property.title,
        ownerId: property.ownerId,
        feeInr: contactUnlockFee,
        brandName: settings.brandName || 'RentMySpace',
      });
      setFeedback({ type: res.ok ? 'ok' : 'err', text: res.message });
      if (res.ok) {
        const contact = await getUnlockedPropertyContact(property.propertyId);
        setRevealedContact(contact);
      }
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Unable to start contact unlock payment.',
      });
    } finally {
      setUnlockingContact(false);
    }
  };

  const brand = settings.brandName || 'RentMySpace';
  const propLocation = [property.locality, property.city, property.district].filter(Boolean).join(', ');
  const propTitle = `${property.title} in ${property.city || property.district} – ₹${property.monthlyRent.toLocaleString('en-IN')}/mo | ${brand}`;
  const rawDesc =
    property.description?.trim() ||
    `${property.propertyType} for rent in ${propLocation}, Madhya Pradesh at ₹${property.monthlyRent.toLocaleString('en-IN')}/month.`;
  const propDesc =
    rawDesc.length > 158 ? `${rawDesc.slice(0, 155).trim()}...` : rawDesc;
  const propOgImage = property.coverImageUrl || property.galleryUrls?.[0] || '';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      <SeoHead
        title={propTitle}
        description={propDesc}
        ogType="product"
        imageUrl={propOgImage}
        path={`/property/${property.propertyId}`}
        structuredData={{
          '@context': 'https://schema.org',
          '@type': 'RealEstateListing',
          name: property.title,
          description: propDesc,
          image: propOgImage || undefined,
          address: {
            '@type': 'PostalAddress',
            addressLocality: property.city || property.district,
            addressRegion: 'Madhya Pradesh',
            addressCountry: 'IN',
          },
          offers: {
            '@type': 'Offer',
            price: String(property.monthlyRent),
            priceCurrency: 'INR',
            availability: isRented
              ? 'https://schema.org/OutOfStock'
              : 'https://schema.org/InStock',
          },
        }}
      />
      <div className="flex items-center justify-between gap-4 mb-6">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Listings
        </button>

        <button
          type="button"
          onClick={() => onToggleFavourite(property.propertyId)}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg border text-xs font-semibold transition-all active:scale-95 ${
            isFavourite
              ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800'
          }`}
        >
          <Heart className={`w-4 h-4 ${isFavourite ? 'fill-current' : ''}`} />
          {isFavourite ? 'Saved in Favourites' : 'Save Property'}
        </button>
      </div>

      {feedback && (
        <div
          className={`mb-6 p-4 rounded-xl border text-sm font-medium ${
            feedback.type === 'ok'
              ? 'bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200'
              : 'bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200'
          }`}
        >
          {feedback.text}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Main Content */}
        <div className="lg:col-span-8 space-y-6">
          <PropertyGallery
            images={property.galleryUrls?.length ? property.galleryUrls : property.coverImageUrl ? [property.coverImageUrl] : []}
            title={property.title}
            category={property.category}
          />

          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mb-2">
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded font-bold ${availMeta.badgeClass}`}
              >
                {availMeta.state === 'available' && <CheckCircle2 className="w-3.5 h-3.5" />}
                {availMeta.state === 'vacating_soon' && <Clock className="w-3.5 h-3.5" />}
                {availMeta.state === 'rented' && <Lock className="w-3.5 h-3.5" />}
                <span>{availMeta.label}</span>
              </span>
              {property.isFeaturedTop && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded bg-amber-400 text-slate-950 font-extrabold">
                  <Sparkles className="w-3 h-3" />
                  Top Featured
                </span>
              )}
              <span className="capitalize font-medium text-blue-600 dark:text-blue-400">
                {property.category.replace('_', ' / ')} · {property.propertyType}
              </span>
              {property.verifiedBadge && (
                <>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-semibold">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Admin Verified
                  </span>
                </>
              )}
              <span>·</span>
              <span>Preferred: {property.preferredTenant}</span>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">
              {property.title}
            </h1>

            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400 flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
              <span>
                {property.fullAddress}, {property.locality}, {property.city}, {property.district}, {property.state} - {property.pinCode}
              </span>
            </p>

            {/* Key Specifications */}
            <div className="mt-6 grid grid-cols-2 sm:grid-cols-4 gap-4 py-4 border-y border-slate-100 dark:border-slate-800 text-sm">
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Area</p>
                <p className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5 mt-0.5 tabular-nums">
                  <Maximize2 className="w-4 h-4 text-slate-400" />
                  {property.areaSqFt} Sq.Ft.
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Bedrooms / Baths</p>
                <p className="font-bold text-slate-900 dark:text-white flex items-center gap-2 mt-0.5 tabular-nums">
                  <span className="inline-flex items-center gap-1"><BedDouble className="w-4 h-4 text-slate-400" />{property.bedrooms}</span>
                  <span className="inline-flex items-center gap-1"><Bath className="w-4 h-4 text-slate-400" />{property.bathrooms}</span>
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Furnishing & Parking</p>
                <p className="font-bold text-slate-900 dark:text-white capitalize mt-0.5 flex items-center gap-1.5">
                  <Car className="w-4 h-4 text-slate-400" />
                  {property.furnishing.replace('_', ' ')}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500 dark:text-slate-400">Available From</p>
                <p className="font-bold text-slate-900 dark:text-white mt-0.5 flex items-center gap-1.5 tabular-nums">
                  <Calendar className="w-4 h-4 text-slate-400" />
                  {property.availableFrom}
                </p>
              </div>
            </div>

            <div className="mt-5">
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-2">Description</h2>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {property.description}
              </p>
            </div>

            {property.facilities?.length > 0 && (
              <div className="mt-6 pt-5 border-t border-slate-100 dark:border-slate-800">
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white mb-3">Amenities & Facilities</h2>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {property.facilities.map((fac) => (
                    <div key={fac} className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      <span>{fac}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Location & Nearby Availability Map */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span>
                    {lang === 'hi'
                      ? `${property.city} में लोकेशन और आस-पास की उपलब्धता`
                      : `Location & Nearby Space Availability in ${property.city || property.district}`}
                  </span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  {lang === 'hi'
                    ? 'देखें कि इस एरिया में कौन सी प्रॉपर्टी खाली है, जल्द खाली होने वाली है या बुक है'
                    : 'Check this space and nearby rooms, homes & shops in the same city with live occupancy indicators.'}
                </p>
              </div>
              {onOpenCityMap && (
                <button
                  type="button"
                  onClick={() => onOpenCityMap(property.district)}
                  className="px-3 py-1.5 rounded-lg bg-blue-50 dark:bg-blue-950/60 hover:bg-blue-100 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 text-xs font-bold border border-blue-200 dark:border-blue-800 transition-colors"
                >
                  {lang === 'hi' ? `पूरा ${property.district} मैप खोलें` : `Open Full ${property.district} Map`}
                </button>
              )}
            </div>
            <RentalAvailabilityMap
              properties={nearbyMapProperties}
              selectedPropertyId={property.propertyId}
              activeDistrict={property.district}
              compact={true}
              heightClass="h-[340px]"
              onSelectProperty={(p) => {
                if (p && p.propertyId !== property.propertyId) {
                  onViewProperty(p.propertyId);
                }
              }}
              onViewProperty={onViewProperty}
            />
          </div>

          {/* Reviews Section */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
            <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white mb-4">
              Tenant Reviews ({reviews.length})
            </h2>
            {reviews.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-4">No reviews yet for this property.</p>
            ) : (
              <div className="space-y-3 mb-6">
                {reviews.map((rev) => (
                  <div key={rev.reviewId} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-100 dark:border-slate-700">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-bold text-slate-900 dark:text-white">{rev.tenantName}</span>
                      <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-bold tabular-nums">
                        <Star className="w-3.5 h-3.5 fill-current" />
                        {rev.rating}/5
                      </span>
                    </div>
                    <p className="text-sm text-slate-700 dark:text-slate-300">{rev.comment}</p>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={handleReviewSubmit} className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-3">
              <div className="flex items-center gap-3">
                <label className="text-xs font-semibold text-slate-700 dark:text-slate-300">Rating:</label>
                <select
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>{n} Stars</option>
                  ))}
                </select>
              </div>
              <textarea
                rows={2}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share your feedback about this property..."
                className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <button
                type="submit"
                disabled={reviewSaving}
                className="px-4 py-2 rounded-lg bg-slate-900 dark:bg-blue-600 text-white text-xs font-semibold hover:bg-slate-800 dark:hover:bg-blue-500 transition-colors"
              >
                {reviewSaving ? 'Posting...' : 'Post Review'}
              </button>
            </form>
          </div>
        </div>

        {/* Right Sidebar: Pricing, Direct Contact Unlock, Booking, Enquiry */}
        <div className="lg:col-span-4 space-y-5 lg:sticky lg:top-20">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">Monthly Rent</p>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-xs font-bold ${availMeta.badgeClass}`}
              >
                {availMeta.state === 'available' && <CheckCircle2 className="w-3 h-3" />}
                {availMeta.state === 'vacating_soon' && <Clock className="w-3 h-3" />}
                {availMeta.state === 'rented' && <Lock className="w-3 h-3" />}
                <span>{availMeta.label}</span>
              </span>
            </div>
            <p className="text-3xl font-extrabold text-blue-600 dark:text-blue-400 tabular-nums mt-0.5">
              ₹{Number(property.monthlyRent).toLocaleString('en-IN')}
              <span className="text-sm font-medium text-slate-500 dark:text-slate-400 ml-1">/ Month</span>
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 tabular-nums">
              Security Deposit: ₹{Number(property.securityDeposit).toLocaleString('en-IN')}
            </p>

            <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 flex items-center justify-center">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-sm font-bold text-slate-900 dark:text-white">{property.ownerName}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                    <Shield className="w-3 h-3 text-emerald-600 dark:text-emerald-400" />
                    Privacy Protected Contact
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleStartChat}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-semibold hover:bg-blue-100 dark:hover:bg-blue-900/60 transition-colors"
              >
                <MessageSquare className="w-3.5 h-3.5" />
                Chat
              </button>
            </div>

            {/* Direct Owner Phone / WhatsApp Unlock Card */}
            <div className="mt-4 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  {hasUnlocked ? (
                    <Unlock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Lock className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  )}
                  Direct Owner Contact
                </span>
                {!hasUnlocked && (
                  <span className="text-xs font-extrabold text-blue-600 dark:text-blue-400 tabular-nums">
                    ₹{contactUnlockFee} Unlock
                  </span>
                )}
              </div>

              {hasUnlocked ? (
                revealedContact ? (
                  <div className="space-y-2 text-xs">
                    <p className="font-mono font-bold text-sm text-emerald-700 dark:text-emerald-400">
                      {revealedContact.phone}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <a
                        href={`tel:${revealedContact.phone}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        Call Owner
                      </a>
                      <a
                        href={`https://wa.me/${(revealedContact.whatsappNumber || revealedContact.phone).replace(/[^0-9]/g, '')}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-slate-700 text-white font-semibold hover:bg-slate-800"
                      >
                        WhatsApp
                      </a>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-slate-600 dark:text-slate-400">
                    Contact unlocked for your account. Owner phone was not uploaded on this listing yet — use Chat or Enquiry below.
                  </p>
                )
              ) : (
                <div className="space-y-2">
                  <p className="font-mono text-xs text-slate-500 dark:text-slate-400">+91 XXXXXX •••• (Hidden for privacy)</p>
                  <button
                    type="button"
                    disabled={unlockingContact}
                    onClick={handleUnlockContact}
                    className="w-full py-2 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold transition-colors disabled:opacity-60"
                  >
                    {unlockingContact
                      ? 'Opening Razorpay...'
                      : `Pay ₹${contactUnlockFee} & Unlock Owner Number`}
                  </button>
                </div>
              )}
            </div>

            {/* Request Booking Form */}
            <form onSubmit={handleBooking} className="mt-5 pt-5 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">Request Booking</h3>
              {isRented ? (
                <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-900 dark:text-rose-200 font-medium">
                  This property is currently marked <strong>Booked / Rented</strong> by the owner. New booking requests are paused until the owner switches it to Vacating Soon or Available.
                </div>
              ) : (
                <>
                  {isVacatingSoon && (
                    <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-800 text-xs text-amber-950 dark:text-amber-200 font-medium flex items-start gap-2">
                      <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                      <span>
                        <strong>Vacating Soon{property.vacatingDate ? ` (${formatShortDate(property.vacatingDate, lang)})` : ''}:</strong> You can pre-book this space now for move-in once it becomes vacant.
                      </span>
                    </div>
                  )}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">Move-In Date</label>
                      <input
                        type="date"
                        required
                        value={moveInDate}
                        onChange={(e) => setMoveInDate(e.target.value)}
                        className="w-full px-2.5 py-2 text-xs border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-slate-600 dark:text-slate-400 mb-1">Months</label>
                      <input
                        type="number"
                        min={1}
                        max={120}
                        required
                        value={durationMonths}
                        onChange={(e) => setDurationMonths(Number(e.target.value))}
                        className="w-full px-2.5 py-2 text-xs border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 tabular-nums"
                      />
                    </div>
                  </div>
                  <textarea
                    rows={2}
                    value={bookingMessage}
                    onChange={(e) => setBookingMessage(e.target.value)}
                    placeholder="Introduce yourself or mention occupancy details..."
                    className="w-full px-3 py-2 text-xs border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                  />
                  <button
                    type="submit"
                    disabled={bookingSaving}
                    className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
                  >
                    {bookingSaving ? 'Submitting Request...' : 'Send Booking Request'}
                  </button>
                </>
              )}
            </form>
          </div>

          {/* Send Enquiry Form */}
          <form onSubmit={handleEnquiry} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-3">
            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">Send Quick Enquiry</h3>
            <input
              type="text"
              required
              value={enquirySubject}
              onChange={(e) => setEnquirySubject(e.target.value)}
              placeholder="Subject"
              className="w-full px-3 py-2 text-xs border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
            />
            <textarea
              rows={3}
              required
              value={enquiryMessage}
              onChange={(e) => setEnquiryMessage(e.target.value)}
              placeholder="Ask about utilities, visit timings, or lease terms..."
              className="w-full px-3 py-2 text-xs border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
            />
            <button
              type="submit"
              disabled={enquirySaving}
              className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-blue-600 text-white text-xs font-semibold transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              {enquirySaving ? 'Sending...' : 'Send Enquiry'}
            </button>
          </form>
        </div>
      </div>

      {similarProperties.length > 0 && (
        <section className="mt-14 pt-8 border-t border-slate-200 dark:border-slate-800">
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white mb-6">Similar Spaces Nearby</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {similarProperties.map((prop) => (
              <PropertyCard
                key={prop.propertyId}
                property={prop}
                onViewDetails={onViewProperty}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
