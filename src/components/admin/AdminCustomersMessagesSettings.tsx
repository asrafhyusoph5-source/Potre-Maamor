import React, { useEffect, useMemo, useState } from 'react';
import { sendPasswordResetEmail } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import {
  Check,
  Download,
  ExternalLink,
  KeyRound,
  Mail,
  MapPin,
  Search,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { auth, db } from '../../firebase';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import { exportToCsv, formatFirestoreError, logAdminActivity } from '../../lib/adminUtils';
import { buildGoogleMapsLink, formatOrderAddress } from '../../lib/addressUtils';
import { LeafletMapView } from '../LeafletMapView';
import { AuthProviderType, OrderRecord, SiteSettings, UserProfile } from '../../types/heritage';

function getInitials(name: string, email: string): string {
  const source = (name || email || 'PM').trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function getProviderLabel(provider?: AuthProviderType): string {
  return provider === 'google' ? 'Google' : 'Email/Password';
}

export const AdminCustomersView: React.FC<{
  customers: UserProfile[];
  orders: OrderRecord[];
  onNavigateMessagesForCustomer?: (customerEmail: string) => void;
}> = ({ customers, orders, onNavigateMessagesForCustomer }) => {
  const { profile } = useAuth();
  const { showToast } = useToast();

  const [search, setSearch] = useState('');
  const [orderFilter, setOrderFilter] = useState<'all' | 'has_orders' | 'no_orders'>('all');
  const [providerFilter, setProviderFilter] = useState<'all' | AuthProviderType>('all');
  const [sortBy, setSortBy] = useState<'joined' | 'orders' | 'spent' | 'name'>('joined');
  const [selectedCustomer, setSelectedCustomer] = useState<UserProfile | null>(null);
  const [sendingReset, setSendingReset] = useState(false);

  const statsMap = useMemo(() => {
    const map = new Map<
      string,
      { orderCount: number; totalSpent: number; lastOrderDate: string }
    >();
    orders.forEach((o) => {
      const cur = map.get(o.userId) || {
        orderCount: 0,
        totalSpent: 0,
        lastOrderDate: '',
      };
      if (o.status !== 'cancelled') {
        cur.orderCount += 1;
        cur.totalSpent += o.total || 0;
      }
      if (!cur.lastOrderDate || (o.createdAt || '') > cur.lastOrderDate) {
        cur.lastOrderDate = o.createdAt || '';
      }
      map.set(o.userId, cur);
    });
    return map;
  }, [orders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = customers.filter((c) => {
      const st = statsMap.get(c.uid) || { orderCount: 0, totalSpent: 0, lastOrderDate: '' };
      const provider = c.authProvider || 'password';
      const qMatch =
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q);
      const oMatch =
        orderFilter === 'all' ||
        (orderFilter === 'has_orders' && st.orderCount > 0) ||
        (orderFilter === 'no_orders' && st.orderCount === 0);
      const pMatch = providerFilter === 'all' || provider === providerFilter;
      return qMatch && oMatch && pMatch;
    });

    list.sort((a, b) => {
      const stA = statsMap.get(a.uid) || { orderCount: 0, totalSpent: 0, lastOrderDate: '' };
      const stB = statsMap.get(b.uid) || { orderCount: 0, totalSpent: 0, lastOrderDate: '' };
      if (sortBy === 'orders') return stB.orderCount - stA.orderCount;
      if (sortBy === 'spent') return stB.totalSpent - stA.totalSpent;
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      return (b.createdAt || '').localeCompare(a.createdAt || '');
    });

    return list;
  }, [customers, orderFilter, providerFilter, search, sortBy, statsMap]);

  const selectedOrders = useMemo(
    () =>
      selectedCustomer
        ? orders.filter(
            (o) =>
              o.userId === selectedCustomer.uid ||
              o.email.toLowerCase() === selectedCustomer.email.toLowerCase()
          )
        : [],
    [orders, selectedCustomer]
  );

  const selectedStats = useMemo(() => {
    if (!selectedCustomer) return { orderCount: 0, totalSpent: 0 };
    return (
      statsMap.get(selectedCustomer.uid) || {
        orderCount: 0,
        totalSpent: 0,
        lastOrderDate: '',
      }
    );
  }, [selectedCustomer, statsMap]);

  const handleExportCustomers = () => {
    exportToCsv(
      'potre-maamor-customers.csv',
      [
        'Name',
        'Email',
        'Phone',
        'Sign-In Method',
        'Saved Addresses',
        'Primary Address',
        'Joined',
        'Last Order',
        'Orders',
        'Total Spent (PHP)',
      ],
      filtered.map((c) => {
        const st = statsMap.get(c.uid) || { orderCount: 0, totalSpent: 0, lastOrderDate: '' };
        const addrCount = c.addresses?.length || (c.address ? 1 : 0);
        return [
          c.name,
          c.email,
          c.phone,
          getProviderLabel(c.authProvider),
          addrCount,
          c.defaultAddress?.fullText || c.address || '',
          c.createdAt,
          st.lastOrderDate,
          st.orderCount,
          st.totalSpent,
        ];
      })
    );
  };

  const handleSendPasswordReset = async (customer: UserProfile) => {
    setSendingReset(true);
    try {
      await sendPasswordResetEmail(auth, customer.email);
      await logAdminActivity(
        profile?.email || 'admin',
        'Sent Password Reset Email',
        customer.email,
        profile?.name
      );
      showToast(`Password reset email sent to ${customer.email}.`, 'success');
    } catch (err) {
      showToast(formatFirestoreError(err, 'send password reset email'), 'error');
    } finally {
      setSendingReset(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toolbar: Search, Filters, Sort, CSV */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          <div className="relative flex-1 sm:w-64 min-w-[200px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-60" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, phone..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
            />
          </div>

          <select
            value={orderFilter}
            onChange={(e) => setOrderFilter(e.target.value as 'all' | 'has_orders' | 'no_orders')}
            aria-label="Filter by order activity"
            className="px-3 py-2 rounded-lg border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
          >
            <option value="all">All Customers</option>
            <option value="has_orders">Has Orders</option>
            <option value="no_orders">No Orders Yet</option>
          </select>

          <select
            value={providerFilter}
            onChange={(e) => setProviderFilter(e.target.value as 'all' | AuthProviderType)}
            aria-label="Filter by sign-in method"
            className="px-3 py-2 rounded-lg border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
          >
            <option value="all">All Sign-In Methods</option>
            <option value="password">Email / Password</option>
            <option value="google">Google</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'joined' | 'orders' | 'spent' | 'name')}
            aria-label="Sort customers"
            className="px-3 py-2 rounded-lg border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
          >
            <option value="joined">Sort: Newest</option>
            <option value="orders">Sort: Most Orders</option>
            <option value="spent">Sort: Highest Spent</option>
            <option value="name">Sort: Name (A–Z)</option>
          </select>
        </div>

        <button
          type="button"
          onClick={handleExportCustomers}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-[#D4A437] bg-[#F5EBD6] dark:bg-[#33060C] text-xs font-semibold hover:bg-[#8B0F1F]/10 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export CSV</span>
        </button>
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="p-10 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] text-center space-y-2">
          <Users className="w-9 h-9 mx-auto text-[#D4A437]" />
          <p className="font-display text-base">No matching customer accounts</p>
          <p className="text-xs opacity-75">Adjust your search or filter selections above.</p>
        </div>
      ) : (
        <>
          {/* Mobile Card Hybrid */}
          <div className="grid grid-cols-1 gap-3 md:hidden">
            {filtered.map((c) => {
              const st = statsMap.get(c.uid) || { orderCount: 0, totalSpent: 0, lastOrderDate: '' };
              const addrCount = c.addresses?.length || (c.address ? 1 : 0);
              const isGoogle = c.authProvider === 'google';
              return (
                <article
                  key={c.uid}
                  className="p-4 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] space-y-3 text-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-9 h-9 rounded-full bg-[#8B0F1F] text-[#F2C96B] border border-[#D4A437]/70 flex items-center justify-center font-bold text-xs shrink-0">
                        {getInitials(c.name, c.email)}
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold truncate">{c.name}</p>
                        <p className="text-[11px] opacity-75 truncate">{c.email}</p>
                        <p className="text-[11px] opacity-75">{c.phone || 'No phone'}</p>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                        isGoogle
                          ? 'bg-blue-100 text-blue-900 dark:bg-blue-950/60 dark:text-blue-200'
                          : 'bg-[#4A0A12]/10 text-[#8B0F1F] dark:bg-[#F5EBD6]/15 dark:text-[#F2C96B]'
                      }`}
                    >
                      {getProviderLabel(c.authProvider)}
                    </span>
                  </div>

                  <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#D4A437]/25 text-[11px] tabular-nums">
                    <div>
                      <span className="opacity-70 block">Orders</span>
                      <span className="font-bold">{st.orderCount}</span>
                    </div>
                    <div>
                      <span className="opacity-70 block">Total Spent</span>
                      <span className="font-bold text-[#8B0F1F] dark:text-[#F2C96B]">
                        ₱{st.totalSpent.toLocaleString()}
                      </span>
                    </div>
                    <div>
                      <span className="opacity-70 block">Addresses</span>
                      <span className="font-bold">{addrCount}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setSelectedCustomer(c)}
                    className="w-full py-2 rounded-md border border-[#D4A437] text-xs font-semibold hover:bg-[#8B0F1F] hover:text-[#FBF4E4] cursor-pointer"
                  >
                    Inspect Customer Profile
                  </button>
                </article>
              );
            })}
          </div>

          {/* Desktop Table */}
          <div className="hidden md:block rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] overflow-x-auto max-h-[650px]">
            <table className="w-full text-xs text-left">
              <thead className="sticky top-0 z-10 bg-[#4A0A12] text-[#F2C96B]">
                <tr>
                  <th className="py-3 px-4 font-semibold">Customer</th>
                  <th className="py-3 px-4 font-semibold">Phone</th>
                  <th className="py-3 px-4 font-semibold">Sign-In Method</th>
                  <th className="py-3 px-4 font-semibold">Joined</th>
                  <th className="py-3 px-4 font-semibold">Last Order</th>
                  <th className="py-3 px-4 font-semibold text-right">Orders</th>
                  <th className="py-3 px-4 font-semibold text-right">Total Spent</th>
                  <th className="py-3 px-4 font-semibold text-right">Addresses</th>
                  <th className="py-3 px-4 font-semibold text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D4A437]/20">
                {filtered.map((c, idx) => {
                  const st = statsMap.get(c.uid) || {
                    orderCount: 0,
                    totalSpent: 0,
                    lastOrderDate: '',
                  };
                  const addrCount = c.addresses?.length || (c.address ? 1 : 0);
                  const isGoogle = c.authProvider === 'google';
                  return (
                    <tr
                      key={c.uid}
                      className={`transition-colors hover:bg-[#8B0F1F]/10 ${
                        idx % 2 === 1 ? 'bg-[#FBF4E4]/45 dark:bg-[#230408]/35' : ''
                      }`}
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <span className="w-8 h-8 rounded-full bg-[#8B0F1F] text-[#F2C96B] border border-[#D4A437]/60 flex items-center justify-center font-bold text-[11px] shrink-0">
                            {getInitials(c.name, c.email)}
                          </span>
                          <div className="min-w-0">
                            <p className="font-semibold truncate">{c.name}</p>
                            <p className="text-[11px] opacity-75 truncate">{c.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4">{c.phone || '—'}</td>
                      <td className="py-3 px-4">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                            isGoogle
                              ? 'bg-blue-100 text-blue-900 dark:bg-blue-950/60 dark:text-blue-200'
                              : 'bg-[#4A0A12]/10 text-[#8B0F1F] dark:bg-[#F5EBD6]/15 dark:text-[#F2C96B]'
                          }`}
                        >
                          {getProviderLabel(c.authProvider)}
                        </span>
                      </td>
                      <td className="py-3 px-4 tabular-nums">
                        {c.createdAt ? new Date(c.createdAt).toLocaleDateString() : '—'}
                      </td>
                      <td className="py-3 px-4 tabular-nums">
                        {st.lastOrderDate ? new Date(st.lastOrderDate).toLocaleDateString() : '—'}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums font-semibold">
                        {st.orderCount}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums font-semibold text-[#8B0F1F] dark:text-[#F2C96B]">
                        ₱{st.totalSpent.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums font-semibold">
                        {addrCount}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => setSelectedCustomer(c)}
                          className="px-3 py-1.5 rounded border border-[#D4A437]/60 text-xs font-semibold hover:bg-[#8B0F1F] hover:text-[#FBF4E4] cursor-pointer"
                        >
                          Inspect
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* Customer Detail Modal */}
      {selectedCustomer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label={`Profile for ${selectedCustomer.name}`}
        >
          <div className="my-8 max-w-3xl w-full rounded-xl bg-[#FBF4E4] dark:bg-[#2A070C] border border-[#D4A437]/50 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-[#4A0A12] text-[#FBF4E4] flex items-center justify-between border-b border-[#D4A437]/30">
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-10 h-10 rounded-full bg-[#8B0F1F] text-[#F2C96B] border border-[#D4A437] flex items-center justify-center font-bold text-sm shrink-0">
                  {getInitials(selectedCustomer.name, selectedCustomer.email)}
                </span>
                <div className="min-w-0">
                  <h3 className="font-display text-lg text-[#F2C96B] truncate">
                    {selectedCustomer.name}
                  </h3>
                  <p className="text-xs opacity-85 truncate">
                    {selectedCustomer.email} · {selectedCustomer.phone || 'No phone'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                aria-label="Close customer profile"
                className="p-1.5 rounded hover:bg-[#8B0F1F] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 sm:p-6 space-y-6 max-h-[78vh] overflow-y-auto text-xs">
              {/* Summary Metrics + Message History Link */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-lg border border-[#D4A437]/30 bg-[#F5EBD6] dark:bg-[#33060C]">
                  <span className="opacity-70 block">Total Orders</span>
                  <span className="font-display text-xl font-bold tabular-nums">
                    {selectedStats.orderCount}
                  </span>
                </div>
                <div className="p-3.5 rounded-lg border border-[#D4A437]/30 bg-[#F5EBD6] dark:bg-[#33060C]">
                  <span className="opacity-70 block">Lifetime Spent</span>
                  <span className="font-display text-xl font-bold tabular-nums text-[#8B0F1F] dark:text-[#F2C96B]">
                    ₱{selectedStats.totalSpent.toLocaleString()}
                  </span>
                </div>
                <div className="p-3.5 rounded-lg border border-[#D4A437]/30 bg-[#F5EBD6] dark:bg-[#33060C] flex flex-col justify-between gap-2">
                  <span className="opacity-70 block">Customer Support</span>
                  {onNavigateMessagesForCustomer ? (
                    <button
                      type="button"
                      onClick={() => {
                        const email = selectedCustomer.email;
                        setSelectedCustomer(null);
                        onNavigateMessagesForCustomer(email);
                      }}
                      className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded bg-[#8B0F1F] text-[#FBF4E4] font-semibold border border-[#D4A437] cursor-pointer"
                    >
                      <Mail className="w-3.5 h-3.5 text-[#F2C96B]" />
                      <span>Message History</span>
                    </button>
                  ) : (
                    <span>Joined {new Date(selectedCustomer.createdAt).toLocaleDateString()}</span>
                  )}
                </div>
              </div>

              {/* Security & Password Policy Note */}
              <div className="p-4 rounded-xl border border-[#D4A437]/35 bg-[#F5EBD6] dark:bg-[#33060C] flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-[#1E7F74]" />
                    <span className="font-semibold">Sign-In Method:</span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        selectedCustomer.authProvider === 'google'
                          ? 'bg-blue-100 text-blue-900 dark:bg-blue-950/60 dark:text-blue-200'
                          : 'bg-[#8B0F1F] text-[#F2C96B]'
                      }`}
                    >
                      {getProviderLabel(selectedCustomer.authProvider)}
                    </span>
                  </div>
                  <p className="text-[11px] opacity-80">
                    For security, passwords are never visible, even to admins.
                  </p>
                </div>

                {selectedCustomer.authProvider !== 'google' && (
                  <button
                    type="button"
                    disabled={sendingReset}
                    onClick={() => handleSendPasswordReset(selectedCustomer)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#D4A437] text-xs font-semibold hover:bg-[#8B0F1F]/10 cursor-pointer"
                  >
                    <KeyRound className="w-3.5 h-3.5 text-[#8B0F1F] dark:text-[#F2C96B]" />
                    <span>{sendingReset ? 'Sending...' : 'Send password reset email'}</span>
                  </button>
                )}
              </div>

              {/* All Saved Addresses with Map Previews */}
              <div className="space-y-3">
                <h4 className="font-display text-sm text-[#8B0F1F] dark:text-[#F2C96B] flex items-center gap-1.5">
                  <MapPin className="w-4 h-4" />
                  <span>Saved Shipping Addresses ({selectedCustomer.addresses?.length || 0})</span>
                </h4>

                {selectedCustomer.addresses && selectedCustomer.addresses.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {selectedCustomer.addresses.map((addr) => (
                      <div
                        key={addr.id}
                        className="p-3.5 rounded-xl border border-[#D4A437]/35 bg-[#F5EBD6] dark:bg-[#33060C] space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <span className="px-2 py-0.5 rounded bg-[#8B0F1F] text-[#F2C96B] text-[10px] font-bold uppercase">
                              {addr.label}
                            </span>
                            {addr.isDefault && (
                              <span className="px-2 py-0.5 rounded bg-[#1E7F74] text-[#FBF4E4] text-[10px] font-bold uppercase">
                                Default
                              </span>
                            )}
                          </div>
                          {typeof addr.lat === 'number' && typeof addr.lng === 'number' && (
                            <a
                              href={buildGoogleMapsLink(addr.lat, addr.lng)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#8B0F1F] dark:text-[#F2C96B] hover:underline"
                            >
                              <span>Open in Google Maps</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                        <p className="font-semibold">
                          {addr.recipient} · {addr.phone}
                        </p>
                        <p className="opacity-85 leading-relaxed">{addr.fullText}</p>
                        {typeof addr.lat === 'number' && typeof addr.lng === 'number' && (
                          <LeafletMapView
                            lat={addr.lat}
                            lng={addr.lng}
                            zoom={15}
                            interactive={false}
                            popupText={addr.fullText}
                            heightClass="h-28"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                ) : selectedCustomer.address ? (
                  <p className="p-3 rounded-lg border border-[#D4A437]/30 bg-[#F5EBD6] dark:bg-[#33060C]">
                    <strong>Legacy Address:</strong> {selectedCustomer.address}
                  </p>
                ) : (
                  <p className="opacity-75">No saved shipping addresses recorded yet.</p>
                )}
              </div>

              {/* Order History */}
              <div className="space-y-2">
                <h4 className="font-display text-sm text-[#8B0F1F] dark:text-[#F2C96B]">
                  Order History ({selectedOrders.length})
                </h4>
                {selectedOrders.length === 0 ? (
                  <p className="opacity-75">No orders placed by this customer yet.</p>
                ) : (
                  <ul className="divide-y divide-[#D4A437]/25 rounded-xl border border-[#D4A437]/30 bg-[#F5EBD6] dark:bg-[#33060C] px-4">
                    {selectedOrders.map((o) => (
                      <li key={o.id} className="py-3 flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="font-semibold tabular-nums">{o.id}</p>
                          <p className="opacity-75">
                            {new Date(o.createdAt).toLocaleDateString()} · {o.items.length} item(s) ·{' '}
                            <span className="capitalize font-semibold">{o.status}</span>
                          </p>
                          <p className="text-[11px] opacity-70 truncate max-w-md">
                            {formatOrderAddress(o.shippingAddress)}
                          </p>
                        </div>
                        <span className="font-bold tabular-nums text-[#8B0F1F] dark:text-[#F2C96B]">
                          ₱{o.total.toLocaleString()}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export const AdminSettingsView: React.FC = () => {
  const { profile } = useAuth();
  const { settings, refreshData } = useData();
  const { showToast } = useToast();

  const [form, setForm] = useState<SiteSettings>(settings);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await setDoc(doc(db, 'settings', 'site'), form);
      await logAdminActivity(
        profile?.email || 'admin',
        'Updated Site Settings',
        'settings/site',
        profile?.name
      );
      await refreshData();
      showToast('Site settings updated live.', 'success');
    } catch (err) {
      showToast(formatFirestoreError(err, 'save site settings'), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-8">
      <form
        onSubmit={handleSaveSettings}
        className="p-6 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl text-[#8B0F1F] dark:text-[#F2C96B]">Site Settings</h2>
            <p className="text-xs opacity-75">Changes update the public storefront immediately.</p>
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={form.maintenanceMode}
              onChange={(e) => setForm({ ...form, maintenanceMode: e.target.checked })}
            />
            <span>Maintenance Mode (Pause Checkout)</span>
          </label>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="md:col-span-2">
            <label className="block font-semibold mb-1">Announcement Bar Text</label>
            <input
              value={form.announcementText}
              onChange={(e) => setForm({ ...form, announcementText: e.target.value })}
              className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Free Shipping Threshold (PHP)</label>
            <input
              type="number"
              min={0}
              value={form.freeShippingThreshold}
              onChange={(e) => setForm({ ...form, freeShippingThreshold: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Standard Shipping Fee (PHP)</label>
            <input
              type="number"
              min={0}
              value={form.shippingFee}
              onChange={(e) => setForm({ ...form, shippingFee: Number(e.target.value) })}
              className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
            />
          </div>

          <div className="md:col-span-2 pt-2 border-t border-[#D4A437]/25">
            <h3 className="font-display text-base text-[#8B0F1F] dark:text-[#F2C96B] mb-2">Hero &amp; About Content</h3>
          </div>
          <div>
            <label className="block font-semibold mb-1">Home Hero Headline</label>
            <input
              value={form.heroHeadline}
              onChange={(e) => setForm({ ...form, heroHeadline: e.target.value })}
              className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Hero Background Image URL</label>
            <input
              value={form.heroImageUrl}
              onChange={(e) => setForm({ ...form, heroImageUrl: e.target.value })}
              className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block font-semibold mb-1">Hero Subtext</label>
            <textarea
              rows={2}
              value={form.heroSubtext}
              onChange={(e) => setForm({ ...form, heroSubtext: e.target.value })}
              className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">About Page Story Title</label>
            <input
              value={form.aboutStoryTitle}
              onChange={(e) => setForm({ ...form, aboutStoryTitle: e.target.value })}
              className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">About Page Story Body</label>
            <textarea
              rows={2}
              value={form.aboutStoryBody}
              onChange={(e) => setForm({ ...form, aboutStoryBody: e.target.value })}
              className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
            />
          </div>

          <div className="md:col-span-2 pt-2 border-t border-[#D4A437]/25">
            <h3 className="font-display text-base text-[#8B0F1F] dark:text-[#F2C96B] mb-2">Contact, Socials &amp; Payments</h3>
          </div>
          <div>
            <label className="block font-semibold mb-1">Contact Email</label>
            <input
              value={form.contactEmail}
              onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
              className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Contact Phone</label>
            <input
              value={form.contactPhone}
              onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
              className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">WhatsApp URL</label>
            <input
              value={form.whatsappUrl}
              onChange={(e) => setForm({ ...form, whatsappUrl: e.target.value })}
              className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Messenger URL</label>
            <input
              value={form.messengerUrl}
              onChange={(e) => setForm({ ...form, messengerUrl: e.target.value })}
              className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Instagram URL</label>
            <input
              value={form.instagramUrl}
              onChange={(e) => setForm({ ...form, instagramUrl: e.target.value })}
              className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
            />
          </div>
          <div>
            <label className="block font-semibold mb-1">Facebook URL</label>
            <input
              value={form.facebookUrl}
              onChange={(e) => setForm({ ...form, facebookUrl: e.target.value })}
              className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block font-semibold mb-1">GCash Manual Payment Instructions</label>
            <textarea
              rows={2}
              value={form.gcashInstructions}
              onChange={(e) => setForm({ ...form, gcashInstructions: e.target.value })}
              className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block font-semibold mb-1">Bank Transfer Instructions</label>
            <textarea
              rows={2}
              value={form.bankInstructions}
              onChange={(e) => setForm({ ...form, bankInstructions: e.target.value })}
              className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block font-semibold mb-1">Return &amp; Exchange Policy Text</label>
            <textarea
              rows={2}
              value={form.returnPolicyText}
              onChange={(e) => setForm({ ...form, returnPolicyText: e.target.value })}
              className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-md bg-[#8B0F1F] text-[#FBF4E4] text-xs font-semibold border border-[#D4A437] cursor-pointer"
        >
          <Check className="w-4 h-4 text-[#F2C96B]" />
          <span>{saving ? 'Saving Settings...' : 'Save Site Settings'}</span>
        </button>
      </form>
    </div>
  );
};
