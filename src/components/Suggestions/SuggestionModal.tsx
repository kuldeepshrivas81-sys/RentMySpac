import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Lightbulb,
  MessageSquarePlus,
  Send,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useAuth } from '@/src/contexts/AuthContext';
import { useLanguage } from '@/src/contexts/LanguageContext';
import { MP_DISTRICTS } from '@/src/data/mpLocations';
import {
  createSuggestion,
  deleteSuggestion,
  formatTimestamp,
  subscribeUserSuggestions,
} from '@/src/services/firebase/firestoreService';
import { formatFirebaseError } from '@/src/services/firebase/errors';
import {
  Suggestion,
  SuggestionCategory,
  SuggestionSenderType,
  SuggestionStatus,
} from '@/src/types';

interface SuggestionModalProps {
  open: boolean;
  onClose: () => void;
  onOpenAuth: () => void;
}

const SENDER_TYPES: Array<{ value: SuggestionSenderType; en: string; hi: string }> = [
  { value: 'tenant', en: 'Tenant / Space Renter', hi: 'किरायेदार (रूम/दुकान)' },
  { value: 'owner', en: 'Property Owner', hi: 'प्रॉपर्टी मालिक' },
  { value: 'item_renter', en: 'Item Renter', hi: 'आइटम किरायेदार' },
  { value: 'customer', en: 'Customer / Visitor', hi: 'ग्राहक / विज़िटर' },
];

const CATEGORIES: Array<{ value: SuggestionCategory; en: string; hi: string }> = [
  { value: 'website_feature', en: 'New Feature / Idea', hi: 'नया फीचर / आइडिया' },
  { value: 'property_search', en: 'Room / Shop Search', hi: 'प्रॉपर्टी / मैप खोज' },
  { value: 'pricing_plans', en: 'Pricing & Plans', hi: 'प्लान व शुल्क' },
  { value: 'support_safety', en: 'Safety & Support', hi: 'सुरक्षा व सहायता' },
  { value: 'new_city', en: 'Add City / Locality', hi: 'नया शहर / इलाका जोड़ें' },
  { value: 'other', en: 'General Advice', hi: 'अन्य सलाह / सुझाव' },
];

const STATUS_BADGE_MAP: Record<SuggestionStatus, { en: string; hi: string; cls: string }> = {
  new: {
    en: 'Submitted',
    hi: 'प्राप्त हुआ',
    cls: 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-300',
  },
  reviewed: {
    en: 'Reviewed',
    hi: 'देखा गया',
    cls: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-300',
  },
  planned: {
    en: 'Planned',
    hi: 'योजना में है',
    cls: 'bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-300',
  },
  implemented: {
    en: 'Implemented',
    hi: 'लागू किया गया',
    cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-300',
  },
  archived: {
    en: 'Closed',
    hi: 'बंद',
    cls: 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-300',
  },
};

export function SuggestionModal({ open, onClose, onOpenAuth }: SuggestionModalProps) {
  const { firebaseUser, profile } = useAuth();
  const { lang } = useLanguage();

  const [activeTab, setActiveTab] = useState<'form' | 'history'>('form');
  const [senderType, setSenderType] = useState<SuggestionSenderType>('tenant');
  const [category, setCategory] = useState<SuggestionCategory>('website_feature');
  const [city, setCity] = useState('');
  const [rating, setRating] = useState<number>(0);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedId, setSubmittedId] = useState<string | null>(null);
  const [mySuggestions, setMySuggestions] = useState<Suggestion[]>([]);

  useEffect(() => {
    if (profile?.role === 'owner') {
      setSenderType('owner');
    } else if (profile?.role === 'tenant') {
      setSenderType('tenant');
    }
    if (profile?.district && !city) {
      setCity(profile.district);
    }
  }, [profile]);

  useEffect(() => {
    if (!open || !firebaseUser) {
      setMySuggestions([]);
      return;
    }
    const unsub = subscribeUserSuggestions(firebaseUser.uid, setMySuggestions);
    return unsub;
  }, [open, firebaseUser]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!firebaseUser) {
      onOpenAuth();
      return;
    }

    const trimmedTitle = title.trim();
    const trimmedMessage = message.trim();
    if (trimmedTitle.length < 3) {
      setErrorMsg(
        lang === 'hi'
          ? 'कृपया कम से कम 3 अक्षरों का विषय लिखें।'
          : 'Please enter a short subject (at least 3 characters).'
      );
      return;
    }
    if (trimmedMessage.length < 10) {
      setErrorMsg(
        lang === 'hi'
          ? 'कृपया अपना सुझाव कम से कम 10 अक्षरों में लिखें।'
          : 'Please describe your suggestion in at least 10 characters.'
      );
      return;
    }

    setSubmitting(true);
    try {
      const id = await createSuggestion({
        userId: firebaseUser.uid,
        userName: profile?.displayName || firebaseUser.displayName || 'Customer',
        senderType,
        category,
        city: city || undefined,
        title: trimmedTitle,
        message: trimmedMessage,
        rating: rating > 0 ? rating : undefined,
      });
      setSubmittedId(id);
      setTitle('');
      setMessage('');
      setRating(0);
    } catch (err) {
      setErrorMsg(
        formatFirebaseError(
          err,
          lang === 'hi'
            ? 'सुझाव भेजने में त्रुटि हुई। कृपया दोबारा प्रयास करें।'
            : 'Could not submit your suggestion. Please try again.'
        )
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 max-w-xl w-full shadow-2xl overflow-hidden my-auto">
        {/* Header */}
        <div className="bg-gradient-to-r from-[#0F2C59] via-[#1E3A8A] to-blue-700 text-white px-6 py-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
              <Lightbulb className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-extrabold leading-tight">
                {lang === 'hi' ? 'अपना सुझाव या सलाह दें' : 'Share Your Suggestion & Advice'}
              </h2>
              <p className="text-xs text-blue-100 mt-0.5">
                {lang === 'hi'
                  ? 'ग्राहक, किरायेदार और मालिक अपनी सलाह सीधे हमारी टीम को भेजें'
                  : 'Help us improve RentMySpace for tenants, item renters & property owners'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close suggestion modal"
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-6 pt-3 pb-2 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setActiveTab('form');
              setSubmittedId(null);
            }}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
              activeTab === 'form'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'
            }`}
          >
            <MessageSquarePlus className="w-3.5 h-3.5" />
            <span>{lang === 'hi' ? 'सुझाव लिखें' : 'Give Suggestion'}</span>
          </button>

          {firebaseUser && (
            <button
              type="button"
              onClick={() => setActiveTab('history')}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-all ${
                activeTab === 'history'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'
              }`}
            >
              <span>{lang === 'hi' ? 'मेरे सुझाव' : 'My Suggestions'}</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums ${
                  activeTab === 'history'
                    ? 'bg-white/20 text-white'
                    : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-200'
                }`}
              >
                {mySuggestions.length}
              </span>
            </button>
          )}
        </div>

        {/* Body */}
        <div className="p-6 max-h-[72vh] overflow-y-auto">
          {activeTab === 'form' ? (
            submittedId ? (
              <div className="py-6 text-center space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-emerald-100 dark:bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <div className="space-y-1">
                  <h3 className="font-display text-lg font-extrabold text-slate-900 dark:text-white">
                    {lang === 'hi' ? 'आपके सुझाव के लिए धन्यवाद!' : 'Thank You for Your Valuable Advice!'}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 max-w-md mx-auto">
                    {lang === 'hi'
                      ? 'आपका सुझाव हमारी टीम के पास सुरक्षित रूप से पहुँच गया है। जब एडमिन जवाब देंगे, तो आप "मेरे सुझाव" में देख सकेंगे।'
                      : 'Your suggestion has been saved for our team. You can track status updates and admin replies anytime under "My Suggestions".'}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveTab('history')}
                    className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors"
                  >
                    {lang === 'hi' ? 'मेरे सुझाव देखें' : 'View My Suggestions'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubmittedId(null)}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                  >
                    {lang === 'hi' ? 'एक और सुझाव भेजें' : 'Send Another Suggestion'}
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {!firebaseUser && (
                  <div className="p-3.5 rounded-xl bg-sky-50 dark:bg-blue-950/50 border border-sky-200 dark:border-blue-800/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <p className="text-xs text-slate-700 dark:text-blue-100 leading-relaxed">
                      {lang === 'hi'
                        ? 'अपना सुझाव लिखें और सबमिट करने के लिए Google से साइन इन करें ताकि आप हमारी टीम का जवाब भी देख सकें।'
                        : 'Write your advice below and sign in with Google to submit & receive replies from our team.'}
                    </p>
                    <button
                      type="button"
                      onClick={onOpenAuth}
                      className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shrink-0 transition-colors"
                    >
                      {lang === 'hi' ? 'साइन इन करें' : 'Sign In'}
                    </button>
                  </div>
                )}

                {errorMsg && (
                  <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-xs font-medium text-rose-700 dark:text-rose-200">
                    {errorMsg}
                  </div>
                )}

                {/* Who are you? */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1.5">
                    {lang === 'hi' ? 'आप कौन हैं?' : 'You are a'}
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {SENDER_TYPES.map((item) => {
                      const active = senderType === item.value;
                      return (
                        <button
                          key={item.value}
                          type="button"
                          onClick={() => setSenderType(item.value)}
                          className={`px-3 py-2 rounded-xl border text-xs font-semibold text-left transition-all ${
                            active
                              ? 'bg-blue-600 border-blue-600 text-white shadow-xs'
                              : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-400'
                          }`}
                        >
                          {lang === 'hi' ? item.hi : item.en}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Topic + City */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                      {lang === 'hi' ? 'सुझाव का विषय' : 'Suggestion Topic'}
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as SuggestionCategory)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c.value} value={c.value}>
                          {lang === 'hi' ? c.hi : c.en}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                      {lang === 'hi' ? 'शहर / जिला (वैकल्पिक)' : 'City / District (Optional)'}
                    </label>
                    <select
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100"
                    >
                      <option value="">{lang === 'hi' ? 'सभी / सामान्य' : 'General / All MP'}</option>
                      {MP_DISTRICTS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Experience Rating */}
                <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700/80">
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                    {lang === 'hi' ? 'आपका अनुभव कैसा रहा? (वैकल्पिक)' : 'How is your experience so far? (Optional)'}
                  </span>
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => {
                      const filled = star <= rating;
                      return (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRating(rating === star ? 0 : star)}
                          aria-label={`Rate ${star} out of 5`}
                          className="p-1 rounded-md hover:scale-110 transition-transform"
                        >
                          <Star
                            className={`w-4 h-4 ${
                              filled
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-300 dark:text-slate-600'
                            }`}
                          />
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Subject */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 dark:text-slate-200 mb-1">
                    {lang === 'hi' ? 'शीर्षक / संक्षिप्त विषय' : 'Short Title / Subject'}
                  </label>
                  <input
                    type="text"
                    required
                    minLength={3}
                    maxLength={140}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={
                      lang === 'hi'
                        ? 'जैसे: रूम फ़िल्टर में कॉलेज के पास का विकल्प जोड़ें'
                        : 'e.g. Add nearby college filter or WhatsApp alert for vacant rooms'
                    }
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400"
                  />
                </div>

                {/* Detailed Advice */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-slate-700 dark:text-slate-200">
                      {lang === 'hi' ? 'आपकी सलाह या सुझाव' : 'Your Suggestion / Advice'}
                    </label>
                    <span className="text-[11px] text-slate-400 tabular-nums">
                      {message.length}/1500
                    </span>
                  </div>
                  <textarea
                    rows={4}
                    required
                    minLength={10}
                    maxLength={1500}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder={
                      lang === 'hi'
                        ? 'यहाँ विस्तार से लिखें कि हम वेबसाइट, रूम/दुकान खोज या किराया प्रक्रिया को और बेहतर कैसे बना सकते हैं...'
                        : 'Share your advice, ideas, or improvements so we can make renting easier for everyone...'
                    }
                    className="w-full px-3.5 py-2.5 text-sm border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 resize-y"
                  />
                </div>

                {/* Submit Row */}
                <div className="flex items-center justify-end gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                  >
                    {lang === 'hi' ? 'बंद करें' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs sm:text-sm font-bold shadow-xs transition-all active:scale-[0.98]"
                  >
                    <Send className="w-4 h-4" />
                    <span>
                      {!firebaseUser
                        ? lang === 'hi'
                          ? 'साइन इन कर सुझाव भेजें'
                          : 'Sign In & Submit Suggestion'
                        : submitting
                        ? lang === 'hi'
                          ? 'भेजा जा रहा है...'
                          : 'Submitting...'
                        : lang === 'hi'
                        ? 'सुझाव भेजें'
                        : 'Submit Suggestion'}
                    </span>
                  </button>
                </div>
              </form>
            )
          ) : (
            <div className="space-y-3">
              {mySuggestions.length === 0 ? (
                <div className="py-10 text-center space-y-2">
                  <Lightbulb className="w-9 h-9 text-amber-400 mx-auto" />
                  <p className="text-sm font-bold text-slate-900 dark:text-white">
                    {lang === 'hi' ? 'अभी तक कोई सुझाव नहीं भेजा गया है' : 'No suggestions submitted yet'}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {lang === 'hi'
                      ? 'अपने पहले सुझाव से हमें सेवा बेहतर बनाने में मदद करें।'
                      : 'Share your first idea to help shape RentMySpace.'}
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('form')}
                    className="mt-2 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold"
                  >
                    {lang === 'hi' ? 'सुझाव लिखें' : 'Write a Suggestion'}
                  </button>
                </div>
              ) : (
                mySuggestions.map((sug) => {
                  const statusMeta = STATUS_BADGE_MAP[sug.status] || STATUS_BADGE_MAP.new;
                  const catMeta = CATEGORIES.find((c) => c.value === sug.category);
                  return (
                    <div
                      key={sug.suggestionId}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 space-y-2"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${statusMeta.cls}`}>
                            {lang === 'hi' ? statusMeta.hi : statusMeta.en}
                          </span>
                          <span className="px-2 py-0.5 rounded-md bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                            {catMeta ? (lang === 'hi' ? catMeta.hi : catMeta.en) : sug.category}
                          </span>
                          {sug.city && (
                            <span className="text-[11px] text-slate-500 dark:text-slate-400">
                              · {sug.city}
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] text-slate-400">
                            {formatTimestamp(sug.createdAt)}
                          </span>
                          <button
                            type="button"
                            onClick={() => deleteSuggestion(sug.suggestionId)}
                            title={lang === 'hi' ? 'सुझाव हटाएं' : 'Delete suggestion'}
                            className="text-slate-400 hover:text-rose-600 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <h4 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                        {sug.title}
                      </h4>
                      <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                        {sug.message}
                      </p>

                      {typeof sug.rating === 'number' && sug.rating > 0 && (
                        <div className="flex items-center gap-0.5 pt-0.5">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-3.5 h-3.5 ${
                                s <= sug.rating!
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'text-slate-300 dark:text-slate-600'
                              }`}
                            />
                          ))}
                        </div>
                      )}

                      {sug.adminReply && (
                        <div className="mt-2 p-3 rounded-lg bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-xs">
                          <p className="font-bold text-blue-800 dark:text-blue-300 mb-0.5">
                            {lang === 'hi' ? 'RentMySpace टीम का जवाब:' : 'Reply from RentMySpace Team:'}
                          </p>
                          <p className="text-slate-700 dark:text-blue-100 whitespace-pre-line">
                            {sug.adminReply}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
