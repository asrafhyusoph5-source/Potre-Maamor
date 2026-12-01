import React, { useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  Edit3,
  FolderKanban,
  Plus,
  Star,
  Trash2,
} from 'lucide-react';
import { db } from '../../firebase';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import { formatFirestoreError, logAdminActivity } from '../../lib/adminUtils';
import { Coupon, Product, ProductReview, ShopCategory } from '../../types/heritage';

export const AdminShopView: React.FC = () => {
  const { profile } = useAuth();
  const { allProducts, categories, activeCategories, refreshData } = useData();
  const { showToast, confirm } = useToast();

  const [tab, setTab] = useState<'products' | 'categories' | 'coupons' | 'reviews'>('products');
  const [catFilter, setCatFilter] = useState<string>('All');
  const [editing, setEditing] = useState<Product | null>(null);
  const [saving, setSaving] = useState(false);

  // Bulk category assignment
  const [selectedProdIds, setSelectedProdIds] = useState<string[]>([]);
  const [bulkCatId, setBulkCatId] = useState<string>('');

  // Categories tab state
  const [editCategory, setEditCategory] = useState<ShopCategory | null>(null);

  // Coupons & Reviews
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [editCoupon, setEditCoupon] = useState<Coupon | null>(null);
  const [reviews, setReviews] = useState<ProductReview[]>([]);

  const loadShopExtras = async () => {
    try {
      const [cSnap, rSnap] = await Promise.all([
        getDocs(queryLimitCollection('coupons')),
        getDocs(queryLimitCollection('reviews')),
      ]);
      setCoupons(cSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Coupon, 'id'>) })));
      setReviews(rSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProductReview, 'id'>) })));
    } catch {
      // ignore if empty
    }
  };

  useEffect(() => {
    void loadShopExtras();
  }, []);

  function queryLimitCollection(name: string) {
    return collection(db, name);
  }

  const needsCategoryProducts = useMemo(
    () => allProducts.filter((p) => p.needsCategory || !p.categoryId || p.category === 'N/A'),
    [allProducts]
  );

  const openNewProduct = () => {
    const firstActive = activeCategories[0];
    setEditing({
      id: `prod-${Date.now()}`,
      slug: '',
      name: '',
      category: firstActive?.name || 'Clothing',
      categoryId: firstActive?.id || '',
      needsCategory: !firstActive,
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
      sku: `PM-${String(allProducts.length + 1).padStart(3, '0')}`,
      costPrice: 800,
      lowStockThreshold: 5,
      reorderLevel: 8,
      featured: false,
      published: true,
      isBundle: false,
    });
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;

    const chosenCat = categories.find((c) => c.id === editing.categoryId);
    if (editing.published !== false && (!chosenCat || chosenCat.active === false)) {
      showToast('Select an active category before publishing this product.', 'error');
      return;
    }

    setSaving(true);
    const now = new Date().toISOString();
    try {
      const imgs = (editing.images || []).map((u) => u.trim()).filter(Boolean);
      const primaryImg = imgs[0] || editing.image;
      const cleanSlug =
        editing.slug.trim() ||
        editing.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

      const payload: Product = {
        ...editing,
        slug: cleanSlug,
        categoryId: chosenCat ? chosenCat.id : '',
        category: chosenCat ? chosenCat.name : 'N/A',
        needsCategory: !chosenCat,
        image: primaryImg,
        images: imgs.length > 0 ? imgs : [primaryImg],
        alt: editing.alt || editing.name,
        inStock: (editing.stock ?? 0) > 0,
        updatedAt: now,
        isBundle: chosenCat?.slug === 'gifts-bundles' || chosenCat?.name === 'Gifts & Bundles' || !!editing.isBundle,
      };
      await setDoc(doc(db, 'products', payload.id), payload);
      await logAdminActivity(profile?.email || 'admin', 'Saved Product', payload.name, profile?.name);
      await refreshData();
      setEditing(null);
      showToast('Product saved to Firestore.', 'success');
    } catch (err) {
      showToast(formatFirestoreError(err, 'save product'), 'error');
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
    try {
      await deleteDoc(doc(db, 'products', p.id));
      await logAdminActivity(profile?.email || 'admin', 'Deleted Product', p.name, profile?.name);
      await refreshData();
      showToast('Product removed.', 'success');
    } catch (err) {
      showToast(formatFirestoreError(err, 'delete product'), 'error');
    }
  };

  const handleBulkAssignCategory = async () => {
    if (selectedProdIds.length === 0 || !bulkCatId) {
      showToast('Select products and a target category.', 'error');
      return;
    }
    const targetCat = categories.find((c) => c.id === bulkCatId);
    if (!targetCat) return;

    setSaving(true);
    const now = new Date().toISOString();
    try {
      for (let i = 0; i < selectedProdIds.length; i += 400) {
        const chunk = selectedProdIds.slice(i, i + 400);
        const batch = writeBatch(db);
        chunk.forEach((pid) => {
          batch.update(doc(db, 'products', pid), {
            categoryId: targetCat.id,
            category: targetCat.name,
            needsCategory: false,
            updatedAt: now,
          });
        });
        await batch.commit();
      }
      await logAdminActivity(
        profile?.email || 'admin',
        'Bulk Assigned Category',
        `${selectedProdIds.length} product(s) -> ${targetCat.name}`,
        profile?.name
      );
      setSelectedProdIds([]);
      setBulkCatId('');
      await refreshData();
      showToast(`Assigned ${targetCat.name} to selected products.`, 'success');
    } catch (err) {
      showToast(formatFirestoreError(err, 'assign categories'), 'error');
    } finally {
      setSaving(false);
    }
  };

  // CATEGORIES ACTIONS
  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editCategory || !editCategory.name.trim()) return;
    setSaving(true);
    try {
      const id = editCategory.id || `cat-${Date.now()}`;
      const cleanName = editCategory.name.trim();
      const cleanSlug =
        editCategory.slug.trim() ||
        cleanName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

      await setDoc(doc(db, 'categories', id), {
        name: cleanName,
        slug: cleanSlug,
        order: Number(editCategory.order) || 1,
        active: editCategory.active !== false,
      });

      await logAdminActivity(profile?.email || 'admin', 'Saved Category', cleanName, profile?.name);
      setEditCategory(null);
      await refreshData();
      showToast(`Category "${cleanName}" saved.`, 'success');
    } catch (err) {
      showToast(formatFirestoreError(err, 'save category'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleMoveCategory = async (idx: number, direction: -1 | 1) => {
    const swapIdx = idx + direction;
    if (swapIdx < 0 || swapIdx >= categories.length) return;
    const current = categories[idx];
    const neighbor = categories[swapIdx];
    try {
      const batch = writeBatch(db);
      batch.update(doc(db, 'categories', current.id), { order: neighbor.order ?? swapIdx + 1 });
      batch.update(doc(db, 'categories', neighbor.id), { order: current.order ?? idx + 1 });
      await batch.commit();
      await refreshData();
    } catch (err) {
      showToast(formatFirestoreError(err, 'reorder categories'), 'error');
    }
  };

  const handleDeleteCategory = async (cat: ShopCategory) => {
    const affected = allProducts.filter((p) => p.categoryId === cat.id);
    const ok = await confirm({
      title: `Delete "${cat.name}"?`,
      message:
        affected.length > 0
          ? `${affected.length} product(s) currently belong to "${cat.name}". Deleting this category will NOT delete products—they will be marked "Needs category" and hidden from the storefront until reassigned.`
          : `Delete empty category "${cat.name}"?`,
      confirmLabel: 'Delete Category',
      destructive: true,
    });
    if (!ok) return;

    setSaving(true);
    try {
      const now = new Date().toISOString();
      if (affected.length > 0) {
        for (let i = 0; i < affected.length; i += 400) {
          const chunk = affected.slice(i, i + 400);
          const batch = writeBatch(db);
          chunk.forEach((p) => {
            batch.update(doc(db, 'products', p.id), {
              categoryId: '',
              category: 'N/A',
              needsCategory: true,
              updatedAt: now,
            });
          });
          await batch.commit();
        }
      }
      await deleteDoc(doc(db, 'categories', cat.id));
      await logAdminActivity(
        profile?.email || 'admin',
        'Deleted Category',
        `${cat.name} (${affected.length} products marked N/A)`,
        profile?.name
      );
      await refreshData();
      showToast(
        affected.length > 0
          ? `Category removed. ${affected.length} product(s) marked as Needs category.`
          : 'Category removed.',
        'success'
      );
    } catch (err) {
      showToast(formatFirestoreError(err, 'delete category'), 'error');
    } finally {
      setSaving(false);
    }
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
      await logAdminActivity(profile?.email || 'admin', 'Saved Coupon', code, profile?.name);
      setEditCoupon(null);
      await loadShopExtras();
      showToast(`Coupon ${code} saved.`, 'success');
    } catch (err) {
      showToast(formatFirestoreError(err, 'save coupon'), 'error');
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
    try {
      await deleteDoc(doc(db, 'coupons', c.id));
      await loadShopExtras();
      showToast('Coupon deleted.', 'success');
    } catch (err) {
      showToast(formatFirestoreError(err, 'delete coupon'), 'error');
    }
  };

  const handleApproveReview = async (rev: ProductReview, approved: boolean) => {
    try {
      await updateDoc(doc(db, 'reviews', rev.id), { approved });
      await logAdminActivity(
        profile?.email || 'admin',
        approved ? 'Approved Review' : 'Unpublished Review',
        rev.productName,
        profile?.name
      );
      await loadShopExtras();
      showToast(approved ? 'Review approved.' : 'Review hidden.', 'success');
    } catch (err) {
      showToast(formatFirestoreError(err, 'update review'), 'error');
    }
  };

  const handleDeleteReview = async (rev: ProductReview) => {
    const ok = await confirm({
      title: 'Delete Review?',
      message: `Remove review by ${rev.userName}?`,
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteDoc(doc(db, 'reviews', rev.id));
      await loadShopExtras();
      showToast('Review deleted.', 'success');
    } catch (err) {
      showToast(formatFirestoreError(err, 'delete review'), 'error');
    }
  };

  const filterPills = useMemo(
    () => ['All', ...categories.map((c) => c.name), 'N/A'],
    [categories]
  );

  const visibleProducts = allProducts.filter((p) => {
    if (catFilter === 'All') return true;
    if (catFilter === 'N/A') return p.needsCategory || !p.categoryId || p.category === 'N/A';
    return p.category === catFilter;
  });

  // Check if coupon limit used
  void limit;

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
            onClick={() => setTab('categories')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold cursor-pointer ${
              tab === 'categories'
                ? 'bg-[#8B0F1F] text-[#FBF4E4]'
                : 'bg-[#F5EBD6] dark:bg-[#33060C] border border-[#D4A437]/40'
            }`}
          >
            <FolderKanban className="w-3.5 h-3.5" />
            Categories ({categories.length})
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
        {tab === 'categories' && !editCategory && (
          <button
            type="button"
            onClick={() =>
              setEditCategory({
                id: '',
                name: '',
                slug: '',
                order: categories.length + 1,
                active: true,
              })
            }
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#8B0F1F] text-[#FBF4E4] text-xs font-semibold border border-[#D4A437] cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#F2C96B]" /> Add Category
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

      {/* Needs Category Banner */}
      {needsCategoryProducts.length > 0 && tab === 'products' && !editing && (
        <div className="p-4 rounded-xl border border-[#8B0F1F] bg-[#8B0F1F]/10 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-[#8B0F1F] dark:text-[#F2C96B] font-semibold">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>
              {needsCategoryProducts.length} product(s) need a category (hidden from public storefront until assigned).
            </span>
          </div>
          <button
            type="button"
            onClick={() => setCatFilter('N/A')}
            className="px-3 py-1.5 rounded bg-[#8B0F1F] text-[#FBF4E4] font-semibold cursor-pointer"
          >
            Show Uncategorized ({needsCategoryProducts.length})
          </button>
        </div>
      )}

      {/* PRODUCTS TAB */}
      {tab === 'products' && !editing && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {filterPills.map((c) => (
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

            {selectedProdIds.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 p-2 rounded-lg bg-[#4A0A12] text-[#FBF4E4] text-xs">
                <span className="font-semibold px-1">{selectedProdIds.length} selected:</span>
                <select
                  value={bulkCatId}
                  onChange={(e) => setBulkCatId(e.target.value)}
                  className="px-2.5 py-1 rounded bg-[#2A070C] border border-[#D4A437]/50 text-[#FBF4E4]"
                >
                  <option value="">Assign category...</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {!c.active ? '(Inactive)' : ''}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={saving || !bulkCatId}
                  onClick={handleBulkAssignCategory}
                  className="px-3 py-1 rounded bg-[#D4A437] text-[#2A070C] font-bold disabled:opacity-50 cursor-pointer"
                >
                  Assign Category
                </button>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-[#D4A437]/30 text-[#5C3A3F] dark:text-[#F5EBD6]/70">
                  <th className="py-3 px-3 w-8">
                    <input
                      type="checkbox"
                      aria-label="Select all visible products"
                      checked={
                        visibleProducts.length > 0 &&
                        visibleProducts.every((p) => selectedProdIds.includes(p.id))
                      }
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedProdIds(visibleProducts.map((p) => p.id));
                        } else {
                          setSelectedProdIds([]);
                        }
                      }}
                    />
                  </th>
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
                  const threshold = p.lowStockThreshold ?? 5;
                  return (
                    <tr key={p.id} className="hover:bg-[#8B0F1F]/5">
                      <td className="py-3 px-3">
                        <input
                          type="checkbox"
                          aria-label={`Select ${p.name}`}
                          checked={selectedProdIds.includes(p.id)}
                          onChange={(e) =>
                            setSelectedProdIds((prev) =>
                              e.target.checked ? [...prev, p.id] : prev.filter((id) => id !== p.id)
                            )
                          }
                        />
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-semibold">{p.name}</p>
                        <p className="text-[11px] opacity-75">
                          {p.sku ? `${p.sku} · ` : ''}
                          {p.badge ? `${p.badge} · ` : ''}
                          {p.artisanOrigin}
                        </p>
                      </td>
                      <td className="py-3 px-4">
                        {p.needsCategory || !p.categoryId || p.category === 'N/A' ? (
                          <span className="inline-block px-2 py-0.5 rounded bg-[#8B0F1F] text-[#FBF4E4] text-[10px] font-bold">
                            Needs category
                          </span>
                        ) : (
                          <span>{p.category}</span>
                        )}
                      </td>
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
                        <span className={st <= threshold ? 'font-bold text-[#8B0F1F] dark:text-[#F2C96B]' : ''}>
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
                value={editing.categoryId || ''}
                onChange={(e) => {
                  const found = categories.find((c) => c.id === e.target.value);
                  setEditing({
                    ...editing,
                    categoryId: e.target.value,
                    category: found?.name || 'N/A',
                    needsCategory: !found,
                  });
                }}
                className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
              >
                <option value="">N/A (Needs category)</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} {!c.active ? '(Inactive)' : ''}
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

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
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
            <div>
              <label className="block text-xs font-medium mb-1">SKU</label>
              <input
                value={editing.sku || ''}
                onChange={(e) => setEditing({ ...editing, sku: e.target.value })}
                placeholder="PM-021"
                className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Low-Stock Threshold</label>
              <input
                type="number"
                min={0}
                value={editing.lowStockThreshold ?? 5}
                onChange={(e) =>
                  setEditing({ ...editing, lowStockThreshold: Number(e.target.value) })
                }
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

      {/* CATEGORIES TAB */}
      {tab === 'categories' && editCategory && (
        <form
          onSubmit={handleSaveCategory}
          className="p-6 rounded-xl border border-[#D4A437]/45 bg-[#F5EBD6] dark:bg-[#33060C] space-y-4 text-xs"
        >
          <h3 className="font-display text-lg text-[#8B0F1F] dark:text-[#F2C96B]">
            {editCategory.id ? `Edit Category: ${editCategory.name}` : 'Create Shop Category'}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block font-semibold mb-1">Category Name</label>
              <input
                required
                value={editCategory.name}
                onChange={(e) => setEditCategory({ ...editCategory, name: e.target.value })}
                placeholder="Handwoven Textiles"
                className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Slug</label>
              <input
                value={editCategory.slug}
                onChange={(e) => setEditCategory({ ...editCategory, slug: e.target.value })}
                placeholder="auto-generated if blank"
                className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
              />
            </div>
            <div>
              <label className="block font-semibold mb-1">Display Order</label>
              <input
                type="number"
                min={1}
                value={editCategory.order}
                onChange={(e) => setEditCategory({ ...editCategory, order: Number(e.target.value) })}
                className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
              />
            </div>
          </div>
          <label className="inline-flex items-center gap-2 font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={editCategory.active}
              onChange={(e) => setEditCategory({ ...editCategory, active: e.target.checked })}
            />
            <span>Active on Public Shop</span>
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setEditCategory(null)}
              className="px-4 py-2 rounded border border-[#D4A437]/45 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-5 py-2 rounded bg-[#8B0F1F] text-[#FBF4E4] font-semibold border border-[#D4A437] cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Category'}
            </button>
          </div>
        </form>
      )}

      {tab === 'categories' && !editCategory && (
        <div className="rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-[#D4A437]/30 opacity-75">
                <th className="py-3 px-4">Order</th>
                <th className="py-3 px-4">Category Name</th>
                <th className="py-3 px-4">Slug</th>
                <th className="py-3 px-4 text-right">Products</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D4A437]/20">
              {categories.map((cat, idx) => {
                const count = allProducts.filter((p) => p.categoryId === cat.id).length;
                return (
                  <tr key={cat.id} className="hover:bg-[#8B0F1F]/5">
                    <td className="py-3 px-4">
                      <div className="inline-flex items-center gap-1">
                        <span className="tabular-nums font-semibold w-5">{cat.order ?? idx + 1}</span>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveCategory(idx, -1)}
                          className="p-1 rounded border border-[#D4A437]/30 disabled:opacity-30 cursor-pointer"
                          aria-label="Move up"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === categories.length - 1}
                          onClick={() => handleMoveCategory(idx, 1)}
                          className="p-1 rounded border border-[#D4A437]/30 disabled:opacity-30 cursor-pointer"
                          aria-label="Move down"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                      </div>
                    </td>
                    <td className="py-3 px-4 font-semibold">{cat.name}</td>
                    <td className="py-3 px-4 font-mono text-[11px] opacity-80">{cat.slug}</td>
                    <td className="py-3 px-4 text-right tabular-nums font-semibold">{count}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                          cat.active
                            ? 'bg-[#1E7F74] text-[#FBF4E4]'
                            : 'bg-[#5C3A3F] text-[#FBF4E4]'
                        }`}
                      >
                        {cat.active ? 'Active' : 'Inactive'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right space-x-1.5 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setEditCategory(cat)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#D4A437]/45 cursor-pointer"
                      >
                        <Edit3 className="w-3.5 h-3.5" /> Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteCategory(cat)}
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
