import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  collection,
  doc,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { ChevronLeft, MessageCircle, Plus, Send, X } from 'lucide-react';
import { db } from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { formatFirestoreError } from '../lib/adminUtils';
import { ChatMessage, Conversation } from '../types/heritage';

export const CustomerChatWidget: React.FC = () => {
  const { user, profile, isCustomer } = useAuth();
  const { showToast } = useToast();

  const [open, setOpen] = useState(false);
  const [view, setView] = useState<'thread' | 'list'>('thread');
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConvId, setActiveConvId] = useState<string | null>(null);
  const [isComposingNew, setIsComposingNew] = useState(false);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [msgLimit, setMsgLimit] = useState(50);
  const [loadingMsgs, setLoadingMsgs] = useState(false);
  const [inputText, setInputText] = useState('');
  const [sending, setSending] = useState(false);

  const bottomRef = useRef<HTMLDivElement>(null);

  // Lightweight listener on customer's conversations for unread badge + list
  useEffect(() => {
    if (!isCustomer || !user) {
      setConversations([]);
      setActiveConvId(null);
      return;
    }

    const q = query(
      collection(db, 'conversations'),
      where('customerId', '==', user.uid),
      limit(25)
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Conversation, 'id'>),
        }));
        list.sort((a, b) => (b.lastMessageAt || '').localeCompare(a.lastMessageAt || ''));
        setConversations(list);
        if (!activeConvId && !isComposingNew && list.length > 0) {
          setActiveConvId(list[0].id);
        }
      },
      (err) => {
        // Non-blocking on initial check, show toast if panel is open
        if (open) {
          showToast(formatFirestoreError(err, 'load your messages'), 'error');
        }
      }
    );

    return () => unsub();
  }, [isCustomer, user, activeConvId, isComposingNew, open, showToast]);

  const activeConv = useMemo(
    () => (isComposingNew ? null : conversations.find((c) => c.id === activeConvId) || conversations[0] || null),
    [activeConvId, conversations, isComposingNew]
  );

  // Realtime messages listener ONLY while the chat panel is open
  useEffect(() => {
    if (!open || !activeConv || !isCustomer) {
      setMessages([]);
      return;
    }

    setLoadingMsgs(true);
    const q = query(
      collection(db, 'conversations', activeConv.id, 'messages'),
      orderBy('createdAt', 'desc'),
      limit(msgLimit)
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const rows = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ChatMessage, 'id'>),
        }));
        rows.reverse();
        setMessages(rows);
        setLoadingMsgs(false);
      },
      (err) => {
        setLoadingMsgs(false);
        showToast(formatFirestoreError(err, 'stream chat messages'), 'error');
      }
    );

    return () => unsub();
  }, [open, activeConv?.id, msgLimit, isCustomer, showToast]);

  // Mark unreadForCustomer = 0 when viewing an active conversation
  useEffect(() => {
    if (!open || view !== 'thread' || !activeConv || activeConv.unreadForCustomer <= 0) return;
    updateDoc(doc(db, 'conversations', activeConv.id), { unreadForCustomer: 0 }).catch(() => {
      // ignore non-critical badge reset error
    });
  }, [open, view, activeConv?.id, activeConv?.unreadForCustomer]);

  useEffect(() => {
    if (open && view === 'thread') {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages.length, open, view]);

  if (!isCustomer || !user || !profile) return null;

  const totalUnread = conversations.reduce((s, c) => s + (c.unreadForCustomer || 0), 0);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = inputText.trim().slice(0, 1000);
    if (!text || sending) return;

    setSending(true);
    const now = new Date().toISOString();

    try {
      const batch = writeBatch(db);

      if (!activeConv || isComposingNew) {
        // Create brand new conversation + first message atomically
        const convRef = doc(collection(db, 'conversations'));
        const msgRef = doc(collection(db, 'conversations', convRef.id, 'messages'));
        const convNumber = conversations.length + 1;

        batch.set(convRef, {
          customerId: user.uid,
          customerName: profile.name || 'Patron',
          customerEmail: profile.email,
          status: 'unassigned',
          assignedTo: null,
          assignedToName: null,
          assignedToRole: null,
          createdAt: now,
          lastMessageAt: now,
          lastMessageText: text,
          unreadForStaff: 1,
          unreadForCustomer: 0,
          conversationNumber: convNumber,
        });

        batch.set(msgRef, {
          senderId: user.uid,
          senderName: profile.name || 'Customer',
          senderRole: 'customer',
          text,
          createdAt: now,
        });

        await batch.commit();
        setIsComposingNew(false);
        setActiveConvId(convRef.id);
      } else {
        const convRef = doc(db, 'conversations', activeConv.id);
        const msgRef = doc(collection(db, 'conversations', activeConv.id, 'messages'));

        if (activeConv.status === 'resolved') {
          // Customer reply reopens resolved conversation as Unassigned in one batch
          batch.update(convRef, {
            status: 'unassigned',
            assignedTo: null,
            assignedToName: null,
            assignedToRole: null,
            unreadForStaff: increment(1),
            unreadForCustomer: 0,
            lastMessageAt: now,
            lastMessageText: text,
          });
        } else {
          batch.update(convRef, {
            unreadForStaff: increment(1),
            unreadForCustomer: 0,
            lastMessageAt: now,
            lastMessageText: text,
          });
        }

        batch.set(msgRef, {
          senderId: user.uid,
          senderName: profile.name || 'Customer',
          senderRole: 'customer',
          text,
          createdAt: now,
        });

        await batch.commit();
      }

      setInputText('');
    } catch (err) {
      showToast(formatFirestoreError(err, 'send your message'), 'error');
    } finally {
      setSending(false);
    }
  };

  const statusBadge = (status: Conversation['status']) => {
    if (status === 'resolved') {
      return (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#1E7F74] text-[#FBF4E4]">
          Resolved
        </span>
      );
    }
    if (status === 'assigned') {
      return (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#D4A437] text-[#2A070C]">
          Assigned
        </span>
      );
    }
    return (
      <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#5C3A3F] text-[#FBF4E4]">
        Unassigned
      </span>
    );
  };

  return (
    <>
      {/* Fixed Bottom-Right Gold-on-Crimson Floating Chat Icon (Customer Only) */}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={`Open customer support chat${totalUnread > 0 ? ` (${totalUnread} unread)` : ''}`}
          className="fixed bottom-5 right-5 z-40 w-14 h-14 rounded-full bg-[#8B0F1F] hover:bg-[#6E0B18] text-[#F2C96B] border-2 border-[#D4A437] shadow-2xl flex items-center justify-center transition-transform hover:scale-105 cursor-pointer"
        >
          <MessageCircle className="w-6 h-6" />
          {totalUnread > 0 && (
            <span className="absolute -top-1 -right-1 min-w-[20px] h-5 px-1 rounded-full bg-[#D4A437] text-[#2A070C] text-[11px] font-bold flex items-center justify-center tabular-nums border border-[#2A070C]">
              {totalUnread > 9 ? '9+' : totalUnread}
            </span>
          )}
        </button>
      )}

      {/* Chat Panel (Full-screen sheet on mobile, anchored card on desktop) */}
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Customer support chat"
          className="fixed inset-0 sm:inset-auto sm:bottom-5 sm:right-5 sm:w-[400px] sm:h-[560px] z-[65] flex flex-col bg-[#FBF4E4] dark:bg-[#230408] text-[#2A070C] dark:text-[#F5F1EA] sm:rounded-2xl border border-[#D4A437]/60 shadow-2xl overflow-hidden"
        >
          {/* Panel Header */}
          <div className="px-4 py-3.5 bg-[#4A0A12] text-[#FBF4E4] border-b border-[#D4A437]/35 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {view === 'list' && (
                <button
                  type="button"
                  onClick={() => setView('thread')}
                  aria-label="Back to active conversation"
                  className="p-1 rounded hover:bg-[#8B0F1F] cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
              )}
              <div className="min-w-0">
                <p className="font-display text-sm text-[#F2C96B] truncate">
                  Potre Maamor Concierge
                </p>
                {view === 'thread' && activeConv ? (
                  <div className="flex items-center gap-2 mt-0.5">
                    {statusBadge(activeConv.status)}
                    {activeConv.assignedToName && activeConv.status === 'assigned' && (
                      <span className="text-[11px] text-[#F5EBD6]/80 truncate">
                        with {activeConv.assignedToName}
                      </span>
                    )}
                  </div>
                ) : (
                  <p className="text-[11px] text-[#F5EBD6]/75">
                    {view === 'list' ? 'Past conversations' : 'Start a new conversation'}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {conversations.length > 0 && view === 'thread' && (
                <button
                  type="button"
                  onClick={() => setView('list')}
                  className="px-2.5 py-1 rounded border border-[#D4A437]/45 text-[11px] text-[#F2C96B] hover:bg-[#8B0F1F] cursor-pointer"
                >
                  Past ({conversations.length})
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close chat panel"
                className="p-1.5 rounded hover:bg-[#8B0F1F] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Past Conversations View */}
          {view === 'list' ? (
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              <button
                type="button"
                onClick={() => {
                  setIsComposingNew(true);
                  setActiveConvId(null);
                  setView('thread');
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-[#8B0F1F] text-[#FBF4E4] text-xs font-semibold border border-[#D4A437] cursor-pointer"
              >
                <Plus className="w-4 h-4 text-[#F2C96B]" />
                <span>Start New Conversation</span>
              </button>

              {conversations.length === 0 ? (
                <p className="text-xs text-center opacity-75 py-8">No past conversations yet.</p>
              ) : (
                <ul className="space-y-2">
                  {conversations.map((conv) => (
                    <li key={conv.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setIsComposingNew(false);
                          setActiveConvId(conv.id);
                          setMsgLimit(50);
                          setView('thread');
                        }}
                        className={`w-full text-left p-3 rounded-lg border transition-colors cursor-pointer ${
                          activeConv?.id === conv.id
                            ? 'border-[#8B0F1F] bg-[#F5EBD6] dark:bg-[#3A080F]'
                            : 'border-[#D4A437]/30 hover:border-[#D4A437]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold">
                            Conversation #{conv.conversationNumber || 1}
                          </span>
                          <div className="flex items-center gap-1.5">
                            {conv.unreadForCustomer > 0 && (
                              <span className="w-2 h-2 rounded-full bg-[#8B0F1F] dark:bg-[#F2C96B]" />
                            )}
                            {statusBadge(conv.status)}
                          </div>
                        </div>
                        <p className="text-xs opacity-80 truncate mt-1">{conv.lastMessageText}</p>
                        <p className="text-[10px] opacity-60 mt-1 tabular-nums">
                          {new Date(conv.lastMessageAt).toLocaleString()}
                        </p>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : (
            <>
              {/* Messages Thread */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {activeConv && messages.length >= msgLimit && (
                  <div className="text-center">
                    <button
                      type="button"
                      onClick={() => setMsgLimit((l) => l + 50)}
                      className="text-[11px] font-semibold text-[#8B0F1F] dark:text-[#F2C96B] underline cursor-pointer"
                    >
                      Load older messages
                    </button>
                  </div>
                )}

                {loadingMsgs && messages.length === 0 ? (
                  <div className="space-y-2 py-6">
                    <div className="h-10 w-3/4 rounded-lg bg-[#F5EBD6] dark:bg-[#33060C] animate-pulse" />
                    <div className="h-10 w-2/3 ml-auto rounded-lg bg-[#8B0F1F]/20 animate-pulse" />
                  </div>
                ) : !activeConv ? (
                  <div className="py-10 text-center space-y-2 text-xs">
                    <p className="font-display text-base text-[#8B0F1F] dark:text-[#F2C96B]">
                      Assalamu Alaikum, {profile.name.split(' ')[0]}
                    </p>
                    <p className="opacity-80 max-w-xs mx-auto leading-relaxed">
                      Ask about malong sizing, custom weaving commissions, orders, or Maranao cultural stories.
                    </p>
                  </div>
                ) : (
                  messages.map((m) => {
                    if (m.senderRole === 'system') {
                      return (
                        <div key={m.id} className="text-center py-1">
                          <span className="inline-block px-3 py-1 rounded-full bg-[#D4A437]/20 text-[11px] opacity-80">
                            {m.text}
                          </span>
                        </div>
                      );
                    }
                    const mine = m.senderRole === 'customer';
                    return (
                      <div
                        key={m.id}
                        className={`flex flex-col ${mine ? 'items-end' : 'items-start'}`}
                      >
                        <span className="text-[10px] opacity-70 mb-0.5 px-1">
                          {mine ? 'You' : `${m.senderName} (${m.senderRole === 'admin' ? 'Admin' : 'Staff'})`}
                        </span>
                        <div
                          className={`max-w-[82%] px-3.5 py-2.5 rounded-xl text-xs leading-relaxed whitespace-pre-wrap ${
                            mine
                              ? 'bg-[#8B0F1F] text-[#FBF4E4] border border-[#D4A437]/40'
                              : 'bg-[#F5EBD6] dark:bg-[#3A080F] border border-[#D4A437]/35'
                          }`}
                        >
                          {m.text}
                        </div>
                        <span className="text-[10px] opacity-55 mt-0.5 px-1 tabular-nums">
                          {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    );
                  })
                )}

                {activeConv?.status === 'resolved' && (
                  <div className="p-3 rounded-lg bg-[#1E7F74]/15 border border-[#1E7F74]/40 text-[11px] text-center">
                    This conversation is closed. Send a message to start a new one.
                  </div>
                )}

                <div ref={bottomRef} />
              </div>

              {/* Compose Box */}
              <form
                onSubmit={handleSend}
                className="p-3 border-t border-[#D4A437]/30 bg-[#F5EBD6] dark:bg-[#1E0307] space-y-1.5"
              >
                <div className="flex gap-2">
                  <textarea
                    rows={2}
                    maxLength={1000}
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder="Write your message..."
                    aria-label="Chat message"
                    className="flex-1 px-3 py-2 rounded-lg border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs resize-none"
                  />
                  <button
                    type="submit"
                    disabled={sending || !inputText.trim()}
                    aria-label="Send message"
                    className="px-3.5 rounded-lg bg-[#8B0F1F] hover:bg-[#6E0B18] disabled:opacity-50 text-[#F2C96B] border border-[#D4A437] flex items-center justify-center cursor-pointer"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex justify-between text-[10px] opacity-65 px-0.5 tabular-nums">
                  <span>Max 1,000 characters</span>
                  <span>{inputText.length}/1000</span>
                </div>
              </form>
            </>
          )}
        </div>
      )}
    </>
  );
};
