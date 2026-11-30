import React, { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Download } from 'lucide-react';
import { useData } from '../../contexts/DataContext';
import { exportToCsv } from '../../lib/adminUtils';
import { OrderRecord, OrderStatus, UserProfile } from '../../types/heritage';

export const AdminSalesView: React.FC<{ orders: OrderRecord[] }> = ({ orders }) => {
  const { allProducts } = useData();
  const [period, setPeriod] = useState<'day' | 'week' | 'month'>('week');

  const validOrders = useMemo(() => orders.filter((o) => o.status !== 'cancelled'), [orders]);

  const now = Date.now();
  const dayMs = 86400000;

  const salesToday = useMemo(
    () =>
      validOrders
        .filter((o) => now - new Date(o.createdAt).getTime() <= dayMs)
        .reduce((s, o) => s + o.total, 0),
    [validOrders, now]
  );

  const salesWeek = useMemo(
    () =>
      validOrders
        .filter((o) => now - new Date(o.createdAt).getTime() <= 7 * dayMs)
        .reduce((s, o) => s + o.total, 0),
    [validOrders, now]
  );

  const salesMonth = useMemo(
    () =>
      validOrders
        .filter((o) => now - new Date(o.createdAt).getTime() <= 30 * dayMs)
        .reduce((s, o) => s + o.total, 0),
    [validOrders, now]
  );

  const totalRevenue = useMemo(() => validOrders.reduce((s, o) => s + o.total, 0), [validOrders]);
  const aov = validOrders.length > 0 ? Math.round(totalRevenue / validOrders.length) : 0;

  const chartData = useMemo(() => {
    const count = period === 'day' ? 7 : period === 'week' ? 14 : 30;
    const pts: Array<{ label: string; revenue: number; orders: number }> = [];
    for (let i = count - 1; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      const dayList = validOrders.filter((o) => (o.createdAt || '').startsWith(iso));
      pts.push({
        label: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        revenue: dayList.reduce((s, o) => s + o.total, 0),
        orders: dayList.length,
      });
    }
    return pts;
  }, [period, validOrders]);

  const { topProducts, topCategories } = useMemo(() => {
    const prodMap = new Map<string, { name: string; qty: number; revenue: number }>();
    const catMap = new Map<string, { category: string; qty: number; revenue: number }>();
    const productCategoryLookup = new Map(allProducts.map((p) => [p.id, p.category]));

    validOrders.forEach((o) => {
      o.items.forEach((item) => {
        const curP = prodMap.get(item.productId) || { name: item.name, qty: 0, revenue: 0 };
        curP.qty += item.qty;
        curP.revenue += item.price * item.qty;
        prodMap.set(item.productId, curP);

        const cat = item.category || productCategoryLookup.get(item.productId) || 'Heritage Pieces';
        const curC = catMap.get(cat) || { category: cat, qty: 0, revenue: 0 };
        curC.qty += item.qty;
        curC.revenue += item.price * item.qty;
        catMap.set(cat, curC);
      });
    });

    return {
      topProducts: Array.from(prodMap.values()).sort((a, b) => b.revenue - a.revenue).slice(0, 8),
      topCategories: Array.from(catMap.values()).sort((a, b) => b.revenue - a.revenue),
    };
  }, [allProducts, validOrders]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C]">
          <p className="text-xs opacity-75">Today&apos;s Revenue</p>
          <p className="font-display text-2xl font-bold tabular-nums text-[#8B0F1F] dark:text-[#F2C96B] mt-1">
            ₱{salesToday.toLocaleString()}
          </p>
        </div>
        <div className="p-5 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C]">
          <p className="text-xs opacity-75">7-Day Revenue</p>
          <p className="font-display text-2xl font-bold tabular-nums text-[#8B0F1F] dark:text-[#F2C96B] mt-1">
            ₱{salesWeek.toLocaleString()}
          </p>
        </div>
        <div className="p-5 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C]">
          <p className="text-xs opacity-75">30-Day Revenue</p>
          <p className="font-display text-2xl font-bold tabular-nums text-[#8B0F1F] dark:text-[#F2C96B] mt-1">
            ₱{salesMonth.toLocaleString()}
          </p>
        </div>
        <div className="p-5 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C]">
          <p className="text-xs opacity-75">Average Order Value</p>
          <p className="font-display text-2xl font-bold tabular-nums mt-1">
            ₱{aov.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Revenue Chart */}
      <div className="p-6 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-lg text-[#8B0F1F] dark:text-[#F2C96B]">Revenue Over Time</h2>
            <p className="text-xs opacity-75">Excludes cancelled orders</p>
          </div>
          <div className="flex gap-1.5">
            {(
              [
                { id: 'day', label: '7 Days' },
                { id: 'week', label: '14 Days' },
                { id: 'month', label: '30 Days' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPeriod(opt.id)}
                className={`px-3 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                  period === opt.id
                    ? 'bg-[#8B0F1F] text-[#FBF4E4]'
                    : 'border border-[#D4A437]/40'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="salesGradGold" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#D4A437" stopOpacity={0.55} />
                  <stop offset="95%" stopColor="#8B0F1F" stopOpacity={0.05} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(212,164,55,0.2)" />
              <XAxis dataKey="label" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="#8B0F1F"
                strokeWidth={2}
                fill="url(#salesGradGold)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Top Categories & Top Products */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 p-6 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] space-y-4">
          <h3 className="font-display text-lg text-[#8B0F1F] dark:text-[#F2C96B]">Revenue by Category</h3>
          {topCategories.length === 0 ? (
            <p className="text-xs opacity-75">No completed sales data yet.</p>
          ) : (
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={topCategories}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(212,164,55,0.2)" />
                  <XAxis dataKey="category" tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="revenue" fill="#8B0F1F" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="lg:col-span-6 p-6 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] space-y-4">
          <h3 className="font-display text-lg text-[#8B0F1F] dark:text-[#F2C96B]">Top Products</h3>
          {topProducts.length === 0 ? (
            <p className="text-xs opacity-75">No product sales recorded yet.</p>
          ) : (
            <ul className="divide-y divide-[#D4A437]/25 text-xs">
              {topProducts.map((item) => (
                <li key={item.name} className="py-2.5 flex items-center justify-between gap-4">
                  <span className="font-medium truncate">{item.name}</span>
                  <span className="tabular-nums font-semibold shrink-0">
                    {item.qty} pcs · ₱{item.revenue.toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};

export const AdminReportsView: React.FC<{
  orders: OrderRecord[];
  customers: UserProfile[];
}> = ({ orders, customers }) => {
  const [startDate, setStartDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - 30);
    return d.toISOString().slice(0, 10);
  });
  const [endDate, setEndDate] = useState(() => new Date().toISOString().slice(0, 10));

  const rangedOrders = useMemo(() => {
    return orders.filter((o) => {
      const dateStr = (o.createdAt || '').slice(0, 10);
      if (!dateStr) return false;
      if (startDate && dateStr < startDate) return false;
      if (endDate && dateStr > endDate) return false;
      return true;
    });
  }, [orders, startDate, endDate]);

  const validRanged = useMemo(
    () => rangedOrders.filter((o) => o.status !== 'cancelled'),
    [rangedOrders]
  );

  const summary = useMemo(() => {
    const revenue = validRanged.reduce((s, o) => s + o.total, 0);
    const shipping = validRanged.reduce((s, o) => s + (o.shippingFee || 0), 0);
    const discounts = validRanged.reduce((s, o) => s + (o.discount || 0), 0);
    const byStatus: Record<OrderStatus, number> = {
      pending: 0,
      confirmed: 0,
      packed: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0,
    };
    rangedOrders.forEach((o) => {
      byStatus[o.status] = (byStatus[o.status] || 0) + 1;
    });
    return { revenue, shipping, discounts, byStatus };
  }, [rangedOrders, validRanged]);

  const productPerf = useMemo(() => {
    const map = new Map<string, { name: string; units: number; revenue: number }>();
    validRanged.forEach((o) => {
      o.items.forEach((item) => {
        const cur = map.get(item.productId) || { name: item.name, units: 0, revenue: 0 };
        cur.units += item.qty;
        cur.revenue += item.price * item.qty;
        map.set(item.productId, cur);
      });
    });
    return Array.from(map.values()).sort((a, b) => b.revenue - a.revenue);
  }, [validRanged]);

  const newCustomersInRange = useMemo(() => {
    return customers.filter((c) => {
      const dateStr = (c.createdAt || '').slice(0, 10);
      if (!dateStr) return false;
      if (startDate && dateStr < startDate) return false;
      if (endDate && dateStr > endDate) return false;
      return true;
    }).length;
  }, [customers, startDate, endDate]);

  const handleExportOrdersCsv = () => {
    exportToCsv(
      `potre-maamor-orders-${startDate}-to-${endDate}.csv`,
      ['Order ID', 'Date', 'Customer', 'Email', 'Phone', 'Payment Method', 'Payment Status', 'Order Status', 'Subtotal', 'Discount', 'Shipping', 'Total'],
      rangedOrders.map((o) => [
        o.id,
        o.createdAt,
        o.customerName,
        o.email,
        o.phone,
        o.paymentMethod,
        o.paymentStatus,
        o.status,
        o.subtotal,
        o.discount || 0,
        o.shippingFee,
        o.total,
      ])
    );
  };

  const handleExportProductsCsv = () => {
    exportToCsv(
      `potre-maamor-product-performance-${startDate}-to-${endDate}.csv`,
      ['Product Name', 'Units Sold', 'Revenue (PHP)'],
      productPerf.map((p) => [p.name, p.units, p.revenue])
    );
  };

  return (
    <div className="space-y-6">
      {/* Date Range Controls & Exports */}
      <div className="p-5 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label className="block text-[11px] font-semibold mb-1">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold mb-1">End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={handleExportOrdersCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#8B0F1F] text-[#FBF4E4] text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-[#F2C96B]" /> Export Orders CSV
          </button>
          <button
            type="button"
            onClick={handleExportProductsCsv}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md border border-[#D4A437] text-xs font-semibold cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Export Product Report CSV
          </button>
        </div>
      </div>

      {/* Report Summary Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C]">
          <p className="text-xs opacity-75">Net Period Revenue</p>
          <p className="font-display text-2xl font-bold tabular-nums text-[#8B0F1F] dark:text-[#F2C96B] mt-1">
            ₱{summary.revenue.toLocaleString()}
          </p>
        </div>
        <div className="p-5 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C]">
          <p className="text-xs opacity-75">Orders in Range</p>
          <p className="font-display text-2xl font-bold tabular-nums mt-1">{rangedOrders.length}</p>
        </div>
        <div className="p-5 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C]">
          <p className="text-xs opacity-75">Coupon Discounts Applied</p>
          <p className="font-display text-2xl font-bold tabular-nums mt-1">
            ₱{summary.discounts.toLocaleString()}
          </p>
        </div>
        <div className="p-5 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C]">
          <p className="text-xs opacity-75">New Customers Joined</p>
          <p className="font-display text-2xl font-bold tabular-nums mt-1">{newCustomersInRange}</p>
        </div>
      </div>

      {/* Orders by Status + Product Performance */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 p-6 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] space-y-3">
          <h3 className="font-display text-lg text-[#8B0F1F] dark:text-[#F2C96B]">Orders by Status</h3>
          <ul className="divide-y divide-[#D4A437]/25 text-xs">
            {(Object.entries(summary.byStatus) as Array<[OrderStatus, number]>).map(([status, count]) => (
              <li key={status} className="py-2 flex justify-between">
                <span className="capitalize">{status}</span>
                <strong className="tabular-nums">{count}</strong>
              </li>
            ))}
          </ul>
        </div>

        <div className="lg:col-span-8 p-6 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] space-y-3">
          <h3 className="font-display text-lg text-[#8B0F1F] dark:text-[#F2C96B]">Product Performance</h3>
          {productPerf.length === 0 ? (
            <p className="text-xs opacity-75">No non-cancelled item sales in this date window.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-[#D4A437]/30 opacity-75">
                    <th className="py-2 pr-4">Piece</th>
                    <th className="py-2 pr-4 text-right">Units Sold</th>
                    <th className="py-2 text-right">Revenue</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D4A437]/20">
                  {productPerf.map((p) => (
                    <tr key={p.name}>
                      <td className="py-2.5 pr-4 font-medium">{p.name}</td>
                      <td className="py-2.5 pr-4 text-right tabular-nums">{p.units}</td>
                      <td className="py-2.5 text-right font-semibold tabular-nums">
                        ₱{p.revenue.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
