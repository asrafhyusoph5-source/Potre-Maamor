import React, { useEffect, useMemo, useState } from 'react';
import { collection, doc, getDoc, updateDoc, writeBatch } from 'firebase/firestore';
import {
  Check,
  Copy,
  ExternalLink,
  MapPin,
  Package,
  Printer,
  Search,
  X,
} from 'lucide-react';
import { db } from '../../firebase';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import { formatFirestoreError, logAdminActivity } from '../../lib/adminUtils';
import {
  buildGoogleMapsLink,
  extractOrderLocation,
  formatOrderAddress,
} from '../../lib/addressUtils';
import { LeafletMapView } from '../LeafletMapView';
import { OrderRecord, OrderStatus, Product } from '../../types/heritage';

interface AdminOrdersViewProps {
  orders: OrderRecord[];
  onRefresh: () => Promise<void>;
  initialSearch?: string;
}

const ALL_STATUSES: OrderStatus[] = [
  'pending',
  'confirmed',
  'packed',
  'shipped',
  'delivered',
  'cancelled',
];

const TIMELINE_STEPS: OrderStatus[] = [
  'pending',
  'confirmed',
  'packed',
  'shipped',
  'delivered',
];

const FULFILLED_STOCK_STATUSES: OrderStatus[] = ['confirmed', 'packed', 'shipped', 'delivered'];

const STATUS_BADGE_STYLES: Record<OrderStatus, string> = {
  pending: 'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-700',
  confirmed: 'bg-blue-100 text-blue-900 border-blue-300 dark:bg-blue-950/60 dark:text-blue-200 dark:border-blue-700',
  packed: 'bg-purple-100 text-purple-900 border-purple-300 dark:bg-purple-950/60 dark:text-purple-200 dark:border-purple-700',
  shipped: 'bg-teal-100 text-teal-900 border-teal-300 dark:bg-teal-950/60 dark:text-teal-200 dark:border-teal-700',
  delivered: 'bg-green-100 text-green-900 border-green-300 dark:bg-green-950/60 dark:text-green-200 dark:border-green-700',
  cancelled: 'bg-red-100 text-red-900 border-red-300 dark:bg-red-950/60 dark:text-red-200 dark:border-red-700',
};

export const AdminOrdersView: React.FC<AdminOrdersViewProps> = ({
  orders,
  onRefresh,
  initialSearch = '',
}) => {
  const { user, profile } = useAuth();
  const { refreshData } = useData();
  const { showToast } = useToast();

  const [search, setSearch] = useState(initialSearch);
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [paymentFilter, setPaymentFilter] = useState<'all' | 'paid' | 'unpaid'>('all');
  const [dateFilter, setDateFilter] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);
  const [internalNotes, setInternalNotes] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (initialSearch) {
      setSearch(initialSearch);
    }
  }, [initialSearch]);

  const statusCounts = useMemo(() => {
    const counts: Record<'all' | OrderStatus, number> = {
      all: orders.length,
      pending: 0,
      confirmed: 0,
      packed: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0,
    };
    orders.forEach((o) => {
      if (o.status in counts) {
        counts[o.status] += 1;
      }
    });
    return counts;
  }, [orders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      const sMatch = statusFilter === 'all' || o.status === statusFilter;
      const pMatch = paymentFilter === 'all' || o.paymentStatus === paymentFilter;
      const dMatch = !dateFilter || (o.createdAt || '').startsWith(dateFilter);
      const addrText = formatOrderAddress(o.shippingAddress).toLowerCase();
      const qMatch =
        !q ||
        o.id.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.email.toLowerCase().includes(q) ||
        o.phone.toLowerCase().includes(q) ||
        addrText.includes(q);
      return sMatch && pMatch && dMatch && qMatch;
    });
  }, [orders, search, statusFilter, paymentFilter, dateFilter]);

  const openOrderDetail = (order: OrderRecord) => {
    setSelectedOrder(order);
    setInternalNotes(order.internalNotes || '');
  };

  const handleCopyAddress = async (addrText: string) => {
    try {
      await navigator.clipboard.writeText(addrText);
      showToast('Shipping address copied to clipboard.', 'success');
    } catch {
      showToast('Could not copy address automatically.', 'error');
    }
  };

  const handleUpdateOrder = async (
    order: OrderRecord,
    patch: Partial<Pick<OrderRecord, 'status' | 'paymentStatus' | 'internalNotes'>>
  ) => {
    setSaving(true);
    const now = new Date().toISOString();

    try {
      const nextStatus = patch.status ?? order.status;
      const shouldDeductStock =
        patch.status !== undefined &&
        !order.stockDeducted &&
        FULFILLED_STOCK_STATUSES.includes(nextStatus);

      const shouldRestoreStock =
        patch.status === 'cancelled' && order.stockDeducted === true;

      if (shouldDeductStock || shouldRestoreStock) {
        const qtyByProduct = new Map<string, number>();
        order.items.forEach((item) => {
          qtyByProduct.set(item.productId, (qtyByProduct.get(item.productId) || 0) + item.qty);
        });

        const productMap = new Map<string, Product>();
        for (const pid of qtyByProduct.keys()) {
          const pSnap = await getDoc(doc(db, 'products', pid));
          if (pSnap.exists()) {
            productMap.set(pid, { id: pSnap.id, ...(pSnap.data() as Omit<Product, 'id'>) });
          }
        }

        if (shouldDeductStock) {
          for (const [pid, neededQty] of qtyByProduct.entries()) {
            const prod = productMap.get(pid);
            if (!prod) {
              showToast(`Cannot confirm: product (${pid}) no longer exists in catalog.`, 'error');
              setSaving(false);
              return;
            }
            const avail = typeof prod.stock === 'number' ? prod.stock : 0;
            if (avail < neededQty) {
              showToast(
                `Insufficient stock for "${prod.name}": ${avail} available, ${neededQty} ordered.`,
                'error'
              );
              setSaving(false);
              return;
            }
          }
        }

        const batch = writeBatch(db);
        const runningStock = new Map<string, number>();
        productMap.forEach((p, pid) => {
          runningStock.set(pid, typeof p.stock === 'number' ? p.stock : 0);
        });

        order.items.forEach((item) => {
          const prod = productMap.get(item.productId);
          if (!prod) return;
          const before = runningStock.get(item.productId) ?? 0;
          const delta = shouldDeductStock ? -item.qty : item.qty;
          const after = Math.max(0, before + delta);
          runningStock.set(item.productId, after);

          batch.set(doc(collection(db, 'stockMovements')), {
            productId: item.productId,
            productName: item.name,
            variant: item.variant || 'Standard',
            change: delta,
            before,
            after,
            reason: shouldDeductStock ? 'Order Confirmed' : 'Order Cancelled',
            note: `Order ${order.id}`,
            byUid: user?.uid || '',
            byName: profile?.name || profile?.email || 'Staff',
            createdAt: now,
          });
        });

        // Update each product using strictly allowed inventory keys only
        for (const [pid, finalStock] of runningStock.entries()) {
          batch.update(doc(db, 'products', pid), {
            stock: finalStock,
            updatedAt: now,
          });
        }

        const orderPatch = {
          ...patch,
          stockDeducted: shouldDeductStock ? true : false,
        };
        batch.update(doc(db, 'orders', order.id), orderPatch);
        await batch.commit();

        await logAdminActivity(
          profile?.email || 'staff',
          shouldDeductStock ? 'Confirmed Order & Deducted Stock' : 'Cancelled Order & Restored Stock',
          `${order.id} -> ${nextStatus}`,
          profile?.name
        );

        await Promise.all([onRefresh(), refreshData()]);
        if (selectedOrder && selectedOrder.id === order.id) {
          setSelectedOrder({ ...selectedOrder, ...orderPatch });
        }
        showToast(
          shouldDeductStock
            ? 'Order confirmed and stock deducted.'
            : 'Order cancelled and stock restored.',
          'success'
        );
      } else {
        await updateDoc(doc(db, 'orders', order.id), patch);
        await logAdminActivity(
          profile?.email || 'staff',
          'Updated Order',
          `${order.id}: ${JSON.stringify(patch)}`,
          profile?.name
        );
        await onRefresh();
        if (selectedOrder && selectedOrder.id === order.id) {
          setSelectedOrder({ ...selectedOrder, ...patch });
        }
        showToast('Order updated.', 'success');
      }
    } catch (err) {
      showToast(formatFirestoreError(err, 'update order'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const selectedAddressText = selectedOrder ? formatOrderAddress(selectedOrder.shippingAddress) : '';
  const selectedLocation = selectedOrder ? extractOrderLocation(selectedOrder) : null;
  const selectedStructuredAddr =
    selectedOrder && typeof selectedOrder.shippingAddress !== 'string'
      ? selectedOrder.shippingAddress
      : null;

  return (
    <div className="space-y-6">
      {/* Status Tabs Across Top */}
      <div className="flex flex-wrap gap-2">
        {(['all', ...ALL_STATUSES] as Array<'all' | OrderStatus>).map((st) => {
          const active = statusFilter === st;
          const count = statusCounts[st];
          return (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-semibold capitalize transition-all cursor-pointer ${
                active
                  ? 'bg-[#8B0F1F] text-[#F2C96B] border-[#D4A437] shadow-sm'
                  : 'bg-[#F5EBD6] dark:bg-[#33060C] text-[#2A070C] dark:text-[#F5F1EA] border-[#D4A437]/35 hover:border-[#D4A437]'
              }`}
            >
              <span>{st === 'all' ? 'All Orders' : st}</span>
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] tabular-nums ${
                  active
                    ? 'bg-[#D4A437] text-[#2A070C]'
                    : st === 'all'
                    ? 'bg-[#4A0A12]/10 dark:bg-[#F5EBD6]/15'
                    : STATUS_BADGE_STYLES[st]
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Search & Secondary Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-72 min-w-[220px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-60" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order ID, name, email, address..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
            />
          </div>
          <select
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value as 'all' | 'paid' | 'unpaid')}
            aria-label="Filter by payment status"
            className="px-3 py-2 rounded-lg border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
          >
            <option value="all">All Payments</option>
            <option value="paid">Paid Only</option>
            <option value="unpaid">Unpaid Only</option>
          </select>
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label="Filter by date"
            className="px-3 py-2 rounded-lg border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
          />
        </div>
        <span className="text-xs font-semibold tabular-nums opacity-75">
          Showing {filtered.length} of {orders.length}
        </span>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="p-10 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] text-center space-y-2">
          <Package className="w-9 h-9 mx-auto text-[#D4A437]" />
          <p className="font-display text-base">No orders match these filters</p>
          <p className="text-xs opacity-75">Try clearing your search or selecting another status tab.</p>
        </div>
      ) : (
        <>
          {/* Mobile Cards */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {filtered.map((o) => (
              <article
                key={o.id}
                className="p-4 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] space-y-3 text-xs"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-display text-sm font-bold tabular-nums text-[#8B0F1F] dark:text-[#F2C96B]">
                      {o.id}
                    </p>
                    <p className="font-semibold">{o.customerName}</p>
                    <p className="opacity-75">{new Date(o.createdAt).toLocaleDateString()}</p>
                  </div>
                  <span
                    className={`px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wider ${STATUS_BADGE_STYLES[o.status]}`}
                  >
                    {o.status}
                  </span>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-[#D4A437]/25">
                  <div className="space-y-0.5">
                    <span className="opacity-80">{o.paymentMethod}</span>
                    <div>
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          o.paymentStatus === 'paid'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                            : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200'
                        }`}
                      >
                        {o.paymentStatus}
                      </span>
                    </div>
                  </div>
                  <div className="text-right space-y-1.5">
                    <p className="font-bold text-sm tabular-nums">₱{o.total.toLocaleString()}</p>
                    <button
                      type="button"
                      onClick={() => openOrderDetail(o)}
                      className="px-3.5 py-1.5 rounded-md bg-[#8B0F1F] text-[#FBF4E4] text-xs font-semibold border border-[#D4A437] cursor-pointer"
                    >
                      Inspect
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] overflow-x-auto max-h-[650px]">
            <table className="w-full text-xs text-left">
              <thead className="sticky top-0 z-10 bg-[#4A0A12] text-[#F2C96B]">
                <tr>
                  <th className="py-3 px-4 font-semibold">Order #</th>
                  <th className="py-3 px-4 font-semibold">Customer</th>
                  <th className="py-3 px-4 font-semibold">Date</th>
                  <th className="py-3 px-4 font-semibold">Payment</th>
                  <th className="py-3 px-4 font-semibold">Status</th>
                  <th className="py-3 px-4 font-semibold text-right">Total</th>
                  <th className="py-3 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D4A437]/20">
                {filtered.map((o, idx) => (
                  <tr
                    key={o.id}
                    className={`transition-colors hover:bg-[#8B0F1F]/10 ${
                      idx % 2 === 1 ? 'bg-[#FBF4E4]/45 dark:bg-[#230408]/35' : ''
                    }`}
                  >
                    <td className="py-3 px-4 font-semibold tabular-nums">{o.id}</td>
                    <td className="py-3 px-4">
                      <p className="font-semibold">{o.customerName}</p>
                      <p className="text-[11px] opacity-75">{o.phone || o.email}</p>
                    </td>
                    <td className="py-3 px-4 tabular-nums">
                      {new Date(o.createdAt).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4">
                      <span className="mr-1.5">{o.paymentMethod}</span>
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          o.paymentStatus === 'paid'
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
                            : 'bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-200'
                        }`}
                      >
                        {o.paymentStatus}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`px-2 py-0.5 rounded border text-[10px] font-bold uppercase tracking-wider ${STATUS_BADGE_STYLES[o.status]}`}
                        >
                          {o.status}
                        </span>
                        {o.stockDeducted && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#1E7F74]/15 text-[#1E7F74] dark:text-[#F2C96B]">
                            Stock synced
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right font-bold tabular-nums">
                      ₱{o.total.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => openOrderDetail(o)}
                        className="px-3 py-1.5 rounded border border-[#D4A437]/60 text-xs font-semibold hover:bg-[#8B0F1F] hover:text-[#FBF4E4] cursor-pointer"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Order Detail & Printable Packing Slip Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label={`Order ${selectedOrder.id}`}
        >
          <div className="my-8 max-w-3xl w-full rounded-xl bg-[#FBF4E4] dark:bg-[#2A070C] text-[#2A070C] dark:text-[#F5F1EA] border border-[#D4A437]/50 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-[#4A0A12] text-[#FBF4E4] flex items-center justify-between border-b border-[#D4A437]/30 print:hidden">
              <div>
                <p className="text-[11px] uppercase tracking-widest text-[#F2C96B]">
                  Order Invoice &amp; Fulfillment
                </p>
                <div className="flex items-center gap-2 mt-0.5">
                  <h3 className="font-display text-lg tabular-nums">{selectedOrder.id}</h3>
                  <span
                    className={`px-2 py-0.5 rounded border text-[10px] font-bold uppercase ${STATUS_BADGE_STYLES[selectedOrder.status]}`}
                  >
                    {selectedOrder.status}
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#D4A437] text-[#2A070C] text-xs font-semibold cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Print Packing Slip</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  aria-label="Close order modal"
                  className="p-1.5 rounded hover:bg-[#8B0F1F] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-5 text-xs max-h-[82vh] overflow-y-auto">
              {/* Visual Status Timeline */}
              <div className="p-4 rounded-xl border border-[#D4A437]/30 bg-[#F5EBD6] dark:bg-[#33060C]">
                {selectedOrder.status === 'cancelled' ? (
                  <p className="text-xs font-bold text-[#8B0F1F] dark:text-[#F2C96B]">
                    Order Cancelled {selectedOrder.stockDeducted ? '' : '· Stock Restored / Released'}
                  </p>
                ) : (
                  <div className="grid grid-cols-5 gap-2 text-center">
                    {TIMELINE_STEPS.map((st, idx) => {
                      const activeIdx = TIMELINE_STEPS.indexOf(selectedOrder.status);
                      const reached = idx <= activeIdx;
                      return (
                        <div key={st} className="space-y-1.5">
                          <div className="flex items-center justify-center">
                            <span
                              className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold border ${
                                reached
                                  ? 'bg-[#1E7F74] text-[#FBF4E4] border-[#1E7F74]'
                                  : 'bg-[#FBF4E4] dark:bg-[#230408] border-[#D4A437]/40 opacity-60'
                              }`}
                            >
                              {reached ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                            </span>
                          </div>
                          <span
                            className={`capitalize block text-[11px] ${
                              reached ? 'font-bold text-[#1E7F74] dark:text-[#F2C96B]' : 'opacity-60'
                            }`}
                          >
                            {st}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Customer + Address + Pinned Map */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-6 p-4 rounded-xl border border-[#D4A437]/30 bg-[#F5EBD6] dark:bg-[#33060C] space-y-2">
                  <p className="font-semibold uppercase tracking-wider text-[11px] text-[#8B0F1F] dark:text-[#F2C96B]">
                    Customer &amp; Shipping Details
                  </p>
                  <p className="font-semibold text-sm">{selectedOrder.customerName}</p>
                  <p>{selectedOrder.email}</p>
                  <p>{selectedOrder.phone}</p>

                  <div className="pt-2 border-t border-[#D4A437]/20 space-y-1">
                    {selectedStructuredAddr && (
                      <div className="flex items-center gap-1.5">
                        <span className="px-1.5 py-0.5 rounded bg-[#8B0F1F] text-[#F2C96B] text-[10px] font-bold uppercase">
                          {selectedStructuredAddr.label}
                        </span>
                        <span className="font-semibold">{selectedStructuredAddr.recipient}</span>
                      </div>
                    )}
                    <p className="leading-relaxed">{selectedAddressText || 'No shipping address provided'}</p>
                    {selectedStructuredAddr?.landmark && (
                      <p className="opacity-75">Landmark: {selectedStructuredAddr.landmark}</p>
                    )}
                  </div>

                  <div className="pt-2 flex flex-wrap gap-2 print:hidden">
                    {selectedAddressText && (
                      <button
                        type="button"
                        onClick={() => handleCopyAddress(selectedAddressText)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#D4A437]/60 font-semibold hover:bg-[#8B0F1F]/10 cursor-pointer"
                      >
                        <Copy className="w-3 h-3" />
                        <span>Copy address</span>
                      </button>
                    )}
                    {selectedLocation && (
                      <a
                        href={buildGoogleMapsLink(selectedLocation.lat, selectedLocation.lng)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded border border-[#D4A437]/60 font-semibold text-[#8B0F1F] dark:text-[#F2C96B] hover:bg-[#8B0F1F]/10"
                      >
                        <ExternalLink className="w-3 h-3" />
                        <span>Open in Google Maps</span>
                      </a>
                    )}
                  </div>
                </div>

                <div className="md:col-span-6 p-4 rounded-xl border border-[#D4A437]/30 bg-[#F5EBD6] dark:bg-[#33060C] space-y-2.5">
                  <p className="font-semibold uppercase tracking-wider text-[11px] text-[#8B0F1F] dark:text-[#F2C96B]">
                    Pinned Delivery Location &amp; Order Meta
                  </p>
                  {selectedLocation ? (
                    <div className="space-y-1.5 print:hidden">
                      <LeafletMapView
                        lat={selectedLocation.lat}
                        lng={selectedLocation.lng}
                        zoom={16}
                        interactive={false}
                        popupText={selectedAddressText}
                        heightClass="h-44"
                      />
                      <p className="font-mono text-[11px] opacity-75 tabular-nums">
                        Pin: {selectedLocation.lat.toFixed(6)}, {selectedLocation.lng.toFixed(6)}
                      </p>
                    </div>
                  ) : (
                    <div className="p-3 rounded-lg border border-dashed border-[#D4A437]/45 bg-[#FBF4E4]/60 dark:bg-[#230408]/60 flex items-start gap-2">
                      <MapPin className="w-4 h-4 text-[#D4A437] shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold">No map pin</p>
                        <p className="opacity-75">
                          Placed before interactive map pinning. Use text address: {selectedAddressText || '—'}
                        </p>
                      </div>
                    </div>
                  )}
                  <div className="pt-1 space-y-0.5">
                    <p>Date: {new Date(selectedOrder.createdAt).toLocaleString()}</p>
                    <p>Payment: {selectedOrder.paymentMethod} (<strong className="uppercase">{selectedOrder.paymentStatus}</strong>)</p>
                    <p>Stock Sync: <strong>{selectedOrder.stockDeducted ? 'Deducted from inventory' : 'Pending confirmation'}</strong></p>
                    {selectedOrder.notes && <p>Customer Note: {selectedOrder.notes}</p>}
                  </div>
                </div>
              </div>

              {/* Line Items & Totals */}
              <div>
                <h4 className="font-display text-sm mb-2">Line Items</h4>
                <ul className="divide-y divide-[#D4A437]/25 border-y border-[#D4A437]/25">
                  {selectedOrder.items.map((item, i) => (
                    <li key={i} className="py-2.5 flex justify-between gap-4">
                      <div>
                        <p className="font-semibold">{item.name}</p>
                        <p className="opacity-75">
                          {item.variant} · Qty {item.qty} × ₱{item.price.toLocaleString()}
                        </p>
                      </div>
                      <span className="font-semibold tabular-nums">
                        ₱{(item.price * item.qty).toLocaleString()}
                      </span>
                    </li>
                  ))}
                </ul>
                <div className="pt-3 space-y-1 tabular-nums text-right">
                  <p>Subtotal: ₱{selectedOrder.subtotal.toLocaleString()}</p>
                  {selectedOrder.discount ? (
                    <p>Discount ({selectedOrder.couponCode}): -₱{selectedOrder.discount.toLocaleString()}</p>
                  ) : null}
                  <p>Shipping: {selectedOrder.shippingFee === 0 ? 'Complimentary' : `₱${selectedOrder.shippingFee}`}</p>
                  <p className="text-base font-bold text-[#8B0F1F] dark:text-[#F2C96B]">
                    Total: ₱{selectedOrder.total.toLocaleString()}
                  </p>
                </div>
              </div>

              {/* Admin Fulfillment Controls */}
              <div className="pt-4 border-t border-[#D4A437]/30 space-y-4 print:hidden">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold mb-1">Order Status</label>
                    <select
                      disabled={saving}
                      value={selectedOrder.status}
                      onChange={(e) =>
                        handleUpdateOrder(selectedOrder, {
                          status: e.target.value as OrderStatus,
                        })
                      }
                      className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
                    >
                      {ALL_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {st}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Payment Status</label>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        handleUpdateOrder(selectedOrder, {
                          paymentStatus:
                            selectedOrder.paymentStatus === 'paid' ? 'unpaid' : 'paid',
                        })
                      }
                      className={`w-full py-2 px-3 rounded font-semibold cursor-pointer ${
                        selectedOrder.paymentStatus === 'paid'
                          ? 'bg-[#1E7F74] text-[#FBF4E4]'
                          : 'bg-[#8B0F1F] text-[#FBF4E4]'
                      }`}
                    >
                      {selectedOrder.paymentStatus === 'paid'
                        ? 'Marked as Paid (Click to Revert)'
                        : 'Mark Payment as Paid'}
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block font-semibold">Internal Admin Notes</label>
                  <div className="flex gap-2">
                    <input
                      value={internalNotes}
                      onChange={(e) => setInternalNotes(e.target.value)}
                      placeholder="Courier tracking #, GCash verification ref..."
                      className="flex-1 px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
                    />
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() =>
                        handleUpdateOrder(selectedOrder, { internalNotes })
                      }
                      className="px-4 py-2 rounded border border-[#D4A437] font-semibold cursor-pointer"
                    >
                      Save Note
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
