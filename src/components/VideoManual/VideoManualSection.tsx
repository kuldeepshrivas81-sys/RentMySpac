import React, { useEffect, useState } from 'react';
import {
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  KeyRound,
  Pause,
  Play,
  Video,
} from 'lucide-react';
import { useLanguage } from '@/src/contexts/LanguageContext';
import { useSettings } from '@/src/contexts/SettingsContext';

interface ManualStep {
  stepNum: number;
  titleEn: string;
  titleHi: string;
  descEn: string;
  descHi: string;
  highlightEn: string;
  highlightHi: string;
}

const OWNER_STEPS: ManualStep[] = [
  {
    stepNum: 1,
    titleEn: 'Sign In as Property Owner',
    titleHi: 'Property Owner के रूप में लॉगिन करें',
    descEn: 'Click Get Started -> Sign in with Google -> Select "Property Owner" role and save your MP contact details.',
    descHi: 'Get Started पर क्लिक करें -> Google से Sign In करें -> "Property Owner" चुनें और मोबाइल नंबर सेव करें।',
    highlightEn: 'Private phone stays hidden until unlocked or opted-in.',
    highlightHi: 'आपका मोबाइल नंबर पूरी तरह प्राइवेट सुरक्षित रहता है।',
  },
  {
    stepNum: 2,
    titleEn: 'Fill 5-Step Property Details & Photos',
    titleHi: '5 स्टेप्स में प्रॉपर्टी जानकारी और फोटो डालें',
    descEn: 'Open Owner Panel -> Add New Property. Enter title, category (Room, Shop, Home, Office), MP address, rent, and up to 15 photos.',
    descHi: 'Owner Panel -> Add New Property में कमरा/दुकान/मकान का किराया, पता और 15 तक फोटो अपलोड करें।',
    highlightEn: 'Can’t list yourself? Use Assisted Listing & our team lists it for you.',
    highlightHi: 'खुद लिस्ट नहीं कर सकते? Assisted Listing से हमारी टीम से लिस्ट करवाएं।',
  },
  {
    stepNum: 3,
    titleEn: 'Choose Free Basic or Paid Plan + Top Boost',
    titleHi: 'Free Plan या Paid Plan + Top Boost चुनें',
    descEn: 'Pick from 5 plans including Free Basic (₹0 / 15 Days). Optionally check "Show at Top of Website" to feature your space at the very top.',
    descHi: 'Free Basic (₹0) सहित 5 प्लान में से चुनें। ऊपर दिखने के लिए Top Featured Boost जोड़ सकते हैं।',
    highlightEn: 'Extra Top Boost charge automatically adds to your selected plan total.',
    highlightHi: 'टॉप फीचर्ड चार्ज अपने-आप आपके प्लान में जुड़ जाता है।',
  },
  {
    stepNum: 4,
    titleEn: 'Switch Available / Rented Status Anytime',
    titleHi: 'रूम किराए पर जाते ही Status बदलें',
    descEn: 'Once Admin approves your space, toggle between "Available" and "Currently Rented" with 1 click in My Properties.',
    descHi: 'एडमिन अप्रूवल के बाद My Properties से 1 क्लिक में "Available" और "Currently Rented" बदलें।',
    highlightEn: 'Re-open as Available immediately whenever your tenant moves out!',
    highlightHi: 'जब कमरा फिर खाली हो तो तुरंत Available सेट करें!',
  },
];

const TENANT_STEPS: ManualStep[] = [
  {
    stepNum: 1,
    titleEn: 'Search & Filter Across Madhya Pradesh',
    titleHi: 'मध्य प्रदेश में प्रॉपर्टी खोजें और फ़िल्टर करें',
    descEn: 'Filter by Category, MP District/City, Monthly Rent range, Bedrooms, and Availability Status (Available vs Rented).',
    descHi: 'कैटेगरी, जिला, किराया रेंज और Availability (Available / Rented) के अनुसार प्रॉपर्टी फ़िल्टर करें।',
    highlightEn: 'Look for Verified & Top Featured spaces pinned at the top.',
    highlightHi: 'सबसे ऊपर Top Featured और Verified प्रॉपर्टी देखें।',
  },
  {
    stepNum: 2,
    titleEn: 'Inspect Real Photos & Live Status',
    titleHi: 'फोटो और लाइव उपलब्धता (Status) जांचें',
    descEn: 'Open any property to view full gallery, amenities, deposit, and whether the space is currently Available or Rented.',
    descHi: 'प्रॉपर्टी पेज पर फोटो, सुविधाएं, सिक्योरिटी डिपॉजिट और Available/Rented स्टेटस देखें।',
    highlightEn: 'Properties marked Currently Rented block duplicate booking requests.',
    highlightHi: 'जो रूम किराए पर हैं, उन पर Currently Rented साफ दिखता है।',
  },
  {
    stepNum: 3,
    titleEn: 'Send Booking Request or Chat Live',
    titleHi: 'बुकिंग अनुरोध भेजें या सीधी चैट करें',
    descEn: 'Choose Move-In Date & duration to send a Booking Request, send a Quick Enquiry, or start real-time in-app Chat with the owner.',
    descHi: 'Move-In Date चुनकर Booking Request भेजें या ऐप के अंदर ही मालिक से सीधी Chat करें।',
    highlightEn: 'Track approvals live from your Tenant Panel.',
    highlightHi: 'अपने Tenant Panel से बुकिंग स्टेटस लाइव देखें।',
  },
  {
    stepNum: 4,
    titleEn: 'Unlock Direct Owner Mobile & WhatsApp',
    titleHi: 'मालिक का सीधा मोबाइल और WhatsApp नंबर अनलॉक करें',
    descEn: 'Need to call right away? Pay the small Contact Unlock fee via Razorpay on the property page to reveal verified phone & WhatsApp.',
    descHi: 'तुरंत बात करनी हो तो छोटा शुल्क देकर मालिक का सीधा मोबाइल व WhatsApp नंबर अनलॉक करें।',
    highlightEn: 'Unlocked contacts stay saved in your Tenant Dashboard.',
    highlightHi: 'अनलॉक किए गए नंबर हमेशा Tenant Panel में सेव रहते हैं।',
  },
];

function toEmbedUrl(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (trimmed.includes('youtube.com/watch?v=')) {
    const id = trimmed.split('watch?v=')[1]?.split('&')[0];
    return id ? `https://www.youtube.com/embed/${id}` : null;
  }
  if (trimmed.includes('youtu.be/')) {
    const id = trimmed.split('youtu.be/')[1]?.split('?')[0];
    return id ? `https://www.youtube.com/embed/${id}` : null;
  }
  return null;
}

interface VideoManualSectionProps {
  id?: string;
  onPostProperty?: () => void;
  onBrowseProperties?: () => void;
}

export function VideoManualSection({
  id = 'video-manual',
  onPostProperty,
  onBrowseProperties,
}: VideoManualSectionProps) {
  const { lang, t } = useLanguage();
  const { settings } = useSettings();
  const [guideMode, setGuideMode] = useState<'owner' | 'tenant'>('owner');
  const [activeStepIdx, setActiveStepIdx] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);

  const steps = guideMode === 'owner' ? OWNER_STEPS : TENANT_STEPS;
  const externalUrl =
    guideMode === 'owner' ? settings.ownerGuideVideoUrl?.trim() : settings.tenantGuideVideoUrl?.trim();
  const embedUrl = externalUrl ? toEmbedUrl(externalUrl) : null;

  useEffect(() => {
    setActiveStepIdx(0);
    setIsPlaying(false);
  }, [guideMode]);

  useEffect(() => {
    if (!isPlaying || externalUrl) return;
    const timer = window.setInterval(() => {
      setActiveStepIdx((prev) => (prev + 1) % steps.length);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [isPlaying, externalUrl, steps.length]);

  const currentStep = steps[activeStepIdx] || steps[0];

  return (
    <section id={id} className="max-w-7xl mx-auto px-3.5 sm:px-6 py-10 sm:py-14">
      <div className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl border border-slate-200 dark:border-slate-800 shadow-sm p-4 sm:p-8 lg:p-10 transition-colors">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 sm:gap-5 mb-6 sm:mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 flex items-center gap-1.5">
              <Video className="w-4 h-4 shrink-0" />
              {lang === 'hi' ? 'स्टेप-बाय-स्टेप वीडियो गाइड' : 'Interactive Step-by-Step Video Manual'}
            </p>
            <h2 className="font-display text-xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mt-1">
              {t('videoManualTitle')}
            </h2>
          </div>

          {/* Selectable Guide Tabs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3 w-full md:w-auto">
            <button
              type="button"
              onClick={() => setGuideMode('owner')}
              className={`relative px-4 py-3 rounded-xl border text-left transition-all flex items-center gap-2.5 active:scale-[0.98] ${
                guideMode === 'owner'
                  ? 'scale-[1.03] ring-2 ring-blue-600 border-blue-600 bg-blue-50 dark:bg-blue-500/20 text-blue-950 dark:text-white shadow-md z-10'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800'
              }`}
            >
              <Building2 className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
              <div>
                <p className="text-xs font-extrabold whitespace-nowrap">
                  {lang === 'hi' ? 'लिस्ट कैसे करें' : 'How to List Space'}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {guideMode === 'owner' ? 'Selected · For Owners' : 'For Owners'}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setGuideMode('tenant')}
              className={`relative px-4 py-3 rounded-xl border text-left transition-all flex items-center gap-2.5 active:scale-[0.98] ${
                guideMode === 'tenant'
                  ? 'scale-[1.03] ring-2 ring-blue-600 border-blue-600 bg-blue-50 dark:bg-blue-500/20 text-blue-950 dark:text-white shadow-md z-10'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800'
              }`}
            >
              <KeyRound className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
              <div>
                <p className="text-xs font-extrabold whitespace-nowrap">
                  {lang === 'hi' ? 'बुक कैसे करें' : 'How to Book Space'}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {guideMode === 'tenant' ? 'Selected · For Tenants' : 'For Tenants'}
                </p>
              </div>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Player Screen */}
          <div className="lg:col-span-7 bg-[#091D3A] rounded-2xl overflow-hidden border border-slate-800 flex flex-col justify-between min-h-[340px]">
            {externalUrl ? (
              embedUrl ? (
                <iframe
                  src={embedUrl}
                  title={guideMode === 'owner' ? 'How to List Video Guide' : 'How to Book Video Guide'}
                  className="w-full aspect-video"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                  allowFullScreen
                />
              ) : (
                <video
                  src={externalUrl}
                  controls
                  playsInline
                  className="w-full aspect-video bg-black"
                />
              )
            ) : (
              <>
                <div className="p-6 sm:p-8 flex-1 flex flex-col justify-between text-white">
                  <div className="flex items-center justify-between gap-3">
                    <span className="px-3 py-1 rounded-md bg-amber-400 text-slate-950 text-xs font-extrabold tabular-nums">
                      {lang === 'hi'
                        ? `अध्याय ${currentStep.stepNum} / ${steps.length}`
                        : `Chapter ${currentStep.stepNum} of ${steps.length}`}
                    </span>
                    <span className="text-xs text-slate-300 font-medium">
                      {settings.brandName || 'RentMySpace'} Interactive Walkthrough
                    </span>
                  </div>

                  <div className="my-6 space-y-3">
                    <h3 className="font-display text-2xl sm:text-3xl font-extrabold text-white leading-tight">
                      {lang === 'hi' ? currentStep.titleHi : currentStep.titleEn}
                    </h3>
                    <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
                      {lang === 'hi' ? currentStep.descHi : currentStep.descEn}
                    </p>
                    <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-600/30 border border-blue-400/40 text-xs text-sky-200 font-medium">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>{lang === 'hi' ? currentStep.highlightHi : currentStep.highlightEn}</span>
                    </div>
                  </div>

                  {/* Step Timeline Progress Dots */}
                  <div className="space-y-3">
                    <div className="grid grid-cols-4 gap-2">
                      {steps.map((s, idx) => (
                        <button
                          key={s.stepNum}
                          type="button"
                          onClick={() => setActiveStepIdx(idx)}
                          aria-label={`Jump to step ${s.stepNum}`}
                          className={`h-2 rounded-full transition-all ${
                            idx === activeStepIdx
                              ? 'bg-amber-400 scale-y-125'
                              : idx < activeStepIdx
                              ? 'bg-blue-400'
                              : 'bg-slate-700 hover:bg-slate-600'
                          }`}
                        />
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setIsPlaying((p) => !p)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold transition-colors whitespace-nowrap"
                        >
                          {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                          <span>
                            {isPlaying
                              ? lang === 'hi'
                                ? 'रोकें'
                                : 'Pause Walkthrough'
                              : lang === 'hi'
                              ? 'ऑटो-प्ले चलाएं'
                              : 'Play Auto-Walkthrough'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveStepIdx((p) => (p - 1 + steps.length) % steps.length)}
                          aria-label="Previous step"
                          className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setActiveStepIdx((p) => (p + 1) % steps.length)}
                          aria-label="Next step"
                          className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-white"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>

                      {guideMode === 'owner' && onPostProperty && (
                        <button
                          type="button"
                          onClick={onPostProperty}
                          className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold whitespace-nowrap"
                        >
                          {t('postPropertyBtn')}
                        </button>
                      )}
                      {guideMode === 'tenant' && onBrowseProperties && (
                        <button
                          type="button"
                          onClick={onBrowseProperties}
                          className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold whitespace-nowrap"
                        >
                          {t('navProperties')}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Clickable Chapter Selector List — Larger Selected State */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-3">
            {steps.map((s, idx) => {
              const selected = idx === activeStepIdx;
              return (
                <button
                  key={s.stepNum}
                  type="button"
                  onClick={() => {
                    setActiveStepIdx(idx);
                    setIsPlaying(false);
                  }}
                  className={`w-full text-left p-4 rounded-xl border transition-all flex items-start gap-3 active:scale-[0.98] ${
                    selected
                      ? 'scale-[1.02] ring-2 ring-blue-600 border-blue-600 bg-blue-50/90 dark:bg-blue-500/15 shadow-md z-10'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/70 hover:bg-white dark:hover:bg-slate-800'
                  }`}
                >
                  <span
                    className={`w-7 h-7 rounded-lg text-xs font-extrabold flex items-center justify-center shrink-0 tabular-nums ${
                      selected ? 'bg-blue-600 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {s.stepNum}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-display text-sm font-bold text-slate-900 dark:text-white">
                        {lang === 'hi' ? s.titleHi : s.titleEn}
                      </p>
                      {selected && (
                        <span className="px-2 py-0.5 rounded bg-blue-600 text-white text-[10px] font-bold shrink-0">
                          Selected
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 line-clamp-2">
                      {lang === 'hi' ? s.descHi : s.descEn}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
