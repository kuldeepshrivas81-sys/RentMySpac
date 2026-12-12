import React, { useEffect, useState } from 'react';
import { Building2, ShieldCheck, UserCheck, X } from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { MP_DISTRICTS } from '@/src/data/mpLocations';
import { useSettings } from '@/src/contexts/SettingsContext';

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  defaultRole?: 'tenant' | 'owner';
}

export function AuthModal({ open, onClose, defaultRole = 'tenant' }: AuthModalProps) {
  const { firebaseUser, needsOnboarding, authError, signInWithGoogle, completeOnboarding } = useAuth();
  const { settings } = useSettings();

  const [role, setRole] = useState<'tenant' | 'owner'>(defaultRole);
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [whatsappNumber, setWhatsappNumber] = useState('');
  const [district, setDistrict] = useState('Gwalior');
  const [city, setCity] = useState('Gwalior');
  const [showPhonePublicly, setShowPhonePublicly] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  useEffect(() => {
    setRole(defaultRole);
  }, [defaultRole]);

  useEffect(() => {
    if (firebaseUser && !displayName) {
      setDisplayName(firebaseUser.displayName || '');
    }
  }, [firebaseUser, displayName]);

  if (!open && !needsOnboarding) return null;

  const handleGoogleSignIn = async () => {
    setFormError(null);
    setSubmitting(true);
    try {
      await signInWithGoogle();
      // If existing user, modal closes automatically via parent or onClose
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOnboardingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!displayName.trim()) {
      setFormError('Please enter your full name.');
      return;
    }
    if (!/^[0-9+\-\s]{10,15}$/.test(phone.trim())) {
      setFormError('Please enter a valid 10-digit mobile number.');
      return;
    }

    setSubmitting(true);
    try {
      await completeOnboarding({
        displayName: displayName.trim(),
        role,
        phone: phone.trim(),
        whatsappNumber: whatsappNumber.trim() || phone.trim(),
        district,
        city: city.trim() || district,
        showPhonePublicly,
      });
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not complete registration.');
    } finally {
      setSubmitting(false);
    }
  };

  // Close modal if user signed in and already has a profile
  if (firebaseUser && !needsOnboarding && open) {
    onClose();
    return null;
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 max-w-md w-full shadow-2xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-900">
              {needsOnboarding ? 'Complete Your Account Setup' : `Sign In to ${settings.brandName || 'RentMySpace'}`}
            </h2>
            <p className="text-xs text-slate-500">
              {needsOnboarding
                ? 'Select how you want to use RentMySpace across Madhya Pradesh.'
                : 'Verified Google Authentication for Tenants, Owners & Admins.'}
            </p>
          </div>
          {!needsOnboarding && (
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className="p-6">
          {(formError || authError) && (
            <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
              {formError || authError}
            </div>
          )}

          {!firebaseUser ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-100 text-xs text-slate-700 space-y-2">
                <p className="font-semibold text-slate-900 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-blue-600" />
                  Secure Role-Based Access
                </p>
                <p>
                  Sign in securely with your Google account. New users choose whether to register as a Property Owner or Tenant. Admin access is strictly verified server-side.
                </p>
              </div>

              <button
                type="button"
                disabled={submitting}
                onClick={handleGoogleSignIn}
                className="w-full py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center justify-center gap-2.5 transition-colors disabled:opacity-60"
              >
                <svg className="w-5 h-5 bg-white rounded-full p-0.5" viewBox="0 0 24 24">
                  <path fill="#4285F4" d="M23.745 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-8.97z" />
                  <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z" />
                  <path fill="#FBBC05" d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z" />
                  <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z" />
                </svg>
                <span>{submitting ? 'Connecting...' : 'Continue with Google'}</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleOnboardingSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-2">Account Type</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setRole('tenant')}
                    className={`relative p-3.5 rounded-xl border text-left transition-all ${
                      role === 'tenant'
                        ? 'scale-[1.03] ring-2 ring-blue-600 border-blue-600 bg-blue-50/90 text-blue-950 shadow-md z-10'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <UserCheck className="w-5 h-5 text-blue-600" />
                      {role === 'tenant' && (
                        <span className="px-2 py-0.5 rounded bg-blue-600 text-white text-[10px] font-bold">
                          Selected
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-bold">Tenant</p>
                    <p className="text-[11px] text-slate-500">Search & book spaces</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('owner')}
                    className={`relative p-3.5 rounded-xl border text-left transition-all ${
                      role === 'owner'
                        ? 'scale-[1.03] ring-2 ring-blue-600 border-blue-600 bg-blue-50/90 text-blue-950 shadow-md z-10'
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-1">
                      <Building2 className="w-5 h-5 text-blue-600" />
                      {role === 'owner' && (
                        <span className="px-2 py-0.5 rounded bg-blue-600 text-white text-[10px] font-bold">
                          Selected
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-bold">Property Owner</p>
                    <p className="text-[11px] text-slate-500">List & manage spaces</p>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                <input
                  type="text"
                  required
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mobile Number</label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 9876543210"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">WhatsApp (Optional)</label>
                  <input
                    type="tel"
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value)}
                    placeholder="Same as mobile"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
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
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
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
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>

              {role === 'owner' && (
                <label className="flex items-start gap-2 text-xs text-slate-600 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showPhonePublicly}
                    onChange={(e) => setShowPhonePublicly(e.target.checked)}
                    className="mt-0.5 rounded border-slate-300 text-blue-600"
                  />
                  <span>Allow verified tenants to contact me via WhatsApp link after submitting an enquiry</span>
                </label>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition-colors disabled:opacity-60"
              >
                {submitting ? 'Creating Account...' : 'Complete Registration'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
