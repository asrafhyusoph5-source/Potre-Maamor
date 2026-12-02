import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  BookMarked,
  CheckCircle2,
  Download,
  ExternalLink,
  Lock,
  Mail,
  MailOpen,
  MessageSquarePlus,
  Plus,
  Search,
  Send,
  StickyNote,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { db } from '../../firebase';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { exportToCsv, formatFirestoreError, logAdminActivity } from '../../lib/adminUtils';
import {
  CannedReply,
  ChatMessage,
  ContactMessage,
  Conversation,
  ConversationNote,
  NewsletterSubscriber,
  OrderRecord,
  UserProfile,
} from '../../types/heritage';

interface AdminInboxViewProps {
  messages: ContactMessage[];
  subscribers: NewsletterSubscriber[];
  orders: OrderRecord[];
  customers: UserProfile[];
  onRefresh: () => Promise<void>;
  onNavigateOrdersForCustomer: (customerQuery: string) => void;
  initialSearch?: string;
}

export const AdminInboxView: React.FC<AdminInboxViewProps> = ({
  messages,
  subscribers,
  orders,
  customers,
  onRefresh,
  onNavigateOrdersForCustomer,
  initialSearch = '',
}) => {
  const { user, profile, isAdmin } = useAuth();
  const { showToast, confirm } = useToast();

  const [tab, setTab] = useState<'chats' | 'contact' | 'newsletter'>('chats');

  // Chats state
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [convLimit, setConvLimit] = useState(50);
  const [convFilter, setConvFilter] = useState<
    'all' | 'unassigned' | 'mine' | 'assigned' | 'resolved'
  >('all');
  const [convSearch, setConvSearch] = useState(initialSearch);
  const [selectedConvId, setSelectedConvId] = useState<string | null>(null);

  useEffect(() => {
    if (initialSearch) {
      setTab('chats');
      setConvSearch(initialSearch);
    }
  }, [initialSearch]);

  const [threadMsgs, setThreadMsgs] = useState<ChatMessage[]>([]);
  const [msgLimit, setMsgLimit] = useState(50);
  const [notes, setNotes] = useState<ConversationNote[]>([]);
  const [noteInput, setNoteInput] = useState('');

  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  // Team list for Admin reassign
  const [teamMembers, setTeamMembers] = useState<UserProfile[]>([]);

  // Canned replies
  const [cannedReplies, setCannedReplies] = useState<CannedReply[]>([]);
  const [cannedModalOpen, setCannedModalOpen] = useState(false);
  const [cannedForm, setCannedForm] = useState({ id: '', title: '', category: 'General', text: '' });

  const threadEndRef = useRef<HTMLDivElement>(null);

  // Realtime listener on conversations list
  useEffect(() => {
    const q = query(
      collection(db, 'conversations'),
      orderBy('lastMessageAt', 'desc'),
      limit(convLimit)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Conversation, 'id'>),
        }));
        setConversations(list);
      },
      (err) => {
        showToast(formatFirestoreError(err, 'stream conversations'), 'error');
      }
    );
    return () => unsub();
  }, [convLimit, showToast]);

  const loadCannedAndTeam = useCallback(async () => {
    try {
      const cannedSnap = await getDocs(query(collection(db, 'cannedReplies'), limit(50)));
      setCannedReplies(
        cannedSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CannedReply, 'id'>) }))
      );

      if (isAdmin) {
        const teamSnap = await getDocs(
          query(collection(db, 'users'), where('role', 'in', ['admin', 'staff']))
        );
        setTeamMembers(
          teamSnap.docs
            .map((d) => ({ uid: d.id, ...(d.data() as Omit<UserProfile, 'uid'>) }))
            .filter((m) => m.active !== false)
        );
      }
    } catch {
      // ignore optional fetches if empty
    }
  }, [isAdmin]);

  useEffect(() => {
    void loadCannedAndTeam();
  }, [loadCannedAndTeam]);

  const selectedConv = useMemo(
    () => conversations.find((c) => c.id === selectedConvId) || null,
    [conversations, selectedConvId]
  );

  // Realtime listener for active thread messages & internal notes
  useEffect(() => {
    if (!selectedConv) {
      setThreadMsgs([]);
      setNotes([]);
      return;
    }

    const msgQ = query(
      collection(db, 'conversations', selectedConv.id, 'messages'),
      orderBy('createdAt', 'desc'),
      limit(msgLimit)
    );
    const unsubMsgs = onSnapshot(
      msgQ,
      (snap) => {
        const rows = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<ChatMessage, 'id'>),
        }));
        rows.reverse();
        setThreadMsgs(rows);
      },
      (err) => {
        showToast(formatFirestoreError(err, 'stream thread messages'), 'error');
      }
    );

    const noteQ = query(
      collection(db, 'conversations', selectedConv.id, 'notes'),
      orderBy('createdAt', 'desc'),
      limit(30)
    );
    const unsubNotes = onSnapshot(
      noteQ,
      (snap) => {
        setNotes(
          snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ConversationNote, 'id'>) }))
        );
      },
      () => {
        // non-critical if notes subcollection empty
      }
    );

    return () => {
      unsubMsgs();
      unsubNotes();
    };
  }, [selectedConv?.id, msgLimit, showToast]);

  // Reset unreadForStaff when viewing a conversation
  useEffect(() => {
    if (!selectedConv || selectedConv.unreadForStaff <= 0) return;
    updateDoc(doc(db, 'conversations', selectedConv.id), { unreadForStaff: 0 }).catch(() => {
      // ignore
    });
  }, [selectedConv?.id, selectedConv?.unreadForStaff]);

  useEffect(() => {
    threadEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [threadMsgs.length]);

  const filteredConversations = useMemo(() => {
    const q = convSearch.trim().toLowerCase();
    return conversations.filter((c) => {
      if (convFilter === 'unassigned' && c.status !== 'unassigned') return false;
      if (convFilter === 'mine' && (c.status !== 'assigned' || c.assignedTo !== user?.uid)) {
        return false;
      }
      if (convFilter === 'assigned' && c.status !== 'assigned') return false;
      if (convFilter === 'resolved' && c.status !== 'resolved') return false;
      if (q) {
        return (
          c.customerName.toLowerCase().includes(q) ||
          c.customerEmail.toLowerCase().includes(q) ||
          (c.lastMessageText || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [conversations, convFilter, convSearch, user?.uid]);

  // Customer info lookup for active conversation
  const activeCustomerStats = useMemo(() => {
    if (!selectedConv) return null;
    const customerDoc = customers.find(
      (c) => c.uid === selectedConv.customerId || c.email === selectedConv.customerEmail
    );
    const custOrders = orders.filter(
      (o) =>
        o.userId === selectedConv.customerId ||
        o.email.toLowerCase() === selectedConv.customerEmail.toLowerCase()
    );
    const totalSpent = custOrders
      .filter((o) => o.status !== 'cancelled')
      .reduce((s, o) => s + (o.total || 0), 0);
    return {
      phone: customerDoc?.phone || custOrders[0]?.phone || '—',
      orderCount: custOrders.length,
      totalSpent,
    };
  }, [customers, orders, selectedConv]);

  const canReplyToSelected = useMemo(() => {
    if (!selectedConv || !user) return false;
    if (selectedConv.status === 'resolved') return false;
    if (isAdmin) return true;
    if (selectedConv.status === 'unassigned') return true;
    return selectedConv.assignedTo === user.uid;
  }, [isAdmin, selectedConv, user]);

  // Send Reply (with atomic transaction claim when Unassigned)
  const handleSendReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedConv || !user || !profile || sendingReply) return;
    const text = replyText.trim().slice(0, 1000);
    if (!text) return;

    setSendingReply(true);
    const now = new Date().toISOString();
    const senderRole = isAdmin ? 'admin' : 'staff';

    try {
      const convRef = doc(db, 'conversations', selectedConv.id);
      const msgRef = doc(collection(db, 'conversations', selectedConv.id, 'messages'));

      await runTransaction(db, async (tx) => {
        const snap = await tx.get(convRef);
        if (!snap.exists()) {
          throw new Error('Conversation was deleted.');
        }
        const live = snap.data() as Omit<Conversation, 'id'>;

        if (live.status === 'resolved') {
          throw new Error('Conversation is already resolved.');
        }

        // Prevent non-admin race if another agent just claimed it
        if (
          !isAdmin &&
          live.status === 'assigned' &&
          live.assignedTo &&
          live.assignedTo !== user.uid
        ) {
          throw new Error(`Already assigned to ${live.assignedToName || 'another agent'}`);
        }

        const convUpdate: Record<string, unknown> = {
          lastMessageAt: now,
          lastMessageText: text,
          unreadForStaff: 0,
          unreadForCustomer: (live.unreadForCustomer || 0) + 1,
        };

        // If unassigned, claim it atomically for whoever replies (staff or admin)
        if (live.status === 'unassigned') {
          convUpdate.status = 'assigned';
          convUpdate.assignedTo = user.uid;
          convUpdate.assignedToName = profile.name || profile.email;
          convUpdate.assignedToRole = profile.role;
        }
        // Note: if already assigned and Admin replies, do NOT change assignedTo fields!

        tx.update(convRef, convUpdate);
        tx.set(msgRef, {
          senderId: user.uid,
          senderName: profile.name || profile.email,
          senderRole,
          text,
          createdAt: now,
        });
      });

      setReplyText('');
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg.startsWith('Already assigned to ')) {
        showToast(msg, 'error');
      } else {
        showToast(formatFirestoreError(err, 'send reply'), 'error');
      }
    } finally {
      setSendingReply(false);
    }
  };

  const handleResolveConversation = async () => {
    if (!selectedConv || !user || !profile) return;
    const now = new Date().toISOString();
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'conversations', selectedConv.id), {
        status: 'resolved',
        closedAt: now,
        resolvedBy: profile.name || profile.email,
        unreadForStaff: 0,
      });
      batch.set(doc(collection(db, 'conversations', selectedConv.id, 'messages')), {
        senderId: user.uid,
        senderName: profile.name || profile.email,
        senderRole: 'system',
        text: `Conversation resolved by ${profile.name || profile.email}`,
        createdAt: now,
      });
      await batch.commit();
      await logAdminActivity(
        profile.email,
        'Resolved Conversation',
        `${selectedConv.customerName} (#${selectedConv.conversationNumber})`,
        profile.name
      );
      showToast('Conversation marked as resolved.', 'success');
    } catch (err) {
      showToast(formatFirestoreError(err, 'resolve conversation'), 'error');
    }
  };

  const handleStartNewConversationWithCustomer = async () => {
    if (!selectedConv || !user || !profile) return;
    const now = new Date().toISOString();
    const customerConvs = conversations.filter((c) => c.customerId === selectedConv.customerId);
    const nextNum = customerConvs.length + 1;
    const openingText = `Assalamu Alaikum ${selectedConv.customerName}, following up from Potre Maamor Atelier.`;

    try {
      const batch = writeBatch(db);
      const newConvRef = doc(collection(db, 'conversations'));
      const newMsgRef = doc(collection(db, 'conversations', newConvRef.id, 'messages'));

      batch.set(newConvRef, {
        customerId: selectedConv.customerId,
        customerName: selectedConv.customerName,
        customerEmail: selectedConv.customerEmail,
        status: 'assigned',
        assignedTo: user.uid,
        assignedToName: profile.name || profile.email,
        assignedToRole: profile.role,
        createdAt: now,
        lastMessageAt: now,
        lastMessageText: openingText,
        unreadForStaff: 0,
        unreadForCustomer: 1,
        conversationNumber: nextNum,
      });

      batch.set(newMsgRef, {
        senderId: user.uid,
        senderName: profile.name || profile.email,
        senderRole: isAdmin ? 'admin' : 'staff',
        text: openingText,
        createdAt: now,
      });

      await batch.commit();
      setSelectedConvId(newConvRef.id);
      showToast('Started a new conversation.', 'success');
    } catch (err) {
      showToast(formatFirestoreError(err, 'start new conversation'), 'error');
    }
  };

  const handleAdminReassign = async (targetUid: string) => {
    if (!isAdmin || !selectedConv || !user || !profile) return;
    const now = new Date().toISOString();
    try {
      const batch = writeBatch(db);
      if (!targetUid) {
        batch.update(doc(db, 'conversations', selectedConv.id), {
          status: 'unassigned',
          assignedTo: null,
          assignedToName: null,
          assignedToRole: null,
        });
        batch.set(doc(collection(db, 'conversations', selectedConv.id, 'messages')), {
          senderId: user.uid,
          senderName: profile.name,
          senderRole: 'system',
          text: `Conversation returned to Unassigned queue by ${profile.name}`,
          createdAt: now,
        });
      } else {
        const assignee = teamMembers.find((m) => m.uid === targetUid);
        if (!assignee) return;
        batch.update(doc(db, 'conversations', selectedConv.id), {
          status: 'assigned',
          assignedTo: assignee.uid,
          assignedToName: assignee.name,
          assignedToRole: assignee.role,
        });
        batch.set(doc(collection(db, 'conversations', selectedConv.id, 'messages')), {
          senderId: user.uid,
          senderName: profile.name,
          senderRole: 'system',
          text: `Conversation reassigned to ${assignee.name} by ${profile.name}`,
          createdAt: now,
        });
      }
      await batch.commit();
      showToast('Conversation assignment updated.', 'success');
    } catch (err) {
      showToast(formatFirestoreError(err, 'reassign conversation'), 'error');
    }
  };

  const handleDeleteConversation = async () => {
    if (!isAdmin || !selectedConv) return;
    const ok = await confirm({
      title: 'Delete Conversation?',
      message: `Permanently delete this chat thread with ${selectedConv.customerName}?`,
      confirmLabel: 'Delete Thread',
      destructive: true,
    });
    if (!ok) return;

    try {
      const [msgSnap, noteSnap] = await Promise.all([
        getDocs(collection(db, 'conversations', selectedConv.id, 'messages')),
        getDocs(collection(db, 'conversations', selectedConv.id, 'notes')),
      ]);
      const batch = writeBatch(db);
      msgSnap.docs.forEach((d) => batch.delete(d.ref));
      noteSnap.docs.forEach((d) => batch.delete(d.ref));
      batch.delete(doc(db, 'conversations', selectedConv.id));
      await batch.commit();
      await logAdminActivity(
        profile?.email || 'admin',
        'Deleted Conversation',
        `${selectedConv.customerName} (${selectedConv.id})`,
        profile?.name
      );
      setSelectedConvId(null);
      showToast('Conversation deleted.', 'success');
    } catch (err) {
      showToast(formatFirestoreError(err, 'delete conversation'), 'error');
    }
  };

  const handleAddInternalNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedConv || !user || !profile || !noteInput.trim()) return;
    try {
      await addDoc(collection(db, 'conversations', selectedConv.id, 'notes'), {
        authorId: user.uid,
        authorName: profile.name || profile.email,
        text: noteInput.trim(),
        createdAt: new Date().toISOString(),
      });
      setNoteInput('');
    } catch (err) {
      showToast(formatFirestoreError(err, 'add internal note'), 'error');
    }
  };

  // Canned replies CRUD
  const handleSaveCanned = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cannedForm.title.trim() || !cannedForm.text.trim()) return;
    try {
      const id = cannedForm.id || `canned-${Date.now()}`;
      await setDoc(doc(db, 'cannedReplies', id), {
        title: cannedForm.title.trim(),
        category: cannedForm.category.trim() || 'General',
        text: cannedForm.text.trim(),
        createdAt: new Date().toISOString(),
      });
      setCannedForm({ id: '', title: '', category: 'General', text: '' });
      await loadCannedAndTeam();
      showToast('Canned reply saved.', 'success');
    } catch (err) {
      showToast(formatFirestoreError(err, 'save canned reply'), 'error');
    }
  };

  const handleDeleteCanned = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'cannedReplies', id));
      await loadCannedAndTeam();
      showToast('Canned reply removed.', 'success');
    } catch (err) {
      showToast(formatFirestoreError(err, 'delete canned reply'), 'error');
    }
  };

  // Contact & Newsletter handlers
  const toggleRead = async (msg: ContactMessage) => {
    try {
      await updateDoc(doc(db, 'messages', msg.id), { read: !msg.read });
      await onRefresh();
      showToast(msg.read ? 'Marked as unread.' : 'Marked as read.', 'success');
    } catch (err) {
      showToast(formatFirestoreError(err, 'update contact message'), 'error');
    }
  };

  const deleteMessage = async (msg: ContactMessage) => {
    const ok = await confirm({
      title: 'Delete Inquiry?',
      message: `Delete message from ${msg.name}?`,
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteDoc(doc(db, 'messages', msg.id));
      await logAdminActivity(profile?.email || 'staff', 'Deleted Contact Message', msg.email, profile?.name);
      await onRefresh();
      showToast('Message removed.', 'success');
    } catch (err) {
      showToast(formatFirestoreError(err, 'delete contact message'), 'error');
    }
  };

  const deleteSubscriber = async (sub: NewsletterSubscriber) => {
    const ok = await confirm({
      title: 'Remove Subscriber?',
      message: `Unsubscribe ${sub.email}?`,
      confirmLabel: 'Remove',
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteDoc(doc(db, 'newsletter', sub.id));
      await onRefresh();
      showToast('Subscriber removed.', 'success');
    } catch (err) {
      showToast(formatFirestoreError(err, 'remove subscriber'), 'error');
    }
  };

  const exportSubscribers = () => {
    exportToCsv(
      'potre-maamor-newsletter-subscribers.csv',
      ['Email', 'Source', 'Subscribed At'],
      subscribers.map((s) => [s.email, s.source || 'website', s.createdAt])
    );
  };

  const unassignedCount = conversations.filter((c) => c.status === 'unassigned').length;
  const unreadContactCount = messages.filter((m) => !m.read).length;

  return (
    <div className="space-y-5">
      {/* Top Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab('chats')}
            className={`px-4 py-2 rounded-md text-xs font-semibold cursor-pointer ${
              tab === 'chats'
                ? 'bg-[#8B0F1F] text-[#FBF4E4]'
                : 'bg-[#F5EBD6] dark:bg-[#3A080F] border border-[#D4A437]/40'
            }`}
          >
            Chats ({conversations.length}){unassignedCount > 0 ? ` · ${unassignedCount} Unassigned` : ''}
          </button>
          <button
            type="button"
            onClick={() => setTab('contact')}
            className={`px-4 py-2 rounded-md text-xs font-semibold cursor-pointer ${
              tab === 'contact'
                ? 'bg-[#8B0F1F] text-[#FBF4E4]'
                : 'bg-[#F5EBD6] dark:bg-[#3A080F] border border-[#D4A437]/40'
            }`}
          >
            Contact Form ({messages.length}){unreadContactCount > 0 ? ` · ${unreadContactCount} Unread` : ''}
          </button>
          <button
            type="button"
            onClick={() => setTab('newsletter')}
            className={`px-4 py-2 rounded-md text-xs font-semibold cursor-pointer ${
              tab === 'newsletter'
                ? 'bg-[#8B0F1F] text-[#FBF4E4]'
                : 'bg-[#F5EBD6] dark:bg-[#3A080F] border border-[#D4A437]/40'
            }`}
          >
            Newsletter ({subscribers.length})
          </button>
        </div>

        {tab === 'chats' && (
          <button
            type="button"
            onClick={() => setCannedModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#D4A437] text-xs font-semibold cursor-pointer"
          >
            <BookMarked className="w-3.5 h-3.5" /> Canned Replies ({cannedReplies.length})
          </button>
        )}

        {tab === 'newsletter' && (
          <button
            type="button"
            onClick={exportSubscribers}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md border border-[#D4A437] text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export Subscribers CSV
          </button>
        )}
      </div>

      {/* TAB 1: REALTIME CHATS INBOX */}
      {tab === 'chats' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[620px]">
          {/* Left Conversations Queue */}
          <div className="lg:col-span-4 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] flex flex-col overflow-hidden max-h-[680px]">
            <div className="p-3 border-b border-[#D4A437]/25 space-y-2.5">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 opacity-60" />
                <input
                  type="search"
                  value={convSearch}
                  onChange={(e) => setConvSearch(e.target.value)}
                  placeholder="Search customer name or email..."
                  className="w-full pl-8 pr-3 py-1.5 rounded border border-[#D4A437]/40 bg-white dark:bg-[#1A0306] text-xs"
                />
              </div>
              <div className="flex flex-wrap gap-1">
                {(
                  [
                    { id: 'all', label: 'All' },
                    { id: 'unassigned', label: `Unassigned (${unassignedCount})` },
                    { id: 'mine', label: 'Mine' },
                    { id: 'assigned', label: 'Assigned' },
                    { id: 'resolved', label: 'Resolved' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setConvFilter(f.id)}
                    className={`px-2 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                      convFilter === f.id
                        ? 'bg-[#8B0F1F] text-[#FBF4E4]'
                        : 'bg-white/60 dark:bg-[#1A0306]/60 border border-[#D4A437]/25'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-[#D4A437]/20">
              {filteredConversations.length === 0 ? (
                <div className="p-8 text-center text-xs opacity-75">No conversations in this filter.</div>
              ) : (
                filteredConversations.map((c) => {
                  const active = selectedConv?.id === c.id;
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setSelectedConvId(c.id);
                        setMsgLimit(50);
                      }}
                      className={`w-full text-left p-3.5 transition-colors cursor-pointer ${
                        active ? 'bg-[#8B0F1F]/15 border-l-4 border-[#8B0F1F]' : 'hover:bg-[#8B0F1F]/5'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-xs truncate">{c.customerName}</span>
                        <div className="flex items-center gap-1 shrink-0">
                          {c.unreadForStaff > 0 && (
                            <span className="min-w-[18px] h-4 px-1 rounded-full bg-[#8B0F1F] text-[#F2C96B] text-[10px] font-bold flex items-center justify-center tabular-nums">
                              {c.unreadForStaff}
                            </span>
                          )}
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              c.status === 'resolved'
                                ? 'bg-[#1E7F74] text-[#FBF4E4]'
                                : c.status === 'assigned'
                                ? 'bg-[#D4A437] text-[#2A070C]'
                                : 'bg-[#8B0F1F] text-[#FBF4E4]'
                            }`}
                          >
                            {c.status === 'assigned'
                              ? c.assignedTo === user?.uid
                                ? 'Assigned: You'
                                : c.assignedToName || 'Assigned'
                              : c.status === 'resolved'
                              ? 'Resolved'
                              : 'Unassigned'}
                          </span>
                        </div>
                      </div>
                      <p className="text-[11px] opacity-75 truncate mt-1">{c.lastMessageText}</p>
                      <p className="text-[10px] opacity-60 mt-1 tabular-nums">
                        {new Date(c.lastMessageAt).toLocaleString()}
                      </p>
                    </button>
                  );
                })
              )}
              {conversations.length >= convLimit && (
                <div className="p-2 text-center">
                  <button
                    type="button"
                    onClick={() => setConvLimit((l) => l + 50)}
                    className="text-[11px] font-semibold text-[#8B0F1F] dark:text-[#F2C96B] underline cursor-pointer"
                  >
                    Load more conversations
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Right Thread + Customer Info + Notes */}
          <div className="lg:col-span-8 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] flex flex-col overflow-hidden max-h-[680px]">
            {!selectedConv ? (
              <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-xs opacity-75 space-y-2">
                <MessageSquarePlus className="w-8 h-8 text-[#8B0F1F] dark:text-[#F2C96B]" />
                <p>Select a customer conversation on the left to inspect or reply.</p>
              </div>
            ) : (
              <>
                {/* Thread Header */}
                <div className="p-4 bg-[#4A0A12] text-[#FBF4E4] border-b border-[#D4A437]/30 flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="font-display text-base text-[#F2C96B] truncate">
                        {selectedConv.customerName}
                      </h3>
                      <span className="text-[11px] px-2 py-0.5 rounded bg-black/30">
                        #{selectedConv.conversationNumber || 1}
                      </span>
                      <span className="text-[11px] opacity-80 truncate">
                        {selectedConv.customerEmail}
                      </span>
                    </div>
                    {activeCustomerStats && (
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#F5EBD6]/80 mt-1">
                        <span className="inline-flex items-center gap-1">
                          <User className="w-3 h-3 text-[#F2C96B]" /> {activeCustomerStats.phone}
                        </span>
                        <span>
                          Orders: <strong>{activeCustomerStats.orderCount}</strong> (₱
                          {activeCustomerStats.totalSpent.toLocaleString()})
                        </span>
                        <button
                          type="button"
                          onClick={() => onNavigateOrdersForCustomer(selectedConv.customerEmail)}
                          className="inline-flex items-center gap-1 text-[#F2C96B] hover:underline cursor-pointer"
                        >
                          View Orders <ExternalLink className="w-3 h-3" />
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {isAdmin && (
                      <select
                        aria-label="Reassign conversation"
                        value={selectedConv.assignedTo || ''}
                        onChange={(e) => handleAdminReassign(e.target.value)}
                        className="px-2.5 py-1.5 rounded bg-[#2A070C] border border-[#D4A437]/50 text-[#FBF4E4] text-xs"
                      >
                        <option value="">Unassigned</option>
                        {teamMembers.map((m) => (
                          <option key={m.uid} value={m.uid}>
                            Assign: {m.name} ({m.role})
                          </option>
                        ))}
                      </select>
                    )}

                    {selectedConv.status !== 'resolved' ? (
                      <button
                        type="button"
                        onClick={handleResolveConversation}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[#1E7F74] text-[#FBF4E4] text-xs font-semibold cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Resolve
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleStartNewConversationWithCustomer}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded bg-[#D4A437] text-[#2A070C] text-xs font-semibold cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" /> Start New Conversation
                      </button>
                    )}

                    {isAdmin && (
                      <button
                        type="button"
                        onClick={handleDeleteConversation}
                        aria-label="Delete conversation"
                        className="p-1.5 rounded border border-[#D4A437]/40 text-[#F2C96B] hover:bg-[#8B0F1F] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {/* Body: Messages + Internal Notes */}
                <div className="flex-1 grid grid-cols-1 md:grid-cols-12 min-h-0 overflow-hidden">
                  {/* Thread Messages */}
                  <div className="md:col-span-8 flex flex-col min-h-0 border-r border-[#D4A437]/25">
                    <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#FBF4E4]/65 dark:bg-[#230408]/65">
                      {threadMsgs.length >= msgLimit && (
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

                      {threadMsgs.map((m) => {
                        if (m.senderRole === 'system') {
                          return (
                            <div key={m.id} className="text-center py-1">
                              <span className="inline-block px-3 py-1 rounded-full bg-[#D4A437]/20 text-[11px] opacity-80">
                                {m.text}
                              </span>
                            </div>
                          );
                        }
                        const isCustomerMsg = m.senderRole === 'customer';
                        return (
                          <div
                            key={m.id}
                            className={`flex flex-col ${isCustomerMsg ? 'items-start' : 'items-end'}`}
                          >
                            <span className="text-[10px] opacity-75 mb-0.5 px-1">
                              {m.senderName}{' '}
                              <span className="uppercase font-semibold">
                                ({m.senderRole})
                              </span>
                            </span>
                            <div
                              className={`max-w-[85%] px-3.5 py-2 rounded-xl text-xs leading-relaxed whitespace-pre-wrap ${
                                isCustomerMsg
                                  ? 'bg-white dark:bg-[#3A080F] border border-[#D4A437]/35'
                                  : 'bg-[#8B0F1F] text-[#FBF4E4] border border-[#D4A437]/40'
                              }`}
                            >
                              {m.text}
                            </div>
                            <span className="text-[10px] opacity-55 mt-0.5 px-1 tabular-nums">
                              {new Date(m.createdAt).toLocaleTimeString([], {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </span>
                          </div>
                        );
                      })}
                      <div ref={threadEndRef} />
                    </div>

                    {/* Reply Composer */}
                    <div className="p-3 border-t border-[#D4A437]/30 bg-[#F5EBD6] dark:bg-[#2B060B] space-y-2">
                      {selectedConv.status === 'resolved' ? (
                        <div className="p-2.5 rounded bg-[#1E7F74]/15 text-xs text-center">
                          This conversation is resolved. Click <strong>Start New Conversation</strong> above to message this customer again.
                        </div>
                      ) : !canReplyToSelected ? (
                        <div className="p-2.5 rounded bg-[#8B0F1F]/10 border border-[#8B0F1F]/30 text-xs flex items-center justify-center gap-2 text-[#8B0F1F] dark:text-[#F2C96B] font-semibold">
                          <Lock className="w-3.5 h-3.5" />
                          <span>Assigned to {selectedConv.assignedToName || 'another staff member'}</span>
                        </div>
                      ) : (
                        <form onSubmit={handleSendReply} className="space-y-2">
                          {cannedReplies.length > 0 && (
                            <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                              <span className="text-[10px] uppercase tracking-wider opacity-70 shrink-0">
                                Quick Insert:
                              </span>
                              {cannedReplies.map((cr) => (
                                <button
                                  key={cr.id}
                                  type="button"
                                  onClick={() =>
                                    setReplyText((prev) => (prev ? `${prev}\n${cr.text}` : cr.text))
                                  }
                                  className="px-2 py-0.5 rounded border border-[#D4A437]/45 bg-white/70 dark:bg-[#1A0306]/70 text-[10px] whitespace-nowrap cursor-pointer hover:bg-[#D4A437]/25"
                                >
                                  {cr.title}
                                </button>
                              ))}
                            </div>
                          )}

                          {selectedConv.status === 'unassigned' && (
                            <p className="text-[11px] text-[#8B0F1F] dark:text-[#F2C96B] font-semibold">
                              Sending a reply will claim and assign this conversation to you.
                            </p>
                          )}
                          {isAdmin &&
                            selectedConv.status === 'assigned' &&
                            selectedConv.assignedTo !== user?.uid && (
                              <p className="text-[11px] opacity-80">
                                Replying as <strong>Admin</strong> (assigned agent{' '}
                                {selectedConv.assignedToName} remains unchanged).
                              </p>
                            )}

                          <div className="flex gap-2">
                            <textarea
                              rows={2}
                              maxLength={1000}
                              value={replyText}
                              onChange={(e) => setReplyText(e.target.value)}
                              placeholder="Type your reply..."
                              className="flex-1 px-3 py-2 rounded-lg border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs resize-none"
                            />
                            <button
                              type="submit"
                              disabled={sendingReply || !replyText.trim()}
                              className="px-4 rounded-lg bg-[#8B0F1F] hover:bg-[#6E0B18] disabled:opacity-50 text-[#F2C96B] border border-[#D4A437] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>{selectedConv.status === 'unassigned' ? 'Reply & Claim' : 'Reply'}</span>
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  </div>

                  {/* Internal Staff Notes */}
                  <div className="md:col-span-4 flex flex-col min-h-0 bg-[#F5EBD6]/70 dark:bg-[#2B060B]/70">
                    <div className="px-3 py-2.5 border-b border-[#D4A437]/25 flex items-center gap-1.5 text-xs font-semibold">
                      <StickyNote className="w-3.5 h-3.5 text-[#8B0F1F] dark:text-[#F2C96B]" />
                      <span>Internal Team Notes</span>
                    </div>
                    <div className="flex-1 overflow-y-auto p-3 space-y-2 text-xs">
                      {notes.length === 0 ? (
                        <p className="opacity-65 text-[11px]">
                          Private notes visible only to Admin &amp; Staff.
                        </p>
                      ) : (
                        notes.map((n) => (
                          <div
                            key={n.id}
                            className="p-2.5 rounded border border-[#D4A437]/30 bg-white/75 dark:bg-[#1A0306]/75 space-y-1"
                          >
                            <p className="whitespace-pre-wrap">{n.text}</p>
                            <p className="text-[10px] opacity-65">
                              {n.authorName} · {new Date(n.createdAt).toLocaleString()}
                            </p>
                          </div>
                        ))
                      )}
                    </div>
                    <form
                      onSubmit={handleAddInternalNote}
                      className="p-2.5 border-t border-[#D4A437]/25 flex gap-1.5"
                    >
                      <input
                        value={noteInput}
                        onChange={(e) => setNoteInput(e.target.value)}
                        placeholder="Add private note..."
                        className="flex-1 px-2.5 py-1.5 rounded border border-[#D4A437]/40 bg-white dark:bg-[#1A0306] text-xs"
                      />
                      <button
                        type="submit"
                        disabled={!noteInput.trim()}
                        className="px-2.5 py-1.5 rounded bg-[#4A0A12] text-[#F2C96B] text-xs font-semibold disabled:opacity-40 cursor-pointer"
                      >
                        Add
                      </button>
                    </form>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: CONTACT FORM INQUIRIES */}
      {tab === 'contact' &&
        (messages.length === 0 ? (
          <div className="p-8 rounded-xl border border-[#D4A437]/35 text-center text-xs opacity-75">
            No contact inquiries received yet.
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`p-5 rounded-xl border bg-[#F5EBD6] dark:bg-[#33060C] space-y-3 ${
                  msg.read ? 'border-[#D4A437]/30 opacity-85' : 'border-[#8B0F1F] dark:border-[#F2C96B]'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-display text-base font-semibold">{msg.name}</span>
                      <span className="text-[11px] uppercase px-2 py-0.5 rounded bg-[#4A0A12] text-[#F2C96B]">
                        {msg.type}
                      </span>
                      {!msg.read && (
                        <span className="text-[11px] font-bold text-[#8B0F1F] dark:text-[#F2C96B]">
                          Unread
                        </span>
                      )}
                    </div>
                    <p className="text-xs opacity-75">
                      {msg.email}
                      {msg.organization ? ` · ${msg.organization}` : ''} ·{' '}
                      {new Date(msg.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => toggleRead(msg)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-[#D4A437]/45 text-xs cursor-pointer"
                    >
                      {msg.read ? <Mail className="w-3.5 h-3.5" /> : <MailOpen className="w-3.5 h-3.5" />}
                      <span>{msg.read ? 'Mark Unread' : 'Mark Read'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteMessage(msg)}
                      className="p-1.5 rounded border border-[#8B0F1F]/40 text-[#8B0F1F] dark:text-[#F2C96B] cursor-pointer"
                      aria-label="Delete message"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <p className="text-sm leading-relaxed">{msg.message}</p>
              </div>
            ))}
          </div>
        ))}

      {/* TAB 3: NEWSLETTER */}
      {tab === 'newsletter' &&
        (subscribers.length === 0 ? (
          <div className="p-8 rounded-xl border border-[#D4A437]/35 text-center text-xs opacity-75">
            No newsletter subscribers yet.
          </div>
        ) : (
          <div className="rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-[#D4A437]/30 opacity-75">
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Source</th>
                  <th className="py-3 px-4">Subscribed On</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D4A437]/20">
                {subscribers.map((s) => (
                  <tr key={s.id}>
                    <td className="py-3 px-4 font-medium">{s.email}</td>
                    <td className="py-3 px-4">{s.source || 'website'}</td>
                    <td className="py-3 px-4 tabular-nums">
                      {s.createdAt ? new Date(s.createdAt).toLocaleDateString() : '—'}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => deleteSubscriber(s)}
                        className="p-1.5 rounded border border-[#8B0F1F]/40 text-[#8B0F1F] dark:text-[#F2C96B] cursor-pointer"
                        aria-label="Remove subscriber"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}

      {/* Canned Replies CRUD Modal */}
      {cannedModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Manage canned replies"
        >
          <div className="my-6 max-w-xl w-full rounded-xl bg-[#FBF4E4] dark:bg-[#2A070C] border border-[#D4A437]/50 p-6 space-y-4 text-xs">
            <div className="flex items-center justify-between border-b border-[#D4A437]/25 pb-2">
              <h3 className="font-display text-lg text-[#8B0F1F] dark:text-[#F2C96B]">
                Canned Replies Library
              </h3>
              <button
                type="button"
                onClick={() => setCannedModalOpen(false)}
                className="p-1 rounded hover:bg-[#8B0F1F]/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveCanned} className="space-y-2 p-3 rounded border border-[#D4A437]/30 bg-[#F5EBD6] dark:bg-[#33060C]">
              <div className="grid grid-cols-2 gap-2">
                <input
                  required
                  value={cannedForm.title}
                  onChange={(e) => setCannedForm({ ...cannedForm, title: e.target.value })}
                  placeholder="Title (e.g. Sizing Guide)"
                  className="px-3 py-1.5 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
                />
                <input
                  value={cannedForm.category}
                  onChange={(e) => setCannedForm({ ...cannedForm, category: e.target.value })}
                  placeholder="Category"
                  className="px-3 py-1.5 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
                />
              </div>
              <textarea
                rows={2}
                required
                value={cannedForm.text}
                onChange={(e) => setCannedForm({ ...cannedForm, text: e.target.value })}
                placeholder="Template reply message..."
                className="w-full px-3 py-1.5 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
              />
              <div className="flex justify-end gap-2">
                {cannedForm.id && (
                  <button
                    type="button"
                    onClick={() => setCannedForm({ id: '', title: '', category: 'General', text: '' })}
                    className="px-3 py-1 rounded border border-[#D4A437]/45 cursor-pointer"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded bg-[#8B0F1F] text-[#FBF4E4] font-semibold cursor-pointer"
                >
                  {cannedForm.id ? 'Update Template' : 'Add Template'}
                </button>
              </div>
            </form>

            <div className="max-h-60 overflow-y-auto space-y-2">
              {cannedReplies.map((cr) => (
                <div
                  key={cr.id}
                  className="p-3 rounded border border-[#D4A437]/30 flex items-start justify-between gap-3"
                >
                  <div>
                    <p className="font-semibold">
                      {cr.title}{' '}
                      {cr.category && <span className="opacity-65 font-normal">({cr.category})</span>}
                    </p>
                    <p className="opacity-80 mt-0.5">{cr.text}</p>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setCannedForm({
                          id: cr.id,
                          title: cr.title,
                          category: cr.category || 'General',
                          text: cr.text,
                        })
                      }
                      className="px-2 py-1 rounded border border-[#D4A437]/40 cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCanned(cr.id)}
                      className="p-1 rounded border border-[#8B0F1F]/40 text-[#8B0F1F] cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
