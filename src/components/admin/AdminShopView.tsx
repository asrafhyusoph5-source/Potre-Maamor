import React, { useEffect, useState } from 'react';
import { collection, deleteDoc, doc, getDocs, setDoc, updateDoc } from 'firebase/firestore';
import { Check, Edit3, Plus, Star, Trash2 } from 'lucide-react';
import { db } from '../../firebase';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import { logAdminActivity } from '../../lib/adminUtils';
import { Coupon, Product, ProductCategory, ProductReview } from '../../types/heritage';

export const AdminShopView: React.FC = () => {
  const { profile } = useAuth();
  const { allProducts, refreshData } = useData();
  const { showToast, confirm } = useToast();

  const [tab, setTab] = useState<'products' | 'coupons' | 'reviews'>('products');
  const [catFilter, setCatFilter] = useState<string>('All');
  const [editing, setEditing] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);

  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [editCoupon, setEditCoupon] = useState<Coupon | null>(null);
  const [reviews, setReviews] = useState<ProductReview[]>([]);

  const loadShopExtras = async () => {
    try {
      const [cSnap, rSnap] = await Promise.all([
        getDocs(collection(db, 'coupons')),
        getDocs(collection(db, 'reviews')),
      ]);
      setCoupons(cSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Coupon, 'id'>) })));
      setReviews(rSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProductReview, 'id'>) })));
    } catch {
      // ignore if empty
    }
  };

  useEffect(() => {
    loadShopExtras();
  }, []);

  const openNewProduct = () => {
    setEditing({
      id: `prod-${Date.now()}`,
      slug: '',
      name: '',
      category: 'Clothing',
      pricePhp: 1500,
      salePricePhp: null,
      image: '/src/assets/images/malong_landap_weaving_1795964813036.jpg',
      images: ['/src/assets/images/malong_landap_weaving_1795964813036.jpg'],
      svgMotif: 'malong',
      alt: '',
      shortLine: '',
      badge: 'Artisan Heirloom',
      halalCertified: false,
      artisanOrigin: 'Lanao del Sur',
      artisanCredit: '',
      variants: [{ label: 'Size', options: ['Standard'] }],
      culturalStory: '',
      motifMeaning: '',
      careInstructions: '',
      cultureSlug: 'traditional-clothing',
      cultureLinkLabel: 'Learn more in Culture Hub',
      inStock: true,
      stock: 10,
      featured: false,
      published: true,
      isBundle: false,
    });
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      const imgs = (editing.images || []).map((u) => u.trim()).filter(Boolean);
      const primaryImg = imgs[0] || editing.image;
      const cleanSlug =
        editing.slug.trim() ||
        editing.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

      const payload: Product = {
        ...editing,
        slug: cleanSlug,
        image: primaryImg,
        images: imgs.length > 0 ? imgs : [primaryImg],
        alt: editing.alt || editing.name,
        inStock: (editing.stock ?? 0) > 0,
        isBundle: editing.category === 'Gifts & Bundles' || !!editing.isBundle,
      };
      await setDoc(doc(db, 'products', payload.id), payload);
      await logAdminActivity(profile?.email || 'admin', 'Saved Product', payload.name);
      await refreshData();
      setEditing(null);
      showToast('Product saved to Firestore.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save product.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteProduct = async (p: Product) => {
    const ok = await confirm({
      title: 'Delete Product?',
      message: `Remove "${p.name}" permanently from the Heritage Shop?`,
      confirmLabel: 'Delete Product',
      destructive: true,
    });
    if (!ok) return;
    await deleteDoc(doc(db, 'products', p.id));
    await logAdminActivity(profile?.email || 'admin', 'Deleted Product', p.name);
    await refreshData();
    showToast('Product removed.', 'success');
  };

  const handleSaveCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editCoupon) return;
    const code = editCoupon.code.trim().toUpperCase();
    if (!code) return;
    try {
      await setDoc(doc(db, 'coupons', code), {
        code,
        type: editCoupon.type,
        value: Number(editCoupon.value),
        expiry: editCoupon.expiry,
        active: editCoupon.active,
      });
      await logAdminActivity(profile?.email || 'admin', 'Saved Coupon', code);
      setEditCoupon(null);
      await loadShopExtras();
      showToast(`Coupon ${code} saved.`, 'success');
    } catch {
      showToast('Failed to save coupon.', 'error');
    }
  };

  const handleDeleteCoupon = async (c: Coupon) => {
    const ok = await confirm({
      title: 'Delete Coupon?',
      message: `Delete discount code "${c.code}"?`,
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    await deleteDoc(doc(db, 'coupons', c.id));
    await loadShopExtras();
    showToast('Coupon deleted.', 'success');
  };

  const handleApproveReview = async (rev: ProductReview, approved: boolean) => {
    await updateDoc(doc(db, 'reviews', rev.id), { approved });
    await logAdminActivity(
      profile?.email || 'admin',
      approved ? 'Approved Review' : 'Unpublished Review',
      rev.productName
    );
    await loadShopExtras();
    showToast(approved ? 'Review approved.' : 'Review hidden.', 'success');
  };

  const handleDeleteReview = async (rev: ProductReview) => {
    const ok = await confirm({
      title: 'Delete Review?',
      message: `Remove review by ${rev.userName}?`,
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    await deleteDoc(doc(db, 'reviews', rev.id));
    await loadShopExtras();
    showToast('Review deleted.', 'success');
  };

  const categories: Array<'All' | ProductCategory> = [
    'All',
    'Clothing',
    'Arts',
    'Perfume & Attar',
    'Handmade Soap',
    'Home Decor',
    'Gifts & Bundles',
  ];

  const visibleProducts = allProducts.filter(
    (p) => catFilter === 'All' || p.category === catFilter
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab('products')}
            className={`px-4 py-2 rounded-md text-xs font-semibold cursor-pointer ${
              tab === 'products'
                ? 'bg-[#8B0F1F] text-[#FBF4E4]'
                : 'bg-[#F5EBD6] dark:bg-[#33060C] border border-[#D4A437]/40'
            }`}
          >
            Products &amp; Bundles ({allProducts.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('coupons')}
            className={`px-4 py-2 rounded-md text-xs font-semibold cursor-pointer ${
              tab === 'coupons'
                ? 'bg-[#8B0F1F] text-[#FBF4E4]'
                : 'bg-[#F5EBD6] dark:bg-[#33060C] border border-[#D4A437]/40'
            }`}
          >
            Coupons ({coupons.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('reviews')}
            className={`px-4 py-2 rounded-md text-xs font-semibold cursor-pointer ${
              tab === 'reviews'
                ? 'bg-[#8B0F1F] text-[#FBF4E4]'
                : 'bg-[#F5EBD6] dark:bg-[#33060C] border border-[#D4A437]/40'
            }`}
          >
            Product Reviews ({reviews.length})
          </button>
        </div>

        {tab === 'products' && !editing && (
          <button
            type="button"
            onClick={openNewProduct}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#8B0F1F] text-[#FBF4E4] text-xs font-semibold border border-[#D4A437] cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#F2C96B]" /> Add Product
          </button>
        )}
        {tab === 'coupons' && !editCoupon && (
          <button
            type="button"
            onClick={() =>
              setEditCoupon({
                id: '',
                code: '',
                type: 'percent',
                value: 10,
                expiry: '2027-12-31',
                active: true,
              })
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#8B0F1F] text-[#FBF4E4] text-xs font-semibold border border-[#D4A437] cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#F2C96B]" /> New Coupon
          </button>
        )}
      </div>

      {/* PRODUCTS TAB */}
      {tab === 'products' && !editing && (
        <>
          <div className="flex flex-wrap gap-1.5">
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCatFilter(c)}
                className={`px-3 py-1.5 rounded text-xs font-medium cursor-pointer ${
                  catFilter === c
                    ? 'bg-[#D4A437] text-[#2A070C]'
                    : 'bg-[#F5EBD6] dark:bg-[#33060C] border border-[#D4A437]/30'
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-[#D4A437]/30 text-[#5C3A3F] dark:text-[#F5EBD6]/70">
                  <th className="py-3 px-4">Product</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4 text-right">Price</th>
                  <th className="py-3 px-4 text-right">Stock</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D4A437]/20">
                {visibleProducts.map((p) => {
                  const st = p.stock ?? (p.inStock ? 10 : 0);
                  return (
                    <tr key={p.id} className="hover:bg-[#8B0F1F]/5">
                      <td className="py-3 px-4">
                        <p className="font-semibold">{p.name}</p>
                        <p className="text-[11px] opacity-75">
                          {p.badge ? `${p.badge} · ` : ''}
                          {p.artisanOrigin}
                        </p>
                      </td>
                      <td className="py-3 px-4">{p.category}</td>
                      <td className="py-3 px-4 text-right tabular-nums">
                        {p.salePricePhp ? (
                          <span>
                            <strong className="text-[#8B0F1F] dark:text-[#F2C96B]">
                              ₱{p.salePricePhp.toLocaleString()}
                            </strong>{' '}
                            <span className="line-through opacity-60">₱{p.pricePhp.toLocaleString()}</span>
                          </span>
                        ) : (
                          `₱${p.pricePhp.toLocaleString()}`
                        )}
                      </td>
                      <td className="py-3 px-4 text-right tabular-nums">
                        <span className={st <= 5 ? 'font-bold text-[#8B0F1F] dark:text-[#F2C96B]' : ''}>
                          {st}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        {p.published !== false ? 'Published' : 'Draft'}
                        {p.featured ? ' · Featured' : ''}
                      </td>
                      <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() =>
                            setEditing({
                              ...p,
                              images: p.images && p.images.length > 0 ? p.images : [p.image],
                            })
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#D4A437]/45 cursor-pointer"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteProduct(p)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#8B0F1F]/40 text-[#8B0F1F] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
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

      {tab === 'products' && editing && (
        <form
          onSubmit={handleSaveProduct}
          className="p-6 rounded-xl border border-[#D4A437]/45 bg-[#F5EBD6] dark:bg-[#33060C] space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#D4A437]/25 pb-3">
            <h2 className="font-display text-xl text-[#8B0F1F] dark:text-[#F2C96B]">
              {editing.name || 'New Heritage Product'}
            </h2>
            <div className="flex flex-wrap gap-4 text-xs font-semibold">
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editing.published !== false}
                  onChange={(e) => setEditing({ ...editing, published: e.target.checked })}
                />
                <span>Published</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={!!editing.featured}
                  onChange={(e) => setEditing({ ...editing, featured: e.target.checked })}
                />
                <span>Featured</span>
              </label>
              <label className="inline-flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={!!editing.halalCertified}
                  onChange={(e) => setEditing({ ...editing, halalCertified: e.target.checked })}
                />
                <span>Halal</span>
              </label>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium mb-1">Product Name</label>
              <input
                required
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Category</label>
              <select
                value={editing.category}
                onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
              >
                {categories
                  .filter((c) => c !== 'All')
                  .map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Badge (Optional)</label>
              <input
                value={editing.badge || ''}
                onChange={(e) => setEditing({ ...editing, badge: e.target.value })}
                placeholder="Artisan Heirloom"
                className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Regular Price (PHP)</label>
              <input
                type="number"
                required
                min={0}
                value={editing.pricePhp}
                onChange={(e) => setEditing({ ...editing, pricePhp: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Sale Price (Optional)</label>
              <input
                type="number"
                min={0}
                value={editing.salePricePhp ?? ''}
                onChange={(e) =>
                  setEditing({
                    ...editing,
                    salePricePhp: e.target.value ? Number(e.target.value) : null,
                  })
                }
                placeholder="Leave blank if none"
                className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Stock Quantity</label>
              <input
                type="number"
                required
                min={0}
                value={editing.stock ?? 0}
                onChange={(e) => setEditing({ ...editing, stock: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium mb-1">Short Description</label>
            <input
              required
              value={editing.shortLine}
              onChange={(e) => setEditing({ ...editing, shortLine: e.target.value })}
              className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Story Behind This</label>
              <textarea
                rows={3}
                value={editing.culturalStory}
                onChange={(e) => setEditing({ ...editing, culturalStory: e.target.value })}
                className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Motif Meaning &amp; Care Instructions</label>
              <textarea
                rows={1}
                value={editing.motifMeaning}
                onChange={(e) => setEditing({ ...editing, motifMeaning: e.target.value })}
                placeholder="Motif meaning"
                className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs mb-2"
              />
              <textarea
                rows={1}
                value={editing.careInstructions}
                onChange={(e) => setEditing({ ...editing, careInstructions: e.target.value })}
                placeholder="Care instructions"
                className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Artisan Town / Origin</label>
              <input
                value={editing.artisanOrigin}
                onChange={(e) => setEditing({ ...editing, artisanOrigin: e.target.value })}
                className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Artisan Name / Guild Credit</label>
              <input
                value={editing.artisanCredit}
                onChange={(e) => setEditing({ ...editing, artisanCredit: e.target.value })}
                className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Learn-More Chapter Slug</label>
              <input
                value={editing.cultureSlug}
                onChange={(e) => setEditing({ ...editing, cultureSlug: e.target.value })}
                placeholder="traditional-clothing"
                className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
              />
            </div>
          </div>

          {/* Image URL List */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold">Image URLs (No Firebase Storage)</span>
              <button
                type="button"
                onClick={() =>
                  setEditing({
                    ...editing,
                    images: [...(editing.images || [editing.image]), ''],
                  })
                }
                className="text-xs px-2.5 py-1 rounded border border-[#D4A437]/45 cursor-pointer"
              >
                + Add Image URL
              </button>
            </div>
            {(editing.images || [editing.image]).map((url, idx) => (
              <div key={idx} className="flex gap-2">
                <input
                  value={url}
                  onChange={(e) => {
                    const next = [...(editing.images || [editing.image])];
                    next[idx] = e.target.value;
                    setEditing({ ...editing, images: next });
                  }}
                  placeholder="https://... or /src/assets/images/..."
                  className="flex-1 px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
                />
                {(editing.images?.length || 0) > 1 && (
                  <button
                    type="button"
                    onClick={() =>
                      setEditing({
                        ...editing,
                        images: (editing.images || []).filter((_, i) => i !== idx),
                      })
                    }
                    className="p-2 text-[#8B0F1F] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>

          {/* Variants Editor */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold">Variants (Size, Color, Finish)</span>
              <button
                type="button"
                onClick={() =>
                  setEditing({
                    ...editing,
                    variants: [...editing.variants, { label: 'Color', options: ['Crimson'] }],
                  })
                }
                className="text-xs px-2.5 py-1 rounded border border-[#D4A437]/45 cursor-pointer"
              >
                + Add Variant Group
              </button>
            </div>
            {editing.variants.map((v, idx) => (
              <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input
                  value={v.label}
                  onChange={(e) => {
                    const next = [...editing.variants];
                    next[idx] = { ...next[idx], label: e.target.value };
                    setEditing({ ...editing, variants: next });
                  }}
                  placeholder="Variant Label"
                  className="sm:col-span-4 px-3 py-1.5 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
                />
                <input
                  value={v.options.join(', ')}
                  onChange={(e) => {
                    const next = [...editing.variants];
                    next[idx] = {
                      ...next[idx],
                      options: e.target.value.split(',').map((s) => s.trim()).filter(Boolean),
                    };
                    setEditing({ ...editing, variants: next });
                  }}
                  placeholder="Comma-separated options (S, M, L)"
                  className="sm:col-span-7 px-3 py-1.5 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
                />
                <button
                  type="button"
                  onClick={() =>
                    setEditing({
                      ...editing,
                      variants: editing.variants.filter((_, i) => i !== idx),
                    })
                  }
                  className="sm:col-span-1 p-1.5 text-[#8B0F1F] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="px-4 py-2 rounded border border-[#D4A437]/45 text-xs font-semibold cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded bg-[#8B0F1F] text-[#FBF4E4] text-xs font-semibold border border-[#D4A437] cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Product'}
            </button>
          </div>
        </form>
      )}

      {/* COUPONS TAB */}
      {tab === 'coupons' && editCoupon && (
        <form
          onSubmit={handleSaveCoupon}
          className="p-6 rounded-xl border border-[#D4A437]/45 bg-[#F5EBD6] dark:bg-[#33060C] space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
            <input
              required
              value={editCoupon.code}
              onChange={(e) => setEditCoupon({ ...editCoupon, code: e.target.value.toUpperCase() })}
              placeholder="Code (e.g. RANAO10)"
              className="px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs uppercase"
            />
            <select
              value={editCoupon.type}
              onChange={(e) =>
                setEditCoupon({ ...editCoupon, type: e.target.value as 'percent' | 'fixed' })
              }
              className="px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
            >
              <option value="percent">Percent (%)</option>
              <option value="fixed">Fixed PHP (₱)</option>
            </select>
            <input
              type="number"
              required
              min={1}
              value={editCoupon.value}
              onChange={(e) => setEditCoupon({ ...editCoupon, value: Number(e.target.value) })}
              className="px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
            />
            <input
              type="date"
              required
              value={editCoupon.expiry}
              onChange={(e) => setEditCoupon({ ...editCoupon, expiry: e.target.value })}
              className="px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
            />
          </div>
          <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={editCoupon.active}
              onChange={(e) => setEditCoupon({ ...editCoupon, active: e.target.checked })}
            />
            <span>Active</span>
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditCoupon(null)}
              className="px-4 py-2 rounded border border-[#D4A437]/45 text-xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 rounded bg-[#8B0F1F] text-[#FBF4E4] text-xs font-semibold cursor-pointer"
            >
              Save Coupon
            </button>
          </div>
        </form>
      )}

      {tab === 'coupons' && !editCoupon && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {coupons.length === 0 ? (
            <p className="text-xs opacity-75">No coupons created yet.</p>
          ) : (
            coupons.map((c) => (
              <div
                key={c.id}
                className="p-4 rounded-xl border border-[#D4A437]/35 bg-[#F5EBD6] dark:bg-[#33060C] flex items-center justify-between"
              >
                <div>
                  <p className="font-display text-lg font-bold text-[#8B0F1F] dark:text-[#F2C96B]">
                    {c.code}
                  </p>
                  <p className="text-xs">
                    {c.type === 'percent' ? `${c.value}% off` : `₱${c.value} off`} · Exp {c.expiry} ·{' '}
                    {c.active ? 'Active' : 'Inactive'}
                  </p>
                </div>
                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEditCoupon(c)}
                    className="p-1.5 rounded border border-[#D4A437]/40 cursor-pointer"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteCoupon(c)}
                    className="p-1.5 rounded border border-[#8B0F1F]/40 text-[#8B0F1F] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* REVIEWS TAB */}
      {tab === 'reviews' && (
        <div className="space-y-3">
          {reviews.length === 0 ? (
            <p className="text-xs opacity-75">No customer reviews submitted yet.</p>
          ) : (
            reviews.map((r) => (
              <div
                key={r.id}
                className="p-4 rounded-xl border border-[#D4A437]/35 bg-[#F5EBD6] dark:bg-[#33060C] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold">{r.productName}</span>
                    <span>·</span>
                    <span>{r.userName}</span>
                    <span className="inline-flex text-[#D4A437]">
                      {Array.from({ length: r.rating }).map((_, i) => (
                        <Star key={i} className="w-3 h-3 fill-current" />
                      ))}
                    </span>
                  </div>
                  <p className="opacity-90">{r.comment}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleApproveReview(r, !r.approved)}
                    className={`inline-flex items-center gap-1 px-3 py-1.5 rounded text-xs font-semibold cursor-pointer ${
                      r.approved
                        ? 'bg-[#1E7F74] text-[#FBF4E4]'
                        : 'border border-[#D4A437]/50'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{r.approved ? 'Approved' : 'Approve'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteReview(r)}
                    className="p-1.5 rounded border border-[#8B0F1F]/40 text-[#8B0F1F] cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};
