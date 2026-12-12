import React, { useState } from 'react';
import { Building2, CheckCircle2, EyeOff, Handshake, KeyRound, Lightbulb, Lock, Mail, MapPin, Phone, Send, ShieldCheck, Sparkles } from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLanguage } from '@/src/contexts/LanguageContext';
import { useSettings } from '@/src/contexts/SettingsContext';
import { createComplaint } from '@/src/services/firebase/firestoreService';
import { SeoHead } from '@/src/components/SEO/SeoHead';

export function ForOwnersPage({
  onPostProperty,
  onOpenAssisted,
}: {
  onPostProperty: () => void;
  onOpenAssisted?: () => void;
}) {
  const { plans, settings } = useSettings();
  const [highlightedPlanId, setHighlightedPlanId] = useState<string>(plans[2]?.planId || 'plan-standard');

  const brand = settings.brandName || 'RentMySpace';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-10">
      <SeoHead
        title={`List Property for Rent in Madhya Pradesh | ${brand}`}
        description={`Publish rooms, shops, houses, offices, and warehouses across MP on ${brand}. Start with Free plans, Top Boost, or Assisted Listing.`}
        path="/for-owners"
      />
      <div className="bg-[#0F1E36] text-white rounded-2xl p-8 sm:p-12">
        <p className="text-xs font-semibold uppercase tracking-wider text-amber-400 mb-2">For Property Owners in Madhya Pradesh</p>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold">List Rooms, Shops, Homes, Offices & Warehouses</h1>
        <p className="mt-3 text-slate-300 max-w-2xl text-sm sm:text-base">
          Reach verified tenants across Gwalior, Bhopal, Indore, Jabalpur, Ujjain, and every district of MP. Start with our Free Basic plan, add Top-of-Website Featured Boost (+₹{settings.topListingExtraChargeInr ?? 99}), or request Assisted Listing.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onPostProperty}
            className="px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-bold"
          >
            Post Your Property Now
          </button>
          {onOpenAssisted && (
            <button
              type="button"
              onClick={onOpenAssisted}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white text-sm font-semibold border border-white/20"
            >
              <Handshake className="w-4 h-4 text-amber-300" />
              Let Our Team List For You (₹{settings.assistedListingBaseFeeInr ?? 299})
            </button>
          )}
        </div>
      </div>

      <div>
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 mb-6">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
              5 Listing Subscription Plans (Free to Enterprise)
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
              Click any plan to compare. Top-of-Website Featured Boost (+₹{settings.topListingExtraChargeInr ?? 99}) can be added to any plan inside your Owner Dashboard.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {plans.map((plan) => {
            const selected = highlightedPlanId === plan.planId;
            const isFree = Boolean(plan.isFree || plan.priceInr === 0);
            return (
              <div
                key={plan.planId}
                onClick={() => setHighlightedPlanId(plan.planId)}
                className={`cursor-pointer bg-white dark:bg-slate-900 rounded-2xl border p-5 flex flex-col justify-between transition-all ${
                  selected
                    ? 'scale-[1.03] ring-2 ring-blue-600 border-blue-600 bg-blue-50/40 dark:bg-blue-950/30 shadow-lg z-10'
                    : 'border-slate-200 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-500'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        isFree ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {isFree ? 'Free Plan' : 'Paid Plan'}
                    </span>
                    {selected && (
                      <span className="px-2 py-0.5 rounded bg-blue-600 text-white text-[10px] font-bold">
                        Selected
                      </span>
                    )}
                  </div>
                  <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">{plan.name}</h3>
                  <p className="mt-2 text-2xl font-extrabold text-blue-600 dark:text-blue-400 tabular-nums">
                    ₹{plan.priceInr}
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400 ml-1">/ {plan.durationDays}d</span>
                  </p>
                  <p className="mt-2.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{plan.description}</p>
                  <ul className="mt-4 space-y-1.5 text-[11px] text-slate-700 dark:text-slate-300">
                    <li className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      Up to {plan.maxImages} photos
                    </li>
                    <li className="flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      Optional Top Boost (+₹{settings.topListingExtraChargeInr ?? 99})
                    </li>
                    <li className="flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      Available / Rented 1-click toggle
                    </li>
                  </ul>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onPostProperty();
                  }}
                  className={`mt-5 w-full py-2 px-3 rounded-xl text-xs font-semibold transition-colors ${
                    selected
                      ? 'bg-blue-600 text-white hover:bg-blue-700'
                      : 'bg-slate-900 dark:bg-slate-800 text-white hover:bg-blue-600'
                  }`}
                >
                  Choose {plan.name}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

export function PrivacyPage() {
  const { lang } = useLanguage();
  const { settings } = useSettings();

  const brand = settings.brandName || 'RentMySpace';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <SeoHead
        title={`Privacy Policy & Owner Contact Protection | ${brand}`}
        description={`Learn how ${brand} protects owner phone numbers, personal data, and Razorpay payments with strict role-based security across Madhya Pradesh.`}
        path="/privacy"
      />
      <div className="bg-[#0B2447] text-white rounded-2xl p-8">
        <p className="text-xs font-bold uppercase tracking-wider text-amber-400 flex items-center gap-1.5">
          <ShieldCheck className="w-4 h-4" />
          {lang === 'hi' ? 'डेटा सुरक्षा और गोपनीयता जानकारी' : 'Data Protection & User Privacy'}
        </p>
        <h1 className="font-display text-3xl font-extrabold mt-2">
          {lang === 'hi'
            ? `${settings.brandName || 'RentMySpace'} प्राइवेसी पॉलिसी और सुरक्षा जानकारी`
            : `${settings.brandName || 'RentMySpace'} Privacy Policy & Safety Standards`}
        </h1>
        <p className="mt-2 text-sm text-slate-300">
          {lang === 'hi'
            ? 'मालिकों और किरायेदारों के व्यक्तिगत नंबर, ईमेल और पेमेंट पूरी तरह सुरक्षित और गोपनीय रखे जाते हैं।'
            : 'How we protect owner phone numbers, tenant personal data, payment receipts, and property listings across Madhya Pradesh.'}
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-2.5">
          <Lock className="w-6 h-6 text-blue-600 dark:text-blue-400" />
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {lang === 'hi' ? '1. मालिक के नंबर की सुरक्षा (Masked Contact)' : '1. Private & Masked Owner Contacts'}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            {lang === 'hi'
              ? 'प्रॉपर्टी मालिक का मोबाइल और WhatsApp नंबर पब्लिक लिस्टिंग में छिपा (Masked) रहता है। केवल वही किरायेदार नंबर देख सकता है जिसने पेड कॉन्टैक्ट अनलॉक पूरा किया हो।'
              : 'Owner phone numbers and emails are stored inside strict server-protected private collections. Public property pages mask owner numbers unless a tenant completes verified Contact Unlock.'}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-2.5">
          <EyeOff className="w-6 h-6 text-blue-600 dark:text-blue-400" />
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {lang === 'hi' ? '2. डेटा का किसी तीसरे पक्ष को न बेचना' : '2. Zero Third-Party Data Selling'}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            {lang === 'hi'
              ? 'हम आपका मोबाइल नंबर या ईमेल किसी ब्रोकर या विज्ञापन कंपनी को नहीं बेचते। चैट और बुकिंग अनुरोध केवल मालिक और किरायेदार के बीच होते हैं।'
              : 'RentMySpace never sells or shares your phone number, address, or booking history with external brokers or ad networks. In-app messages remain private between participants.'}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-2.5">
          <ShieldCheck className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {lang === 'hi' ? '3. Razorpay सत्यापित पेमेंट सुरक्षा' : '3. Razorpay Verified Payments'}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            {lang === 'hi'
              ? 'सभी प्लान पेमेंट, टॉप बूस्ट और कॉन्टैक्ट अनलॉक शुल्क सर्वर-साइड HMAC सिग्नेचर वेरिफिकेशन के साथ प्रोसेस होते हैं। हम कोई कार्ड या UPI पिन स्टोर नहीं करते।'
              : 'All subscription, Top Boost, and Contact Unlock payments are processed securely via Razorpay with server-side HMAC signature verification. Card/UPI credentials never touch our database.'}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-2.5">
          <Handshake className="w-6 h-6 text-amber-500" />
          <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
            {lang === 'hi' ? '4. असिस्टेड लिस्टिंग और अकाउंट कंट्रोल' : '4. Assisted Listing & User Control'}
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            {lang === 'hi'
              ? 'यदि हमारी टीम मालिक के कहने पर प्रॉपर्टी लिस्ट करती है, तो उसकी सेवा शुल्क रसीद रिकॉर्ड होती है। मालिक कभी भी अपनी प्रॉपर्टी Available या Currently Rented कर सकते हैं।'
              : 'When our team assists an owner with listing, collected service fees are transparently logged. Owners retain full control to edit rent, update occupancy (Available / Rented), or delete listings.'}
          </p>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 text-sm text-slate-700 dark:text-slate-300 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="font-bold text-slate-900 dark:text-white">Privacy & Account Data Requests</p>
          <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
            Contact our Madhya Pradesh Privacy Desk at {settings.supportEmail} or {settings.supportPhone}.
          </p>
        </div>
        <span className="px-3 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-xs font-bold text-emerald-700 dark:text-emerald-300 whitespace-nowrap">
          Role-Based Firestore Security Active
        </span>
      </div>
    </div>
  );
}

export function ForTenantsPage({ onBrowse }: { onBrowse: () => void }) {
  const { settings } = useSettings();
  const brand = settings.brandName || 'RentMySpace';

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      <SeoHead
        title={`Find Verified Rentals Without Brokers in MP | ${brand}`}
        description={`Search rooms, PG/hostels, shops, houses, flats, and offices across 50+ districts of Madhya Pradesh with live availability on ${brand}.`}
        path="/for-tenants"
      />
      <div className="bg-blue-600 text-white rounded-2xl p-8 sm:p-12">
        <p className="text-xs font-semibold uppercase tracking-wider text-amber-300 mb-2">For Tenants</p>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold">Find Verified Rental Spaces Without Broker Clutter</h1>
        <p className="mt-3 text-blue-100 max-w-2xl text-sm sm:text-base">
          Browse rooms, PG/hostels, shops, independent houses, flats, offices, and godowns across Madhya Pradesh with live Available/Rented status and optional direct owner contact unlock.
        </p>
        <button
          type="button"
          onClick={onBrowse}
          className="mt-6 px-6 py-3 rounded-xl bg-white text-blue-700 text-sm font-bold hover:bg-blue-50"
        >
          Browse Active Listings
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6">
          <KeyRound className="w-6 h-6 text-blue-600 dark:text-blue-400 mb-3" />
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">Advanced MP Filters</h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5">Search by district, city, locality, monthly rent range, availability (Available vs Rented), and move-in date.</p>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6">
          <ShieldCheck className="w-6 h-6 text-blue-600 dark:text-blue-400 mb-3" />
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">Admin-Reviewed Spaces</h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5">Every public property passes platform moderation before appearing in public search results.</p>
        </div>
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6">
          <Building2 className="w-6 h-6 text-blue-600 dark:text-blue-400 mb-3" />
          <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">Direct Contact & Bookings</h3>
          <p className="text-sm text-slate-600 dark:text-slate-400 mt-1.5">Send booking requests, chat in real time, or unlock verified owner phone & WhatsApp directly.</p>
        </div>
      </div>
    </div>
  );
}

export function AboutPage() {
  const { settings } = useSettings();
  const brand = settings.brandName || 'RentMySpace';
  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 py-12 space-y-6">
      <SeoHead
        title={`About ${brand} – Madhya Pradesh Rental Portal`}
        description={`${brand} connects property owners, item lenders, and tenants directly across Gwalior, Bhopal, Indore, Jabalpur, and all of Madhya Pradesh.`}
        path="/about"
      />
      <h1 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white">
        About {settings.brandName || 'RentMySpace'}
      </h1>
      <p className="text-base text-slate-700 dark:text-slate-300 leading-relaxed">
        {settings.brandName || 'RentMySpace'} is a full-stack digital rental marketplace dedicated to Madhya Pradesh—connecting property owners and tenants across Gwalior, Bhopal, Indore, Jabalpur, Ujjain, Sagar, Rewa, Morena, Shivpuri, and all surrounding districts.
      </p>
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4 text-sm text-slate-700 dark:text-slate-300">
        <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">Platform Standards & Privacy</h2>
        <p>
          All property listings require owner authentication and administrative review before going live. Owner contact information is protected using strict role-based security rules, and listing or contact unlock payments are processed through server-verified Razorpay orders.
        </p>
      </div>
    </div>
  );
}

export function ContactPage({
  onOpenAuth,
  onOpenSuggestion,
}: {
  onOpenAuth: () => void;
  onOpenSuggestion?: () => void;
}) {
  const { firebaseUser, profile } = useAuth();
  const { lang } = useLanguage();
  const { settings } = useSettings();
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser || !profile) {
      onOpenAuth();
      return;
    }
    setSubmitting(true);
    setStatusMsg(null);
    try {
      await createComplaint({
        userId: firebaseUser.uid,
        userName: profile.displayName,
        subject,
        description,
      });
      setSubject('');
      setDescription('');
      setStatusMsg('Your support ticket has been logged. Admins will review it shortly.');
    } catch (err) {
      setStatusMsg(err instanceof Error ? err.message : 'Unable to submit request.');
    } finally {
      setSubmitting(false);
    }
  };

  const brand = settings.brandName || 'RentMySpace';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-12 gap-8">
      <SeoHead
        title={`Contact Support & Help Desk | ${brand} MP`}
        description={`Need help listing or booking a property or rental item in Madhya Pradesh? Contact ${brand} support via WhatsApp, email, or submit a ticket.`}
        path="/contact"
      />
      <div className="md:col-span-5 space-y-4">
        <h1 className="font-display text-3xl font-extrabold text-slate-900 dark:text-white">Contact & Support</h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Need help with a listing, booking, or subscription payment? Reach our Madhya Pradesh support desk or submit a ticket.
        </p>
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-5 space-y-3 text-sm">
          <p className="flex items-center gap-2.5 text-slate-800 dark:text-slate-200">
            <Mail className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>{settings.supportEmail}</span>
          </p>
          <p className="flex items-center gap-2.5 text-slate-800 dark:text-slate-200">
            <Phone className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>{settings.supportPhone}</span>
          </p>
          <p className="flex items-center gap-2.5 text-slate-800 dark:text-slate-200">
            <MapPin className="w-4 h-4 text-blue-600 dark:text-blue-400" />
            <span>{settings.cityFocus || 'Madhya Pradesh'}, India</span>
          </p>
        </div>
        {onOpenSuggestion && (
          <div className="bg-amber-50/90 dark:bg-amber-950/30 rounded-xl border border-amber-200 dark:border-amber-800/70 p-5 space-y-2.5">
            <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-bold text-sm">
              <Lightbulb className="w-4 h-4 shrink-0" />
              <span>{lang === 'hi' ? 'सुझाव या सलाह देना चाहते हैं?' : 'Want to Share Advice or Feedback?'}</span>
            </div>
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              {lang === 'hi'
                ? 'रेंटल सेवा, मैप या नए फीचर के लिए अपना सुझाव सीधे सुझाव बॉक्स में भेजें।'
                : 'Have an idea to improve searching, booking, or listing? Send it directly through our Suggestion Box.'}
            </p>
            <button
              type="button"
              onClick={onOpenSuggestion}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold transition-colors"
            >
              <Lightbulb className="w-3.5 h-3.5" />
              <span>{lang === 'hi' ? 'सुझाव बॉक्स खोलें' : 'Open Suggestion Box'}</span>
            </button>
          </div>
        )}
      </div>

      <div className="md:col-span-7">
        <form onSubmit={handleSubmit} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4">
          <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">Submit Support Request / Complaint</h2>
          {statusMsg && (
            <div className="p-3 rounded-lg bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-xs font-medium text-blue-800 dark:text-blue-200">
              {statusMsg}
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Subject</label>
            <input
              type="text"
              required
              minLength={3}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Listing verification, booking issue, or billing question"
              className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Details</label>
            <textarea
              rows={4}
              required
              minLength={10}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe your request clearly..."
              className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors"
          >
            <Send className="w-4 h-4" />
            {firebaseUser ? (submitting ? 'Submitting...' : 'Submit Ticket') : 'Sign In to Submit Ticket'}
          </button>
        </form>
      </div>
    </div>
  );
}
