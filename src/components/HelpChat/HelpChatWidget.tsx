import React, { useEffect, useRef, useState } from 'react';
import { Bot, MessageCircleQuestion, Send, Sparkles, User, X } from 'lucide-react';
import { useLanguage } from '@/src/contexts/LanguageContext';
import { useSettings } from '@/src/contexts/SettingsContext';

interface ChatEntry {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

export function HelpChatWidget() {
  const { lang } = useLanguage();
  const { settings } = useSettings();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [messages, setMessages] = useState<ChatEntry[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text:
        lang === 'hi'
          ? `नमस्ते! मैं ${settings.brandName || 'RentMySpace'} हेल्प असिस्टेंट हूँ। प्रॉपर्टी लिस्ट करने, बुकिंग, फ्री प्लान, टॉप फीचर्ड बूस्ट, मालिक का नंबर अनलॉक करने या स्टेटस (Available/Rented) बदलने से जुड़ा कोई भी सवाल पूछें।`
          : `Hello! I'm the ${settings.brandName || 'RentMySpace'} Help Assistant. Ask anything about listing rooms/shops/homes, booking, Free Plan & Top Boost pricing, unlocking owner contact, or switching Available/Rented status.`,
    },
  ]);

  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open && scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, open]);

  const quickQuestions =
    lang === 'hi'
      ? [
          'कमरा या मकान किराए पर कैसे लिस्ट करें?',
          'रूम बुक या मालिक का नंबर कैसे अनलॉक करें?',
          'फ्री प्लान और टॉप फीचर्ड बूस्ट क्या है?',
          'किराए पर लगने के बाद रूम का स्टेटस कैसे बदलें?',
        ]
      : [
          'How do I list a room or property?',
          'How do I book or unlock owner contact?',
          'Tell me about Free Plan & Top Boost.',
          'How do I switch Available / Rented status?',
        ];

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || sending) return;

    const userMsg: ChatEntry = { id: `u_${Date.now()}`, role: 'user', text: trimmed };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setSending(true);

    try {
      const res = await fetch('/api/chat/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: trimmed,
          lang,
          brandName: settings.brandName || 'RentMySpace',
          history: nextHistory.slice(-8).map((m) => ({ role: m.role, text: m.text })),
          settings: {
            topListingExtraChargeInr: settings.topListingExtraChargeInr ?? 99,
            contactUnlockFeeInr: settings.contactUnlockFeeInr ?? 49,
            assistedListingBaseFeeInr: settings.assistedListingBaseFeeInr ?? 299,
            supportPhone: settings.supportPhone,
            supportEmail: settings.supportEmail,
          },
        }),
      });

      const contentType = res.headers.get('content-type') || '';
      if (!res.ok || !contentType.includes('application/json')) {
        throw new Error('Help API unavailable');
      }
      const data = await res.json();
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: data.reply || 'Please contact support for detailed help.',
        },
      ]);
    } catch {
      const fallbackText =
        lang === 'hi'
          ? `प्रॉपर्टी लिस्ट करने के लिए Property Owner के रूप में Sign In करें -> Owner Panel -> Add New Property (5 आसान स्टेप्स)। बुकिंग के लिए प्रॉपर्टी पेज से Booking Request भेजें या ₹${settings.contactUnlockFeeInr ?? 49} में मालिक का सीधा नंबर अनलॉक करें। अधिक सहायता: ${settings.supportPhone}`
          : `To list a property: Sign In as Property Owner -> Owner Panel -> Add New Property (5 steps) or use Assisted Listing. To rent: filter properties, send a Booking Request, or unlock direct owner phone for ₹${settings.contactUnlockFeeInr ?? 49}. Support: ${settings.supportPhone}`;
      setMessages((prev) => [
        ...prev,
        {
          id: `a_${Date.now()}`,
          role: 'assistant',
          text: fallbackText,
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="fixed bottom-3.5 right-3 sm:bottom-5 sm:right-5 z-40 flex flex-col items-end">
      {open && (
        <div className="mb-2.5 w-[calc(100vw-1.5rem)] sm:w-[395px] max-w-[395px] h-[70vh] sm:h-[510px] max-h-[calc(100vh-6rem)] bg-[#f4ebe0] dark:bg-slate-900 rounded-2xl border border-[#04252e]/25 dark:border-slate-700 shadow-2xl flex flex-col overflow-hidden">
          {/* Header */}
          <div className="bg-[#0B2447] text-white px-4 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-amber-400 text-slate-950 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="font-display text-sm font-bold truncate">
                  {settings.brandName || 'RentMySpace'} Help Desk
                </p>
                <p className="text-[11px] text-slate-300 truncate">
                  {lang === 'hi' ? 'हिंदी और English में तुरंत सहायता' : 'Instant Bilingual Marketplace Guide'}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close Help Chat"
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Messages */}
          <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex items-start gap-2 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                {msg.role === 'assistant' && (
                  <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center shrink-0 mt-0.5">
                    <Sparkles className="w-3.5 h-3.5" />
                  </div>
                )}
                <div
                  className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed whitespace-pre-line ${
                    msg.role === 'user'
                      ? 'bg-blue-600 text-white rounded-br-sm'
                      : 'bg-white border border-slate-200 text-slate-800 rounded-bl-sm shadow-2xs'
                  }`}
                >
                  {msg.text}
                </div>
                {msg.role === 'user' && (
                  <div className="w-6 h-6 rounded-full bg-slate-200 text-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                    <User className="w-3.5 h-3.5" />
                  </div>
                )}
              </div>
            ))}

            {sending && (
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center">
                  <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                </div>
                <span>Thinking...</span>
              </div>
            )}

            {/* Quick Suggestion Chips */}
            <div className="pt-2 flex flex-wrap gap-1.5">
              {quickQuestions.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => sendMessage(q)}
                  disabled={sending}
                  className="text-left text-[11px] font-medium px-2.5 py-1.5 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-800 border border-blue-200 transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>

          {/* Input */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage(input);
            }}
            className="p-3 bg-white border-t border-slate-200 flex items-center gap-2"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                lang === 'hi' ? 'यहाँ अपना सवाल लिखें...' : 'Ask how to list, book, plans...'
              }
              className="flex-1 px-3 py-2 text-xs border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <button
              type="submit"
              disabled={!input.trim() || sending}
              aria-label="Send message"
              className="p-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white disabled:opacity-50 shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2.5 sm:py-3 rounded-full bg-[#04252e] hover:bg-teal-900 text-white text-xs sm:text-sm font-bold shadow-xl border-2 border-amber-300/80 transition-transform hover:scale-[1.03] active:scale-95 whitespace-nowrap"
      >
        <MessageCircleQuestion className="w-4 h-4 text-amber-300 shrink-0" />
        <span className="sm:hidden">{open ? 'Close' : lang === 'hi' ? 'मदद' : 'Help'}</span>
        <span className="hidden sm:inline">{open ? 'Close Help' : lang === 'hi' ? 'सहायता चैट (Help)' : 'Help & Chat Guide'}</span>
      </button>
    </div>
  );
}
