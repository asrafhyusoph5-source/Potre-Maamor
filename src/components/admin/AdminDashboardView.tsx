import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { AlertTriangle, Database, Package, ShoppingBag, TrendingUp, Users } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import { formatFirestoreError, seedInitialContentToFirestore } from '../../lib/adminUtils';
import { OrderRecord, UserProfile } from '../../types/heritage';
import { AdminSection } from './AdminLayout';

interface AdminDashboardViewProps {
  orders: OrderRecord[];
  customers: UserProfile[];
  loading: boolean;
  onNavigateSection: (section: AdminSection) => void;
  onRefreshAll: () => Promise<void>;
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  orders,
  customers,
  loading,
  onNavigateSection,
  onRefreshAll,
}) => {
  const { profile, isAdmin, canAccess } = useAuth();
  const { allProducts, isSeeded, refreshData } = useData();
  const { showToast, confirm } = useToast();
  const [seeding, setSeeding] = useState(false);

  const validOrders = useMemo(() => orders.filter((o) => o.status !== 'cancelled'), [orders]);
  const totalSales = useMemo(
    () => validOrders.reduce((sum, o) => sum + (o.total || 0), 0),
    [validOrders]
  );

  const todayIso = new Date().toISOString().slice(0, 10);
  const ordersToday = useMemo(
    () => orders.filter((o) => (o.createdAt || '').startsWith(todayIso)).length,
    [orders, todayIso]
  );
  const pendingOrders = useMemo(
    () => orders.filter((o) => o.status === 'pending').length,
    [orders]
  );

  const lowStockProducts = useMemo(
    () =>
      allProducts.filter((p) => {
        const st = p.stock ?? 0;
        const th = p.lowStockThreshold ?? 5;
        return st <= th;
      }),
    [allProducts]
  );

  const outOfStockCount = useMemo(
    () => allProducts.filter((p) => (p.stock ?? 0) <= 0).length,
    [allProducts]
  );

  const bestSellers = useMemo(() => {
    const map = new Map<string, { name: string; qty: number; revenue: number }>();
    validOrders.forEach((o) => {
      o.items.forEach((item) => {
        const cur = map.get(item.productId) || { name: item.name, qty: 0, revenue: 0 };
        cur.qty += item.qty;
        cur.revenue += item.price * item.qty;
        map.set(item.productId, cur);
      });
    });
    return Array.from(map.values())
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 5);
  }, [validOrders]);

  const chartData = useMemo(() => {
    const days: Array<{ label: string; date: string; sales: number }> = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
      const daySales = validOrders
        .filter((o) => (o.createdAt || '').startsWith(iso))
        .reduce((s, o) => s + (o.total || 0), 0);
      days.push({ label, date: iso, sales: daySales });
    }
    return days;
  }, [validOrders]);

  const handleSeed = async () => {
    const ok = await confirm({
      title: 'Import Site Content into Firestore?',
      message:
        'This uploads all 10 Culture Hub chapters, 20 Heritage Shop products, 8 gallery plates, Voices of Lanao, 24 glossary terms, default site settings, and a sample RANAO10 coupon into Cloud Firestore.',
      confirmLabel: 'Import Content',
    });
    if (!ok) return;

    setSeeding(true);
    try {
      await seedInitialContentToFirestore(profile?.email || 'admin');
      await refreshData();
      await onRefreshAll();
      showToast('Site content imported into Firestore successfully!', 'success');
    } catch (err) {
      showToast(formatFirestoreError(err, 'import site content'), 'error');
    } finally {
      setSeeding(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map((n) => (
            <div key={n} className="h-28 rounded-xl bg-[#F5EBD6] dark:bg-[#33060C] animate-pulse" />
          ))}
        </div>
        <div className="h-72 rounded-xl bg-[#F5EBD6] dark:bg-[#33060C] animate-pulse" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Seed Banner (Admin Only) */}
      {isAdmin && (
        <div className="p-5 rounded-xl border border-[#D4A437]/45 bg-[#4A0A12] text-[#FBF4E4] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#F2C96B] uppercase tracking-wider">
              <Database className="w-4 h-4" />
              <span>Firestore Content Sync</span>
            </div>
            <p className="text-sm text-[#F5EBD6]/90">
              {isSeeded
                ? 'Firestore collections are active. You can re-import default chapters, categories, products, gallery, glossary, suppliers, and settings anytime.'
                : 'Your Firestore database is ready to be populated. Import the current site chapters, categories, products, gallery, and glossary in one click.'}
            </p>
          </div>
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeed}
            className="px-4 py-2.5 rounded-md bg-[#D4A437] hover:bg-[#F2C96B] disabled:opacity-60 text-[#2A070C] text-xs font-bold whitespace-nowrap cursor-pointer shrink-0"
          >
            {seeding ? 'Importing...' : 'Import current site content into Firestore'}
          </button>
        </div>
      )}

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="p-5 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C]">
          <div className="flex items-center justify-between text-xs text-[#5C3A3F] dark:text-[#F5EBD6]/70">
            <span>Total Sales</span>
            <TrendingUp className="w-4 h-4 text-[#8B0F1F] dark:text-[#F2C96B]" />
          </div>
          <p className="font-display text-2xl font-bold tabular-nums text-[#8B0F1F] dark:text-[#F2C96B] mt-2">
            ₱{totalSales.toLocaleString()}
          </p>
        </div>

        <div className="p-5 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C]">
          <div className="flex items-center justify-between text-xs text-[#5C3A3F] dark:text-[#F5EBD6]/70">
            <span>Orders Today</span>
            <ShoppingBag className="w-4 h-4 text-[#8B0F1F] dark:text-[#F2C96B]" />
          </div>
          <p className="font-display text-2xl font-bold tabular-nums mt-2">{ordersToday}</p>
        </div>

        <button
          type="button"
          onClick={() => onNavigateSection('orders')}
          className="text-left p-5 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] hover:border-[#D4A437] cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-[#5C3A3F] dark:text-[#F5EBD6]/70">
            <span>Pending Orders</span>
            <Package className="w-4 h-4 text-[#B45309] dark:text-[#F2C96B]" />
          </div>
          <p className="font-display text-2xl font-bold tabular-nums mt-2">{pendingOrders}</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateSection('customers')}
          className="text-left p-5 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] hover:border-[#D4A437] cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-[#5C3A3F] dark:text-[#F5EBD6]/70">
            <span>Total Customers</span>
            <Users className="w-4 h-4 text-[#1E7F74] dark:text-[#F2C96B]" />
          </div>
          <p className="font-display text-2xl font-bold tabular-nums mt-2">{customers.length}</p>
        </button>

        <button
          type="button"
          onClick={() => onNavigateSection(canAccess('inventory') ? 'inventory' : 'shop')}
          className="text-left p-5 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] hover:border-[#D4A437] cursor-pointer"
        >
          <div className="flex items-center justify-between text-xs text-[#5C3A3F] dark:text-[#F5EBD6]/70">
            <span>Stock Alerts</span>
            <AlertTriangle className="w-4 h-4 text-[#8B0F1F] dark:text-[#F2C96B]" />
          </div>
          <p className="font-display text-2xl font-bold tabular-nums mt-2">
            {lowStockProducts.length}
            {outOfStockCount > 0 && (
              <span className="text-xs font-sans font-semibold text-[#8B0F1F] dark:text-[#F2C96B] ml-2">
                ({outOfStockCount} out)
              </span>
            )}
          </p>
        </button>
      </div>

      {/* 7-Day Sales Chart + Best Sellers */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 p-6 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-display text-lg text-[#8B0F1F] dark:text-[#F2C96B]">7-Day Sales Trend</h2>
              <p className="text-xs text-[#5C3A3F] dark:text-[#F5EBD6]/70">Non-cancelled orders in PHP</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigateSection('sales')}
              className="text-xs font-semibold text-[#8B0F1F] dark:text-[#F2C96B] hover:underline cursor-pointer"
            >
              Full Sales View
            </button>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="crimsonSalesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#D4A437" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="#8B0F1F" stopOpacity={0.05} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(212,164,55,0.2)" />
                <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} />
                <Tooltip />
                <Area
                  type="monotone"
                  dataKey="sales"
                  stroke="#8B0F1F"
                  strokeWidth={2}
                  fill="url(#crimsonSalesGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 p-6 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] space-y-4">
          <h2 className="font-display text-lg text-[#8B0F1F] dark:text-[#F2C96B]">Best-Selling Pieces</h2>
          {bestSellers.length === 0 ? (
            <p className="text-xs text-[#5C3A3F] dark:text-[#F5EBD6]/75">
              Sales rankings will populate as patrons place orders.
            </p>
          ) : (
            <ul className="divide-y divide-[#D4A437]/25">
              {bestSellers.map((b) => (
                <li key={b.name} className="py-2.5 flex items-center justify-between text-xs gap-2">
                  <span className="font-medium truncate">{b.name}</span>
                  <span className="tabular-nums font-semibold shrink-0">
                    {b.qty} sold · ₱{b.revenue.toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          )}

          {lowStockProducts.length > 0 && (
            <div className="pt-4 border-t border-[#D4A437]/25 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#8B0F1F] dark:text-[#F2C96B]">
                  Low &amp; Out-of-Stock Alerts
                </h3>
                {canAccess('inventory') && (
                  <button
                    type="button"
                    onClick={() => onNavigateSection('inventory')}
                    className="text-[11px] font-semibold text-[#8B0F1F] dark:text-[#F2C96B] hover:underline cursor-pointer"
                  >
                    Open Inventory
                  </button>
                )}
              </div>
              <ul className="space-y-1 text-xs">
                {lowStockProducts.slice(0, 5).map((p) => (
                  <li key={p.id} className="flex justify-between gap-2">
                    <span className="truncate">{p.name}</span>
                    <span className="tabular-nums font-semibold text-[#8B0F1F] dark:text-[#F2C96B] shrink-0">
                      {(p.stock ?? 0) <= 0 ? 'Sold out' : `${p.stock} left`}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>

      {/* Recent Orders */}
      <div className="p-6 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-lg text-[#8B0F1F] dark:text-[#F2C96B]">Recent Orders</h2>
          <button
            type="button"
            onClick={() => onNavigateSection('orders')}
            className="text-xs font-semibold text-[#8B0F1F] dark:text-[#F2C96B] hover:underline cursor-pointer"
          >
            Manage All Orders
          </button>
        </div>

        {orders.length === 0 ? (
          <p className="text-xs text-[#5C3A3F] dark:text-[#F5EBD6]/75">No orders recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-[#D4A437]/30 text-[#5C3A3F] dark:text-[#F5EBD6]/70">
                  <th className="py-2 pr-4">Order ID</th>
                  <th className="py-2 pr-4">Customer</th>
                  <th className="py-2 pr-4">Date</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D4A437]/20">
                {orders.slice(0, 6).map((o) => (
                  <tr key={o.id} className="hover:bg-[#8B0F1F]/5">
                    <td className="py-2.5 pr-4 font-semibold tabular-nums">{o.id}</td>
                    <td className="py-2.5 pr-4">{o.customerName}</td>
                    <td className="py-2.5 pr-4 tabular-nums">
                      {new Date(o.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-2.5 pr-4 capitalize font-medium">{o.status}</td>
                    <td className="py-2.5 text-right font-semibold tabular-nums">
                      ₱{o.total.toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
