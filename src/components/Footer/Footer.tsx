import React from 'react';
import { ArrowUp, Lightbulb, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { useSettings } from '@/src/contexts/SettingsContext';
import { AppRoute } from '@/src/components/Navbar/Navbar';

interface FooterProps {
  onNavigate: (route: AppRoute) => void;
  onSelectLocation: (district: string) => void;
  onOpenSuggestion?: () => void;
}

export function Footer({ onNavigate, onSelectLocation, onOpenSuggestion }: FooterProps) {
  const { settings } = useSettings();

  const mpCities = ['Gwalior', 'Bhopal', 'Indore', 'Jabalpur', 'Ujjain', 'Sagar', 'Rewa', 'Morena', 'Shivpuri'];
  const rawWhatsapp = (settings.whatsappSupport || settings.supportPhone || '+917514002200').replace(/[^0-9]/g, '');
  const waNumber = rawWhatsapp.length === 10 ? `91${rawWhatsapp}` : rawWhatsapp || '917514002200';
  const waHref = `https://wa.me/${waNumber}?text=${encodeURIComponent(
    `Hello ${settings.brandName || 'RentMySpace'} team, I would like help with renting or listing on your portal.`
  )}`;

  return (
    <footer className="bg-[#0F1E36] text-slate-300 border-t border-slate-800 pb-20 sm:pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        <div>
          <div className="flex items-center gap-2.5 mb-3">
            <svg width="28" height="28" viewBox="0 0 36 36" fill="none" aria-hidden="true">
              <path d="M4 16L18 5L32 16" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M8 14V29H28V14" stroke="#60A5FA" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" />
              <rect x="14" y="19" width="8" height="10" rx="1.5" fill="#FACC15" />
            </svg>
            <span className="font-brand text-xl font-extrabold tracking-[-0.02em] text-white">
              {(settings.brandName || 'RentMySpace').trim().toLowerCase() === 'rentmyspace' ? (
                <>
                  <span className="text-white">Rent</span>
                  <span className="text-sky-400">MySpace</span>
                </>
              ) : (
                settings.brandName || 'RentMySpace'
              )}
            </span>
          </div>
          <p className="text-sm text-slate-400 leading-relaxed">
            {settings.taglineEn}
          </p>
          <p className="mt-3 text-xs text-slate-400 flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span>Serving all districts of {settings.cityFocus || 'Madhya Pradesh'}</span>
          </p>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-white mb-3">Marketplace</h3>
          <ul className="space-y-2 text-sm">
            <li>
              <button type="button" onClick={() => onNavigate('properties')} className="hover:text-white transition-colors">
                Browse All Spaces
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('items')} className="hover:text-white transition-colors text-amber-300 font-medium">
                Rent Items (Cycles, Bikes, Tools)
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('for_owners')} className="hover:text-white transition-colors">
                For Property Owners
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('for_tenants')} className="hover:text-white transition-colors">
                For Tenants
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('privacy')} className="hover:text-white transition-colors">
                Privacy & Data Protection
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('about')} className="hover:text-white transition-colors">
                About Us
              </button>
            </li>
            <li>
              <button type="button" onClick={() => onNavigate('contact')} className="hover:text-white transition-colors">
                Contact & Support
              </button>
            </li>
            {onOpenSuggestion && (
              <li>
                <button
                  type="button"
                  onClick={onOpenSuggestion}
                  className="inline-flex items-center gap-1.5 text-amber-300 hover:text-amber-200 font-medium transition-colors"
                >
                  <Lightbulb className="w-3.5 h-3.5 shrink-0" />
                  <span>Give Suggestion / Advice</span>
                </button>
              </li>
            )}
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-white mb-3">Madhya Pradesh Coverage</h3>
          <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
            {mpCities.map((city) => (
              <button
                key={city}
                type="button"
                onClick={() => onSelectLocation(city)}
                className="text-left hover:text-white transition-colors"
              >
                {city}
              </button>
            ))}
          </div>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-white mb-3">Contact & Trust</h3>
          <div className="space-y-2.5 text-sm">
            <p className="flex items-center gap-2 text-slate-300">
              <Mail className="w-4 h-4 text-blue-400 shrink-0" />
              <span>{settings.supportEmail}</span>
            </p>
            <p className="flex items-center gap-2 text-slate-300">
              <Phone className="w-4 h-4 text-blue-400 shrink-0" />
              <span>{settings.supportPhone}</span>
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <a
                href={waHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition-colors"
              >
                <MessageCircle className="w-4 h-4 shrink-0" />
                <span>Chat on WhatsApp</span>
              </a>
              {onOpenSuggestion && (
                <button
                  type="button"
                  onClick={onOpenSuggestion}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-bold transition-colors"
                >
                  <Lightbulb className="w-4 h-4 shrink-0" />
                  <span>Give Advice</span>
                </button>
              )}
            </div>
          </div>
          <div className="mt-4 pt-4 border-t border-slate-800 text-xs text-slate-400 space-y-1">
            <p>Payments secured by Razorpay (UPI, Cards, Net Banking, Wallets)</p>
            <p>Admin-moderated listings with owner privacy protection</p>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-800/80 py-4 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} {settings.brandName || 'RentMySpace'}. Madhya Pradesh Rental Marketplace.</p>
          <div className="flex items-center gap-4">
            <button type="button" onClick={() => onNavigate('privacy')} className="hover:text-white">
              Privacy Policy
            </button>
            <button type="button" onClick={() => onNavigate('about')} className="hover:text-white">
              Terms of Service
            </button>
            <button
              type="button"
              onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-blue-600 text-white font-semibold transition-colors"
            >
              <ArrowUp className="w-3.5 h-3.5 text-amber-300" />
              <span>Back to Top</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
