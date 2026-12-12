import React, { useEffect, useState } from 'react';
import { ArrowUp, Home, MessageCircle } from 'lucide-react';
import { useLanguage } from '@/src/contexts/LanguageContext';
import { useSettings } from '@/src/contexts/SettingsContext';

interface SiteFloatingActionsProps {
  isHome: boolean;
  onGoHome: () => void;
}

export function SiteFloatingActions({ isHome, onGoHome }: SiteFloatingActionsProps) {
  const { lang } = useLanguage();
  const { settings } = useSettings();
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setShowTop(window.scrollY > 180);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const rawWhatsapp = (settings.whatsappSupport || settings.supportPhone || '+917514002200').replace(/[^0-9]/g, '');
  const waNumber = rawWhatsapp.length === 10 ? `91${rawWhatsapp}` : rawWhatsapp || '917514002200';
  const waText = encodeURIComponent(
    lang === 'hi'
      ? `नमस्ते ${settings.brandName || 'RentMySpace'} टीम, मुझे रूम/प्रॉपर्टी या आइटम किराए पर लेने/देने के बारे में जानकारी चाहिए।`
      : `Hello ${settings.brandName || 'RentMySpace'} team, I need assistance with renting or listing a space or item in Madhya Pradesh.`
  );
  const waHref = `https://wa.me/${waNumber}?text=${waText}`;

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="fixed bottom-5 left-4 sm:left-5 z-40 flex flex-wrap items-center gap-2">
      {/* Persistent Attached Home Icon Button */}
      <button
        type="button"
        onClick={() => {
          onGoHome();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        title={lang === 'hi' ? 'होम पेज पर जाएं' : 'Go to Home Page'}
        aria-label="Go to Home Page"
        className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full text-xs font-bold shadow-xl border-2 transition-all whitespace-nowrap ${
          isHome
            ? 'bg-[#0B2447] text-amber-300 border-amber-300'
            : 'bg-white text-slate-900 border-blue-600 hover:bg-blue-50 hover:scale-[1.03]'
        }`}
      >
        <Home className="w-4 h-4 shrink-0" />
        <span className="hidden sm:inline">{lang === 'hi' ? 'होम' : 'Home'}</span>
      </button>

      {/* Direct WhatsApp Button */}
      <a
        href={waHref}
        target="_blank"
        rel="noopener noreferrer"
        title={lang === 'hi' ? 'WhatsApp पर चैट करें' : 'Chat on WhatsApp'}
        aria-label="Chat on WhatsApp"
        className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full bg-[#16A34A] hover:bg-[#15803D] text-white text-xs font-bold shadow-xl border-2 border-white transition-transform hover:scale-[1.03] whitespace-nowrap"
      >
        <MessageCircle className="w-4 h-4 shrink-0" />
        <span>WhatsApp</span>
      </a>

      {/* Back to Top Button */}
      {showTop && (
        <button
          type="button"
          onClick={scrollToTop}
          title={lang === 'hi' ? 'पेज के ऊपर जाएं' : 'Back to Top'}
          aria-label="Scroll to Top"
          className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full bg-slate-900 hover:bg-blue-600 text-white text-xs font-bold shadow-xl border-2 border-white transition-all hover:scale-[1.04] whitespace-nowrap"
        >
          <ArrowUp className="w-4 h-4 text-amber-300 shrink-0" />
          <span>{lang === 'hi' ? 'ऊपर जाएं' : 'Top'}</span>
        </button>
      )}
    </div>
  );
}
