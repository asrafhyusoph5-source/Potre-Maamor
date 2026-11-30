import React, { useCallback, useEffect, useState } from 'react';
import { collection, getDocs, query, where } from 'firebase/firestore';
import { useNavigate, useParams } from 'react-router-dom';
import { db } from '../firebase';
import {
  ActivityLog,
  ContactMessage,
  NewsletterSubscriber,
  OrderRecord,
  UserProfile,
} from '../types/heritage';
import { AdminLayout, AdminSection } from '../components/admin/AdminLayout';
import { AdminDashboardView } from '../components/admin/AdminDashboardView';
import { AdminCultureView } from '../components/admin/AdminCultureView';
import { AdminGalleryView } from '../components/admin/AdminGalleryView';
import { AdminShopView } from '../components/admin/AdminShopView';
import { AdminOrdersView } from '../components/admin/AdminOrdersView';
import { AdminReportsView, AdminSalesView } from '../components/admin/AdminSalesReportsView';
import {
  AdminCustomersView,
  AdminMessagesView,
  AdminSettingsView,
} from '../components/admin/AdminCustomersMessagesSettings';

const VALID_SECTIONS: AdminSection[] = [
  'dashboard',
  'culture',
  'gallery',
  'shop',
  'orders',
  'sales',
  'reports',
  'customers',
  'messages',
  'settings',
];

export const AdminPage: React.FC = () => {
  const { section } = useParams<{ section?: string }>();
  const navigate = useNavigate();

  const activeSection: AdminSection = VALID_SECTIONS.includes(section as AdminSection)
    ? (section as AdminSection)
    : 'dashboard';

  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [subscribers, setSubscribers] = useState<NewsletterSubscriber[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);

  const loadAdminRecords = useCallback(async () => {
    setLoading(true);
    try {
      const [ordSnap, custSnap, msgSnap, newsSnap, actSnap] = await Promise.all([
        getDocs(collection(db, 'orders')),
        getDocs(query(collection(db, 'users'), where('role', '==', 'customer'))),
        getDocs(collection(db, 'messages')),
        getDocs(collection(db, 'newsletter')),
        getDocs(collection(db, 'activity')),
      ]);

      const ordList = ordSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<OrderRecord, 'id'>),
      }));
      ordList.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      setOrders(ordList);

      const custList = custSnap.docs.map((d) => ({
        uid: d.id,
        ...(d.data() as Omit<UserProfile, 'uid'>),
      }));
      custList.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      setCustomers(custList);

      const msgList = msgSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ContactMessage, 'id'>),
      }));
      msgList.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      setMessages(msgList);

      const subList = newsSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<NewsletterSubscriber, 'id'>),
      }));
      subList.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      setSubscribers(subList);

      const actList = actSnap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ActivityLog, 'id'>),
      }));
      actList.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
      setActivityLogs(actList);
    } catch {
      // Admin collections remain empty until created
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdminRecords();
  }, [loadAdminRecords]);

  const handleSelectSection = (next: AdminSection) => {
    navigate(next === 'dashboard' ? '/admin' : `/admin/${next}`);
  };

  return (
    <AdminLayout activeSection={activeSection} onSelectSection={handleSelectSection}>
      {activeSection === 'dashboard' && (
        <AdminDashboardView
          orders={orders}
          customers={customers}
          loading={loading}
          onNavigateSection={handleSelectSection}
          onRefreshAll={loadAdminRecords}
        />
      )}
      {activeSection === 'culture' && <AdminCultureView />}
      {activeSection === 'gallery' && <AdminGalleryView />}
      {activeSection === 'shop' && <AdminShopView />}
      {activeSection === 'orders' && (
        <AdminOrdersView orders={orders} onRefresh={loadAdminRecords} />
      )}
      {activeSection === 'sales' && <AdminSalesView orders={orders} />}
      {activeSection === 'reports' && (
        <AdminReportsView orders={orders} customers={customers} />
      )}
      {activeSection === 'customers' && (
        <AdminCustomersView customers={customers} orders={orders} />
      )}
      {activeSection === 'messages' && (
        <AdminMessagesView
          messages={messages}
          subscribers={subscribers}
          onRefresh={loadAdminRecords}
        />
      )}
      {activeSection === 'settings' && <AdminSettingsView activityLogs={activityLogs} />}
    </AdminLayout>
  );
};
