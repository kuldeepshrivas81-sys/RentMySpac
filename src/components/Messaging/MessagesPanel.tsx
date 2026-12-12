import React, { useEffect, useState } from 'react';
import { MessageSquare, Send } from 'lucide-react';
import { ChatMessage, Conversation, UserRole } from '@/src/types';
import {
  formatTimestamp,
  sendConversationMessage,
  subscribeConversationMessages,
} from '@/src/services/firebase/firestoreService';

interface MessagesPanelProps {
  conversations: Conversation[];
  currentUid: string;
  currentRole: UserRole;
  initialConversationId?: string | null;
}

export function MessagesPanel({
  conversations,
  currentUid,
  currentRole,
  initialConversationId,
}: MessagesPanelProps) {
  const [selectedId, setSelectedId] = useState<string | null>(initialConversationId || null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    if (initialConversationId) {
      setSelectedId(initialConversationId);
    } else if (!selectedId && conversations.length > 0) {
      setSelectedId(conversations[0].conversationId);
    }
  }, [initialConversationId, conversations, selectedId]);

  const activeConv = conversations.find((c) => c.conversationId === selectedId) || null;

  useEffect(() => {
    if (!activeConv) {
      setMessages([]);
      return;
    }
    const unsub = subscribeConversationMessages(activeConv.conversationId, setMessages);
    return unsub;
  }, [activeConv]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConv || !draft.trim()) return;
    setSending(true);
    try {
      await sendConversationMessage({
        conversation: activeConv,
        senderId: currentUid,
        senderRole: currentRole,
        body: draft.trim(),
      });
      setDraft('');
    } finally {
      setSending(false);
    }
  };

  if (conversations.length === 0) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 p-10 text-center">
        <MessageSquare className="w-10 h-10 text-slate-400 mx-auto mb-3" />
        <h3 className="font-display text-base font-bold text-slate-900">No Conversations Yet</h3>
        <p className="text-sm text-slate-600 mt-1">
          Messages between tenants and property owners will appear here in real time.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[500px]">
      {/* Threads List */}
      <div className="md:col-span-4 border-b md:border-b-0 md:border-r border-slate-200 divide-y divide-slate-100 max-h-[540px] overflow-y-auto">
        {conversations.map((conv) => {
          const isSelected = conv.conversationId === activeConv?.conversationId;
          const peerName = conv.ownerId === currentUid ? conv.tenantName : conv.ownerName;
          return (
            <button
              key={conv.conversationId}
              type="button"
              onClick={() => setSelectedId(conv.conversationId)}
              className={`w-full text-left p-4 transition-colors ${
                isSelected ? 'bg-blue-50' : 'hover:bg-slate-50'
              }`}
            >
              <p className="text-sm font-bold text-slate-900 truncate">{peerName}</p>
              <p className="text-xs font-medium text-blue-600 truncate mt-0.5">{conv.propertyTitle}</p>
              {conv.lastMessage && (
                <p className="text-xs text-slate-500 truncate mt-1">{conv.lastMessage}</p>
              )}
            </button>
          );
        })}
      </div>

      {/* Active Chat */}
      <div className="md:col-span-8 flex flex-col h-[540px]">
        {activeConv ? (
          <>
            <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70">
              <p className="text-sm font-bold text-slate-900">
                {activeConv.ownerId === currentUid ? activeConv.tenantName : activeConv.ownerName}
              </p>
              <p className="text-xs text-slate-500">{activeConv.propertyTitle}</p>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/40">
              {messages.length === 0 ? (
                <p className="text-xs text-slate-500 text-center py-8">Send the first message below.</p>
              ) : (
                messages.map((m) => {
                  const mine = m.senderId === currentUid;
                  return (
                    <div key={m.messageId} className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm ${
                          mine
                            ? 'bg-blue-600 text-white'
                            : 'bg-white border border-slate-200 text-slate-800'
                        }`}
                      >
                        <p className="whitespace-pre-wrap">{m.body}</p>
                        <p className={`text-[10px] mt-1 ${mine ? 'text-blue-100' : 'text-slate-400'}`}>
                          {formatTimestamp(m.createdAt)}
                        </p>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <form onSubmit={handleSend} className="p-3 border-t border-slate-200 bg-white flex items-center gap-2">
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Write a message..."
                className="flex-1 px-3.5 py-2.5 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
              <button
                type="submit"
                disabled={sending || !draft.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                Send
              </button>
            </form>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-sm text-slate-500">
            Select a conversation to view messages.
          </div>
        )}
      </div>
    </div>
  );
}
