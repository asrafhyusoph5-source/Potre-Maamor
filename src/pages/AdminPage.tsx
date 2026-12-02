import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { collection, getDocs, limit, onSnapshot, query, where } from 'firebase/firestore';
import { ShieldAlert } from 'lucide-react';
import { useNavigate, useParams } from 'react-router-dom';
import { db } from '../firebase';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { useToast } from '../contexts/ToastContext';
import { formatFirestoreError } from '../lib/adminUtils';
import {
  ContactMessage,
  NewsletterSubscriber,
  OrderRecord,
  UserProfile,
} from '../types/heritage';
import { ADMIN_MENU_ITEMS, AdminLayout, AdminSection } from '../components/admin/AdminLayout';
import { AdminDashboardView } from '../components/admin/AdminDashboardView';
import { AdminCultureView } from '../components/admin/AdminCultureView';
import { AdminGalleryView } from '../components/admin/AdminGalleryView';
import { AdminShopView } from '../components/admin/AdminShopView';
import { AdminInventoryView } from '../components/admin/AdminInventoryView';
import { AdminOrdersView } from '../components/admin/AdminOrdersView';
import { AdminReportsView, AdminSalesView } from '../components/admin/AdminSalesReportsView';
import {
  AdminCustomersView,
  AdminSettingsView,
} from '../components/admin/AdminCustomersMessagesSettings';
import { AdminInboxView } from '../components/admin/AdminInboxView';
import {
  AdminActivityView,
  AdminStaffView,
} from '../components/admin/AdminStaffAndActivityView';

const VALID_SECTIONS: AdminSection[] = ADMIN_MENU_ITEMS.map((m) => m.id);

export const AdminPage: React.FC = () => {
  const { section } = useParams<{ section?: string }>();
  const navigate = useNavigate();
  const { isAdmin, canAccess } = useAuth();
  const { allProducts } = useData();
  const { showToast } = useToast();

  const firstPermittedSection = useMemo<AdminSection | null>(() => {
    const first = ADMIN_MENU_ITEMS.find((item) => {
      if (isAdmin) return true;
      if (item.adminOnly) return false;
      return item.permission ? canAccess(item.permission) : false;
    });
    return first ? first.id : null;
  }, [canAccess, isAdmin]);

  const requestedSection: AdminSection = VALID_SECTIONS.includes(section as AdminSection)
    ? (section as AdminSection)
    : firstPermittedSection || 'dashboard';

  const isSectionAllowed = useMemo(() => {
    if (isAdmin) return true;
    const item = ADMIN_MENU_ITEMS.find((m) => m.id === requestedSection);
    if (!item || item.adminOnly) return false;
    return item.permission ? canAccess(item.permission) : false;
  }, [canAccess, isAdmin, requestedSection]);

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([]);
  const [unassignedChatsCount, setUnassignedChatsCount] = useState(0);
  const [ordersInitialSearch, setOrdersInitialSearch] = useState('');
  const [messagesInitialSearch, setMessagesInitialSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const canReadOrders = isAdmin || canAccess('dashboard') || canAccess('orders') || canAccess('sales') || canAccess('reports') || canAccess('customers') || canAccess('messages');
  const canReadCustomers = isAdmin || canAccess('dashboard') || canAccess('customers') || canAccess('reports') || canAccess('messages');
  const canReadMessages = isAdmin || canAccess('messages');

  const loadAdminRecords = useCallback(async () => {
    setLoading(true);
    try {
      const tasks: Promise<void>[] = [];

      if (canReadOrders) {
        tasks.push(
          getDocs(query(collection(db, 'orders'), limit(250)))
            .then((ordSnap) => {
              const ordList = ordSnap.docs.map((d) => ({
                id: d.id,
                ...(d.data() as Omit<OrderRecord, 'id'>),
              }));
              ordList.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
              setOrders(ordList);
            })
            .catch((err) => {
              showToast(formatFirestoreError(err, 'load orders'), 'error');
            })
        );
      }

      if (canReadCustomers) {
        tasks.push(
          getDocs(query(collection(db, 'users'), where('role', '==', 'customer'), limit(250)))
            .then((custSnap) => {
              const custList = custSnap.docs.map((d) => ({
                uid: d.id,
                ...(d.data() as Omit<UserProfile, 'uid'>),
              }));
              custList.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
              setCustomers(custList);
            })
            .catch((err) => {
              showToast(formatFirestoreError(err, 'load customer directory'), 'error');
            })
        );
      }

      if (canReadMessages) {
        tasks.push(
          getDocs(query(collection(db, 'messages'), limit(150)))
            .then((msgSnap) => {
              const msgList = msgSnap.docs.map((d) => ({
                id: d.id,
                ...(d.data() as Omit<ContactMessage, 'id'>),
              }));
              msgList.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
              setMessages(msgList);
            })
            .catch(() => {
              // ignore if empty
            })
        );
        tasks.push(
          getDocs(query(collection(db, 'newsletter'), limit(250)))
            .then((newsSnap) => {
              const subList = newsSnap.docs.map((d) => ({
                id: d.id,
                ...(d.data() as Omit<NewsletterSubscriber, 'id'>),
              }));
              subList.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
              setSubscribers(subList);
            })
            .catch(() => {
              // ignore if empty
            })
        );
      }

      await Promise.all(tasks);
    } finally {
      setLoading(false);
    }
  }, [canReadCustomers, canReadMessages, canReadOrders, showToast]);

  useEffect(() => {
    void loadAdminRecords();
  }, [loadAdminRecords]);

  // Lightweight unassigned chat badge listener
  useEffect(() => {
    if (!canReadMessages) {
      setUnassignedChatsCount(0);
      return;
    }
    const q = query(
      collection(db, 'conversations'),
      where('status', '==', 'unassigned'),
      limit(100)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setUnassignedChatsCount(snap.size);
      },
      () => {
        // non-blocking badge error
      }
    );
    return () => unsub();
  }, [canReadMessages]);

  const lowStockAlertCount = useMemo(() => {
    if (!isAdmin && !canAccess('inventory')) return 0;
    return allProducts.filter((p) => (p.stock ?? 0) <= (p.lowStockThreshold ?? 5)).length;
  }, [allProducts, canAccess, isAdmin]);

  const handleSelectSection = (next: AdminSection) => {
    if (next !== 'orders') {
      setOrdersInitialSearch('');
    }
    if (next !== 'messages') {
      setMessagesInitialSearch('');
    }
    navigate(next === 'dashboard' ? '/admin' : `/admin/${next}`);
  };

  const handleNavigateOrdersForCustomer = (customerQuery: string) => {
    setOrdersInitialSearch(customerQuery);
    navigate('/admin/orders');
  };

  const handleNavigateMessagesForCustomer = (customerEmail: string) => {
    setMessagesInitialSearch(customerEmail);
    navigate('/admin/messages');
  };

  return (
    <AdminLayout
      activeSection={requestedSection}
      onSelectSection={handleSelectSection}
      unassignedChatsCount={unassignedChatsCount}
      lowStockAlertCount={lowStockAlertCount}
    >
      {!isSectionAllowed ? (
        <div className="max-w-lg mx-auto my-12 p-8 rounded-2xl border border-[#D4A437]/50 bg-[#F5EBD6] dark:bg-[#33060C] text-center space-y-4">
          <ShieldAlert className="w-10 h-10 text-[#8B0F1F] dark:text-[#F2C96B] mx-auto" />
          <h2 className="font-display text-2xl text-[#8B0F1F] dark:text-[#F2C96B]">No Access</h2>
          <p className="text-xs leading-relaxed opacity-85">
            Your staff account does not have permission to view this section. Please contact an Administrator if you need access.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            {firstPermittedSection && firstPermittedSection !== requestedSection ? (
              <button
                type="button"
                onClick={() => handleSelectSection(firstPermittedSection)}
                className="px-4 py-2 rounded-md bg-[#8B0F1F] text-[#FBF4E4] text-xs font-semibold border border-[#D4A437] cursor-pointer"
              >
                Go to Permitted Section
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate('/')}
                className="px-4 py-2 rounded-md bg-[#8B0F1F] text-[#FBF4E4] text-xs font-semibold border border-[#D4A437] cursor-pointer"
              >
                Return to Storefront
              </button>
            )}
          </div>
        </div>
      ) : (
        <>
          {requestedSection === 'dashboard' && (
            <AdminDashboardView
              orders={orders}
              customers={customers}
              loading={loading}
              onNavigateSection={handleSelectSection}
              onRefreshAll={loadAdminRecords}
            />
          )}
          {requestedSection === 'culture' && <AdminCultureView />}
          {requestedSection === 'gallery' && <AdminGalleryView />}
          {requestedSection === 'shop' && <AdminShopView />}
          {requestedSection === 'inventory' && <AdminInventoryView />}
          {requestedSection === 'orders' && (
            <AdminOrdersView
              orders={orders}
              onRefresh={loadAdminRecords}
              initialSearch={ordersInitialSearch}
            />
          )}
          {requestedSection === 'sales' && <AdminSalesView orders={orders} />}
          {requestedSection === 'reports' && (
            <AdminReportsView orders={orders} customers={customers} />
          )}
          {requestedSection === 'customers' && (
            <AdminCustomersView
              customers={customers}
              orders={orders}
              onNavigateMessagesForCustomer={handleNavigateMessagesForCustomer}
            />
          )}
          {requestedSection === 'messages' && (
            <AdminInboxView
              messages={messages}
              subscribers={subscribers}
              orders={orders}
              customers={customers}
              onRefresh={loadAdminRecords}
              onNavigateOrdersForCustomer={handleNavigateOrdersForCustomer}
              initialSearch={messagesInitialSearch}
            />
          )}
          {requestedSection === 'staff' && isAdmin && (
            <AdminStaffView customers={customers} onRefreshAll={loadAdminRecords} />
          )}
          {requestedSection === 'activity' && isAdmin && <AdminActivityView />}
          {requestedSection === 'settings' && isAdmin && <AdminSettingsView />}
        </>
      )}
    </AdminLayout>
  );
};
