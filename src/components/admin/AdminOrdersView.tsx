import React, { useMemo, useState } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import { Printer, Search, X } from 'lucide-react';
import { db } from '../../firebase';
import { useAuth } from '../../contexts/AuthContext';
import { useToast } from '../../contexts/ToastContext';
import { logAdminActivity } from '../../lib/adminUtils';
import { OrderRecord, OrderStatus } from '../../types/heritage';

interface AdminOrdersViewProps {
  orders: OrderRecord[];
  onRefresh: () => Promise<void>;
}

const ALL_STATUSES: OrderStatus[] = [
  'pending',
  'confirmed',
  'packed',
  'shipped',
  'delivered',
  'cancelled',
];

export const AdminOrdersView: React.FC<AdminOrdersViewProps> = ({ orders, onRefresh }) => {
  const { profile } = useAuth();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | OrderStatus>('all');
  const [dateFilter, setDateFilter] = useState('');
  const [selectedOrder, setSelectedOrder] = useState<OrderRecord | null>(null);
  const [internalNotes, setInternalNotes] = useState('');
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return orders.filter((o) => {
      const sMatch = statusFilter === 'all' || o.status === statusFilter;
      const dMatch = !dateFilter || (o.createdAt || '').startsWith(dateFilter);
      const qMatch =
        !q ||
        o.id.toLowerCase().includes(q) ||
        o.customerName.toLowerCase().includes(q) ||
        o.email.toLowerCase().includes(q) ||
        o.phone.toLowerCase().includes(q);
      return sMatch && dMatch && qMatch;
    });
  }, [orders, search, statusFilter, dateFilter]);

  const openOrderDetail = (order: OrderRecord) => {
    setSelectedOrder(order);
    setInternalNotes(order.internalNotes || '');
  };

  const handleUpdateOrder = async (
    orderId: string,
    patch: Partial<Pick<OrderRecord, 'status' | 'paymentStatus' | 'internalNotes'>>
  ) => {
    setSaving(true);
    try {
      await updateDoc(doc(db, 'orders', orderId), patch);
      await logAdminActivity(
        profile?.email || 'admin',
        'Updated Order',
        `${orderId}: ${JSON.stringify(patch)}`
      );
      await onRefresh();
      if (selectedOrder && selectedOrder.id === orderId) {
        setSelectedOrder({ ...selectedOrder, ...patch });
      }
      showToast('Order updated.', 'success');
    } catch {
      showToast('Failed to update order.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handlePrintSlip = () => {
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-64">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-60" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search order ID, name, phone..."
              className="w-full pl-9 pr-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | OrderStatus)}
            className="px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
          >
            <option value="all">All Statuses</option>
            {ALL_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
          <input
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            aria-label="Filter by date"
            className="px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
          />
        </div>
        <span className="text-xs tabular-nums opacity-75">{filtered.length} orders</span>
      </div>

      {/* Orders Table */}
      <div className="rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] overflow-x-auto">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-xs opacity-75">No orders match these filters.</div>
        ) : (
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-[#D4A437]/30 text-[#5C3A3F] dark:text-[#F5EBD6]/70">
                <th className="py-3 px-4">Order ID</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Payment</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Total</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D4A437]/20">
              {filtered.map((o) => (
                <tr key={o.id} className="hover:bg-[#8B0F1F]/5">
                  <td className="py-3 px-4 font-semibold tabular-nums">{o.id}</td>
                  <td className="py-3 px-4">
                    <p className="font-medium">{o.customerName}</p>
                    <p className="text-[11px] opacity-75">{o.phone}</p>
                  </td>
                  <td className="py-3 px-4 tabular-nums">
                    {new Date(o.createdAt).toLocaleDateString()}
                  </td>
                  <td className="py-3 px-4">
                    <span>{o.paymentMethod}</span> ·{' '}
                    <strong className={o.paymentStatus === 'paid' ? 'text-[#1E7F74]' : 'text-[#8B0F1F] dark:text-[#F2C96B]'}>
                      {o.paymentStatus}
                    </strong>
                  </td>
                  <td className="py-3 px-4 capitalize font-semibold">{o.status}</td>
                  <td className="py-3 px-4 text-right font-bold tabular-nums">
                    ₱{o.total.toLocaleString()}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => openOrderDetail(o)}
                      className="px-3 py-1.5 rounded border border-[#D4A437]/50 text-xs font-semibold hover:bg-[#8B0F1F]/10 cursor-pointer"
                    >
                      Inspect
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Order Detail & Printable Packing Slip Modal */}
      {selectedOrder && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label={`Order ${selectedOrder.id}`}
        >
          <div className="my-8 max-w-2xl w-full rounded-xl bg-[#FBF4E4] dark:bg-[#2A070C] text-[#2A070C] dark:text-[#F5F1EA] border border-[#D4A437]/50 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-[#4A0A12] text-[#FBF4E4] flex items-center justify-between border-b border-[#D4A437]/30 print:hidden">
              <div>
                <p className="text-[11px] uppercase tracking-widest text-[#F2C96B]">Order Invoice &amp; Fulfillment</p>
                <h3 className="font-display text-lg tabular-nums">{selectedOrder.id}</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handlePrintSlip}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#D4A437] text-[#2A070C] text-xs font-semibold cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" /> Print Packing Slip
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  className="p-1.5 rounded hover:bg-[#8B0F1F] cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-lg border border-[#D4A437]/30 bg-[#F5EBD6] dark:bg-[#33060C]">
                <div className="space-y-1">
                  <p className="font-semibold uppercase tracking-wider text-[11px] text-[#8B0F1F] dark:text-[#F2C96B]">
                    Customer Details
                  </p>
                  <p className="font-semibold text-sm">{selectedOrder.customerName}</p>
                  <p>{selectedOrder.email}</p>
                  <p>{selectedOrder.phone}</p>
                  <p className="pt-1 opacity-85">{selectedOrder.shippingAddress}</p>
                </div>
                <div className="space-y-1">
                  <p className="font-semibold uppercase tracking-wider text-[11px] text-[#8B0F1F] dark:text-[#F2C96B]">
                    Order Summary
                  </p>
                  <p>Date: {new Date(selectedOrder.createdAt).toLocaleString()}</p>
                  <p>Payment: {selectedOrder.paymentMethod}</p>
                  <p>Payment Status: <strong className="uppercase">{selectedOrder.paymentStatus}</strong></p>
                  {selectedOrder.notes && <p>Customer Note: {selectedOrder.notes}</p>}
                </div>
              </div>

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

              {/* Admin Fulfillment Controls (hidden when printing slip) */}
              <div className="pt-4 border-t border-[#D4A437]/30 space-y-4 print:hidden">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold mb-1">Order Status</label>
                    <select
                      disabled={saving}
                      value={selectedOrder.status}
                      onChange={(e) =>
                        handleUpdateOrder(selectedOrder.id, {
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
                        handleUpdateOrder(selectedOrder.id, {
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
                        handleUpdateOrder(selectedOrder.id, { internalNotes })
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
