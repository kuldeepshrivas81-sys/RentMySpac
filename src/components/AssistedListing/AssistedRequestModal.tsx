import React, { useState } from 'react';
import { CheckCircle2, Handshake, ShieldCheck, X } from 'lucide-react';
import { PropertyCategorySlug } from '@/src/types';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLanguage } from '@/src/contexts/LanguageContext';
import { useSettings } from '@/src/contexts/SettingsContext';
import { MP_DISTRICTS } from '@/src/data/mpLocations';
import { createAssistedListingRequest } from '@/src/services/firebase/firestoreService';
import { formatFirebaseError } from '@/src/services/firebase/errors';

interface AssistedRequestModalProps {
  open: boolean;
  onClose: () => void;
  onOpenAuth: () => void;
}

export function AssistedRequestModal({ open, onClose, onOpenAuth }: AssistedRequestModalProps) {
  const { firebaseUser, profile, privateInfo } = useAuth();
  const { lang } = useLanguage();
  const { categories, settings } = useSettings();

  const [ownerName, setOwnerName] = useState(profile?.displayName || '');
  const [ownerPhone, setOwnerPhone] = useState(privateInfo?.phone || '');
  const [category, setCategory] = useState<PropertyCategorySlug>('rooms');
  const [district, setDistrict] = useState(profile?.district || 'Gwalior');
  const [city, setCity] = useState(profile?.city || 'Gwalior');
  const [locality, setLocality] = useState('');
  const [expectedRentInr, setExpectedRentInr] = useState('5000');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const quotedFee = Number(settings.assistedListingBaseFeeInr ?? 299);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firebaseUser) {
      onOpenAuth();
      return;
    }
    if (!/^[0-9+\-\s]{6,20}$/.test(ownerPhone.trim())) {
      setError('Please enter a valid mobile number so our team can call you.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const id = await createAssistedListingRequest({
        requesterUid: firebaseUser.uid,
        ownerName: ownerName.trim() || profile?.displayName || 'Property Owner',
        ownerPhone: ownerPhone.trim(),
        category,
        district,
        city: city.trim() || district,
        locality: locality.trim(),
        expectedRentInr: Number(expectedRentInr) || 0,
        notes: notes.trim(),
        quotedFeeInr: quotedFee,
      });
      setSubmittedId(id);
    } catch (err) {
      setError(formatFirebaseError(err, 'Unable to submit request.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-lg w-full shadow-2xl overflow-hidden my-8">
        <div className="px-6 py-4 bg-[#0B2447] text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Handshake className="w-5 h-5 text-amber-400 shrink-0" />
            <div>
              <h2 className="font-display text-base font-bold">
                {lang === 'hi' ? 'टीम द्वारा प्रॉपर्टी लिस्ट करवाएं' : 'Assisted On-Behalf Property Listing'}
              </h2>
              <p className="text-[11px] text-slate-300">
                {lang === 'hi'
                  ? 'खुद फॉर्म नहीं भर पा रहे? हमारी टीम आपके लिए प्रॉपर्टी लिस्ट करेगी'
                  : 'Can’t list yourself? Our team verifies details & lists on your behalf.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6">
          {!firebaseUser ? (
            <div className="text-center space-y-4 py-4">
              <ShieldCheck className="w-10 h-10 text-blue-600 mx-auto" />
              <h3 className="font-display text-lg font-bold text-slate-900">
                Sign In to Request Assisted Listing
              </h3>
              <p className="text-sm text-slate-600">
                Sign in with Google so you can track your assisted listing request, collected service fee receipt (standard fee ₹{quotedFee}), and live property status.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAuth();
                }}
                className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold"
              >
                Continue with Google
              </button>
            </div>
          ) : submittedId ? (
            <div className="text-center space-y-3 py-4">
              <CheckCircle2 className="w-11 h-11 text-emerald-600 mx-auto" />
              <h3 className="font-display text-lg font-bold text-slate-900">Request Submitted!</h3>
              <p className="text-sm text-slate-600">
                Reference <span className="font-mono font-bold">{submittedId}</span> saved. Our Madhya Pradesh listing team will call <span className="font-semibold">{ownerPhone}</span> shortly.
              </p>
              <p className="text-xs text-slate-500">
                Quoted Assisted Service Fee: <strong className="text-slate-800">₹{quotedFee}</strong> (payable when your listing is prepared).
              </p>
              <button
                type="button"
                onClick={() => {
                  setSubmittedId(null);
                  onClose();
                }}
                className="mt-2 px-5 py-2.5 rounded-xl bg-slate-900 text-white text-xs font-semibold"
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
                  {error}
                </div>
              )}

              <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-950 flex items-center justify-between gap-2">
                <span>Standard Assisted Listing Service Fee</span>
                <span className="text-sm font-extrabold tabular-nums">₹{quotedFee}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Owner Name</label>
                  <input
                    type="text"
                    required
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="Property owner name"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile / WhatsApp</label>
                  <input
                    type="tel"
                    required
                    value={ownerPhone}
                    onChange={(e) => setOwnerPhone(e.target.value)}
                    placeholder="+91 9876543210"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">Property Category</label>
                <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                  {categories.slice(0, 10).map((c) => {
                    const selected = category === c.slug;
                    return (
                      <button
                        key={c.categoryId}
                        type="button"
                        onClick={() => setCategory(c.slug)}
                        className={`px-2 py-2 rounded-lg border text-[11px] font-semibold text-center transition-all ${
                          selected
                            ? 'scale-[1.04] ring-2 ring-blue-600 border-blue-600 bg-blue-50 text-blue-900 shadow-sm z-10'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        {lang === 'hi' ? c.nameHi : c.nameEn}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">MP District</label>
                  <select
                    value={district}
                    onChange={(e) => {
                      setDistrict(e.target.value);
                      setCity(e.target.value);
                    }}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white"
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
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Area / Locality</label>
                  <input
                    type="text"
                    required
                    value={locality}
                    onChange={(e) => setLocality(e.target.value)}
                    placeholder="e.g. Morar, MP Nagar"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Expected Monthly Rent (₹)</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={expectedRentInr}
                    onChange={(e) => setExpectedRentInr(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Property Details / Call Time</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Rooms count, furnishing, or best time for our executive to call..."
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold disabled:opacity-60"
              >
                {submitting ? 'Submitting Request...' : 'Submit Assisted Listing Request'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
