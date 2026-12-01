import React, { useEffect, useMemo, useState } from 'react';
import { doc, setDoc } from 'firebase/firestore';
import { Check, Download, Search, X } from 'lucide-react';
import { db } from '../../firebase';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import { formatFirestoreError, exportToCsv, logAdminActivity } from '../../lib/adminUtils';
import { OrderRecord, SiteSettings, UserProfile } from '../../types/heritage';

export const AdminCustomersView: React.FC<{
  customers: UserProfile[];
  orders: OrderRecord[];
}> = ({ customers, orders }) => {
  const [search, setSearch] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<UserProfile | null>(null);

  const statsMap = useMemo(() => {
    const map = new Map<string, { orderCount: number; totalSpent: number }>();
    orders.forEach((o) => {
      if (o.status === 'cancelled') return;
      const cur = map.get(o.userId) || { orderCount: 0, totalSpent: 0 };
      cur.orderCount += 1;
      cur.totalSpent += o.total || 0;
      map.set(o.userId, cur);
    });
    return map;
  }, [orders]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return customers.filter(
      (c) =>
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q)
    );
  }, [customers, search]);

  const selectedOrders = useMemo(
    () => (selectedCustomer ? orders.filter((o) => o.userId === selectedCustomer.uid) : []),
    [orders, selectedCustomer]
  );

  const handleExportCustomers = () => {
    exportToCsv(
      'potre-maamor-customers.csv',
      ['Name', 'Email', 'Phone', 'Address', 'Joined', 'Orders', 'Total Spent (PHP)'],
      filtered.map((c) => {
        const st = statsMap.get(c.uid) || { orderCount: 0, totalSpent: 0 };
        return [c.name, c.email, c.phone, c.address, c.createdAt, st.orderCount, st.totalSpent];
      })
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-72">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-60" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customer name, email, phone..."
            className="w-full pl-9 pr-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
          />
        </div>
        <button
          type="button"
          onClick={handleExportCustomers}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md border border-[#D4A437] text-xs font-semibold cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" /> Export Customers CSV
        </button>
      </div>

      <div className="rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] overflow-x-auto">
        {filtered.length === 0 ? (
          <div className="p-8 text-center text-xs opacity-75">No customer accounts found.</div>
        ) : (
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-[#D4A437]/30 opacity-75">
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Phone</th>
                <th className="py-3 px-4">Joined</th>
                <th className="py-3 px-4 text-right">Orders</th>
                <th className="py-3 px-4 text-right">Total Spent</th>
                <th className="py-3 px-4 text-right">History</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D4A437]/20">
              {filtered.map((c) => {
                const st = statsMap.get(c.uid) || { orderCount: 0, totalSpent: 0 };
                return (
                  <tr key={c.uid} className="hover:bg-[#8B0F1F]/5">
                    <td className="py-3 px-4">
                      <p className="font-semibold">{c.name}</p>
                      <p className="text-[11px] opacity-75">{c.email}</p>
                    </td>
                    <td className="py-3 px-4">{c.phone || '—'}</td>
                    <td className="py-3 px-4 tabular-nums">
                      {c.createdAt ? new Date(c.createdAt).toLocaleDateString() : '—'}
                    </td>
                    <td className="py-3 px-4 text-right tabular-nums font-semibold">{st.orderCount}</td>
                    <td className="py-3 px-4 text-right tabular-nums font-semibold">
                      ₱{st.totalSpent.toLocaleString()}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => setSelectedCustomer(c)}
                        className="px-3 py-1.5 rounded border border-[#D4A437]/50 text-xs font-semibold hover:bg-[#8B0F1F]/10 cursor-pointer"
                      >
                        View Orders
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {selectedCustomer && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Order history for ${selectedCustomer.name}`}
        >
          <div className="max-w-xl w-full rounded-xl bg-[#FBF4E4] dark:bg-[#2A070C] border border-[#D4A437]/50 shadow-2xl overflow-hidden">
            <div className="px-6 py-4 bg-[#4A0A12] text-[#FBF4E4] flex items-center justify-between border-b border-[#D4A437]/30">
              <div>
                <h3 className="font-display text-lg text-[#F2C96B]">{selectedCustomer.name}</h3>
                <p className="text-xs opacity-80">{selectedCustomer.email} · {selectedCustomer.phone}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCustomer(null)}
                className="p-1.5 rounded hover:bg-[#8B0F1F] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto text-xs">
              {selectedCustomer.address && (
                <p className="p-3 rounded border border-[#D4A437]/30 bg-[#F5EBD6] dark:bg-[#33060C]">
                  <strong>Saved Address:</strong> {selectedCustomer.address}
                </p>
              )}
              {selectedOrders.length === 0 ? (
                <p className="opacity-75">No orders placed by this customer yet.</p>
              ) : (
                <ul className="divide-y divide-[#D4A437]/25">
                  {selectedOrders.map((o) => (
                    <li key={o.id} className="py-3 flex items-center justify-between gap-4">
                      <div>
                        <p className="font-semibold tabular-nums">{o.id}</p>
                        <p className="opacity-75">
                          {new Date(o.createdAt).toLocaleDateString()} · {o.items.length} item(s) ·{' '}
                          <span className="capitalize font-semibold">{o.status}</span>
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
