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
    <div className="fixed bottom-5 left-4 sm:left-5 z-40 flex items-center gap-2.5">
      {/* Icon-Only Home Button */}
      <button
        type="button"
        onClick={() => {
          onGoHome();
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        title={lang === 'hi' ? 'होम पेज पर जाएं' : 'Go to Home Page'}
        aria-label="Go to Home Page"
        className={`w-11 h-11 rounded-full inline-flex items-center justify-center shadow-lg border transition-all duration-150 hover:scale-110 active:scale-95 ${
          isHome
            ? 'bg-[#0B2447] dark:bg-blue-600 text-amber-300 dark:text-white border-amber-300/80 dark:border-blue-400 hover:ring-4 hover:ring-blue-500/30'
            : 'bg-white/95 dark:bg-slate-900/95 text-slate-900 dark:text-white border-slate-200 dark:border-slate-700 hover:bg-blue-50 dark:hover:bg-slate-800 hover:border-blue-500 hover:text-blue-600 dark:hover:text-blue-400 hover:ring-4 hover:ring-blue-500/20'
        }`}
      >
        <Home className="w-5 h-5" />
      </button>

      {/* Icon-Only WhatsApp Button */}
      <a
        href={waHref}
        target="_blank"
        rel="noopener noreferrer"
        title={lang === 'hi' ? 'WhatsApp पर चैट करें' : 'Chat on WhatsApp'}
        aria-label="Chat on WhatsApp"
        className="w-11 h-11 rounded-full inline-flex items-center justify-center bg-[#16A34A] hover:bg-[#15803D] text-white shadow-lg border border-white/90 dark:border-slate-900 transition-all duration-150 hover:scale-110 active:scale-95 hover:ring-4 hover:ring-emerald-500/30"
      >
        <MessageCircle className="w-5 h-5" />
      </a>

      {/* Icon-Only Back to Top Button */}
      {showTop && (
        <button
          type="button"
          onClick={scrollToTop}
          title={lang === 'hi' ? 'पेज के ऊपर जाएं' : 'Back to Top'}
          aria-label="Scroll to Top"
          className="w-11 h-11 rounded-full inline-flex items-center justify-center bg-slate-900/95 dark:bg-slate-800 hover:bg-blue-600 dark:hover:bg-blue-600 text-amber-300 hover:text-white shadow-lg border border-white/80 dark:border-slate-700 transition-all duration-150 hover:scale-110 active:scale-95 hover:ring-4 hover:ring-blue-500/25"
        >
          <ArrowUp className="w-5 h-5" />
        </button>
      )}
    </div>
  );
}
