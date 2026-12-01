import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  AlertTriangle,
  Download,
  Edit3,
  History,
  Minus,
  PackageCheck,
  PackagePlus,
  Plus,
  Search,
  Trash2,
  Truck,
  Upload,
  X,
} from 'lucide-react';
import { db } from '../../firebase';
import { useAuth } from '../../contexts/AuthContext';
import { useData } from '../../contexts/DataContext';
import { useToast } from '../../contexts/ToastContext';
import { exportToCsv, formatFirestoreError, logAdminActivity } from '../../lib/adminUtils';
import {
  Product,
  ProductVariant,
  StockMovement,
  StockMovementReason,
  Supplier,
} from '../../types/heritage';

const MANUAL_REASONS: StockMovementReason[] = [
  'Restock',
  'Damaged',
  'Returned',
  'Correction',
  'Lost',
  'Manual sale',
];

const PAGE_SIZE = 15;

function parseCsvLines(raw: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < raw.length; i++) {
    const ch = raw[i];
    const next = raw[i + 1];
    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(cell.trim());
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && next === '\n') i++;
      row.push(cell.trim());
      if (row.some((c) => c !== '')) rows.push(row);
      row = [];
      cell = '';
    } else {
      cell += ch;
    }
  }
  row.push(cell.trim());
  if (row.some((c) => c !== '')) rows.push(row);
  return rows;
}

export const AdminInventoryView: React.FC = () => {
  const { user, profile } = useAuth();
  const { allProducts, categories, refreshData } = useData();
  const { showToast, confirm } = useToast();

  const [subTab, setSubTab] = useState<'overview' | 'movements' | 'suppliers'>('overview');

  // Overview state
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState<'all' | 'in' | 'low' | 'out'>('all');
  const [sortBy, setSortBy] = useState<'name' | 'sku' | 'stock' | 'value'>('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);

  // Selected IDs for bulk edit
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [bulkMode, setBulkMode] = useState<'threshold' | 'adjust'>('threshold');
  const [bulkThreshold, setBulkThreshold] = useState(5);
  const [bulkDelta, setBulkDelta] = useState(0);
  const [bulkReason, setBulkReason] = useState<StockMovementReason>('Restock');
  const [bulkNote, setBulkNote] = useState('');

  // Quick Adjust Modal
  const [adjustTarget, setAdjustTarget] = useState<Product | null>(null);
  const [adjustDelta, setAdjustDelta] = useState<number>(1);
  const [adjustVariant, setAdjustVariant] = useState<string>('Overall');
  const [adjustReason, setAdjustReason] = useState<StockMovementReason>('Restock');
  const [adjustNote, setAdjustNote] = useState('');

  // Edit Inventory Fields Modal (strictly allowed keys only)
  const [metaTarget, setMetaTarget] = useState<Product | null>(null);
  const [metaForm, setMetaForm] = useState({
    sku: '',
    costPrice: 0,
    lowStockThreshold: 5,
    reorderLevel: 8,
    variants: [] as ProductVariant[],
  });

  // Movements state
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [mvLimit, setMvLimit] = useState(60);
  const [mvLoading, setMvLoading] = useState(false);
  const [mvSearch, setMvSearch] = useState('');
  const [mvReason, setMvReason] = useState('All');

  // Suppliers & Restock state
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [supLoading, setSupLoading] = useState(false);
  const [editSupplier, setEditSupplier] = useState<Supplier | null>(null);
  const [restockForm, setRestockForm] = useState({
    productId: '',
    supplierId: '',
    qty: 10,
    costPrice: '',
    note: '',
  });

  const [saving, setSaving] = useState(false);

  const loadMovements = useCallback(async () => {
    setMvLoading(true);
    try {
      const snap = await getDocs(
        query(collection(db, 'stockMovements'), orderBy('createdAt', 'desc'), limit(mvLimit))
      );
      setMovements(
        snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<StockMovement, 'id'>) }))
      );
    } catch (err) {
      showToast(formatFirestoreError(err, 'load stock movements'), 'error');
    } finally {
      setMvLoading(false);
    }
  }, [mvLimit, showToast]);

  const loadSuppliers = useCallback(async () => {
    setSupLoading(true);
    try {
      const snap = await getDocs(query(collection(db, 'suppliers'), limit(100)));
      const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Supplier, 'id'>) }));
      rows.sort((a, b) => a.name.localeCompare(b.name));
      setSuppliers(rows);
    } catch (err) {
      showToast(formatFirestoreError(err, 'load suppliers'), 'error');
    } finally {
      setSupLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (subTab === 'movements') {
      void loadMovements();
    } else if (subTab === 'suppliers') {
      void loadSuppliers();
    }
  }, [subTab, loadMovements, loadSuppliers]);

  // KPI metrics
  const kpis = useMemo(() => {
    const totalSkus = allProducts.length;
    let totalUnits = 0;
    let totalValue = 0;
    let lowCount = 0;
    let outCount = 0;

    allProducts.forEach((p) => {
      const st = typeof p.stock === 'number' ? p.stock : p.inStock ? 10 : 0;
      const threshold = p.lowStockThreshold ?? 5;
      const cost = p.costPrice ?? Math.round(p.pricePhp * 0.55);
      totalUnits += st;
      totalValue += st * cost;
      if (st <= 0) outCount += 1;
      else if (st <= threshold) lowCount += 1;
    });

    return { totalSkus, totalUnits, totalValue, lowCount, outCount };
  }, [allProducts]);

  // Filtered & sorted products
  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = allProducts.filter((p) => {
      const st = typeof p.stock === 'number' ? p.stock : p.inStock ? 10 : 0;
      const threshold = p.lowStockThreshold ?? 5;
      if (catFilter !== 'All') {
        if (catFilter === 'N/A' && !p.needsCategory && p.category !== 'N/A') return false;
        if (catFilter !== 'N/A' && p.category !== catFilter) return false;
      }
      if (statusFilter === 'out' && st > 0) return false;
      if (statusFilter === 'low' && (st <= 0 || st > threshold)) return false;
      if (statusFilter === 'in' && st <= threshold) return false;
      if (q) {
        const sku = (p.sku || '').toLowerCase();
        const origin = (p.artisanOrigin || '').toLowerCase();
        if (!p.name.toLowerCase().includes(q) && !sku.includes(q) && !origin.includes(q)) {
          return false;
        }
      }
      return true;
    });

    list.sort((a, b) => {
      const stA = a.stock ?? 0;
      const stB = b.stock ?? 0;
      const valA = stA * (a.costPrice ?? Math.round(a.pricePhp * 0.55));
      const valB = stB * (b.costPrice ?? Math.round(b.pricePhp * 0.55));
      let cmp = 0;
      if (sortBy === 'name') cmp = a.name.localeCompare(b.name);
      else if (sortBy === 'sku') cmp = (a.sku || '').localeCompare(b.sku || '');
      else if (sortBy === 'stock') cmp = stA - stB;
      else if (sortBy === 'value') cmp = valA - valB;
      return sortDir === 'asc' ? cmp : -cmp;
    });

    return list;
  }, [allProducts, catFilter, search, sortBy, sortDir, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const pagedProducts = filteredProducts.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [search, catFilter, statusFilter]);

  const toggleSort = (col: typeof sortBy) => {
    if (sortBy === col) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(col);
      setSortDir('asc');
    }
  };

  // Strictly allowed product payload helper
  const buildAllowedInventoryPatch = (patch: {
    stock?: number;
    variants?: ProductVariant[];
    lowStockThreshold?: number;
    sku?: string;
    costPrice?: number;
    reorderLevel?: number;
    updatedAt: string;
  }) => {
    const out: Record<string, unknown> = { updatedAt: patch.updatedAt };
    if (typeof patch.stock === 'number') out.stock = patch.stock;
    if (patch.variants !== undefined) out.variants = patch.variants;
    if (typeof patch.lowStockThreshold === 'number') out.lowStockThreshold = patch.lowStockThreshold;
    if (typeof patch.sku === 'string') out.sku = patch.sku;
    if (typeof patch.costPrice === 'number') out.costPrice = patch.costPrice;
    if (typeof patch.reorderLevel === 'number') out.reorderLevel = patch.reorderLevel;
    return out;
  };

  const openAdjustModal = (p: Product) => {
    setAdjustTarget(p);
    setAdjustDelta(1);
    setAdjustVariant('Overall');
    setAdjustReason('Restock');
    setAdjustNote('');
  };

  const handleApplyAdjustment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustTarget || adjustDelta === 0) return;
    const before = typeof adjustTarget.stock === 'number' ? adjustTarget.stock : 0;
    const after = Math.max(0, before + adjustDelta);
    const actualChange = after - before;
    if (actualChange === 0 && adjustDelta < 0 && before === 0) {
      showToast('Stock is already 0.', 'error');
      return;
    }

    setSaving(true);
    const now = new Date().toISOString();
    try {
      let updatedVariants: ProductVariant[] | undefined = undefined;
      if (adjustVariant !== 'Overall' && adjustTarget.variants.length > 0) {
        const [vLabel, vOpt] = adjustVariant.split('::');
        updatedVariants = adjustTarget.variants.map((vg) => {
          if (vg.label !== vLabel) return vg;
          const prevMap = { ...(vg.stockByOption || {}) };
          const curOptStock = prevMap[vOpt] ?? 0;
          prevMap[vOpt] = Math.max(0, curOptStock + adjustDelta);
          return { ...vg, stockByOption: prevMap };
        });
      }

      const batch = writeBatch(db);
      batch.update(
        doc(db, 'products', adjustTarget.id),
        buildAllowedInventoryPatch({
          stock: after,
          variants: updatedVariants,
          updatedAt: now,
        })
      );

      const mvRef = doc(collection(db, 'stockMovements'));
      batch.set(mvRef, {
        productId: adjustTarget.id,
        productName: adjustTarget.name,
        variant: adjustVariant === 'Overall' ? 'All / Default' : adjustVariant.replace('::', ': '),
        change: actualChange,
        before,
        after,
        reason: adjustReason,
        note: adjustNote.trim(),
        byUid: user?.uid || '',
        byName: profile?.name || profile?.email || 'Staff',
        createdAt: now,
      });

      await batch.commit();
      await logAdminActivity(
        profile?.email || 'staff',
        `Adjusted Stock (${actualChange >= 0 ? '+' : ''}${actualChange})`,
        `${adjustTarget.name} [${adjustReason}]`,
        profile?.name
      );
      await refreshData();
      setAdjustTarget(null);
      showToast(`Stock updated to ${after} units.`, 'success');
    } catch (err) {
      showToast(formatFirestoreError(err, 'adjust stock'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const openMetaModal = (p: Product) => {
    setMetaTarget(p);
    setMetaForm({
      sku: p.sku || '',
      costPrice: p.costPrice ?? Math.round(p.pricePhp * 0.55),
      lowStockThreshold: p.lowStockThreshold ?? 5,
      reorderLevel: p.reorderLevel ?? 8,
      variants: (p.variants || []).map((v) => ({
        ...v,
        stockByOption: { ...(v.stockByOption || {}) },
      })),
    });
  };

  const handleSaveMeta = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!metaTarget) return;
    setSaving(true);
    const now = new Date().toISOString();
    try {
      await updateDoc(
        doc(db, 'products', metaTarget.id),
        buildAllowedInventoryPatch({
          sku: metaForm.sku.trim(),
          costPrice: Math.max(0, Number(metaForm.costPrice)),
          lowStockThreshold: Math.max(0, Number(metaForm.lowStockThreshold)),
          reorderLevel: Math.max(0, Number(metaForm.reorderLevel)),
          variants: metaForm.variants,
          updatedAt: now,
        })
      );
      await logAdminActivity(
        profile?.email || 'staff',
        'Updated Inventory Metadata',
        `${metaTarget.name} (SKU: ${metaForm.sku.trim()})`,
        profile?.name
      );
      await refreshData();
      setMetaTarget(null);
      showToast('Inventory details saved.', 'success');
    } catch (err) {
      showToast(formatFirestoreError(err, 'update inventory metadata'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleBulkApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedIds.length === 0) return;
    setSaving(true);
    const now = new Date().toISOString();
    try {
      const targetProducts = allProducts.filter((p) => selectedIds.includes(p.id));
      for (let i = 0; i < targetProducts.length; i += 200) {
        const chunk = targetProducts.slice(i, i + 200);
        const batch = writeBatch(db);
        chunk.forEach((p) => {
          if (bulkMode === 'threshold') {
            batch.update(
              doc(db, 'products', p.id),
              buildAllowedInventoryPatch({
                lowStockThreshold: Math.max(0, Number(bulkThreshold)),
                updatedAt: now,
              })
            );
          } else {
            const before = p.stock ?? 0;
            const after = Math.max(0, before + Number(bulkDelta));
            batch.update(
              doc(db, 'products', p.id),
              buildAllowedInventoryPatch({ stock: after, updatedAt: now })
            );
            batch.set(doc(collection(db, 'stockMovements')), {
              productId: p.id,
              productName: p.name,
              variant: 'Bulk Adjustment',
              change: after - before,
              before,
              after,
              reason: bulkReason,
              note: bulkNote.trim() || 'Bulk inventory update',
              byUid: user?.uid || '',
              byName: profile?.name || profile?.email || 'Staff',
              createdAt: now,
            });
          }
        });
        await batch.commit();
      }
      await logAdminActivity(
        profile?.email || 'staff',
        bulkMode === 'threshold' ? 'Bulk Updated Low-Stock Threshold' : 'Bulk Stock Adjustment',
        `${selectedIds.length} products`,
        profile?.name
      );
      await refreshData();
      setBulkModalOpen(false);
      setSelectedIds([]);
      showToast(`Updated ${targetProducts.length} products.`, 'success');
    } catch (err) {
      showToast(formatFirestoreError(err, 'apply bulk inventory edit'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleExportCsv = () => {
    exportToCsv(
      'potre-maamor-inventory.csv',
      [
        'sku',
        'id',
        'name',
        'category',
        'stock',
        'lowStockThreshold',
        'reorderLevel',
        'costPrice',
        'inventoryValuePhp',
      ],
      filteredProducts.map((p) => {
        const st = p.stock ?? 0;
        const cost = p.costPrice ?? Math.round(p.pricePhp * 0.55);
        return [
          p.sku || '',
          p.id,
          p.name,
          p.category,
          st,
          p.lowStockThreshold ?? 5,
          p.reorderLevel ?? 8,
          cost,
          st * cost,
        ];
      })
    );
  };

  const handleImportCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const rows = parseCsvLines(text);
      if (rows.length < 2) {
        showToast('CSV must contain a header row and at least one data row.', 'error');
        return;
      }

      const headers = rows[0].map((h) => h.toLowerCase().trim());
      const skuIdx = headers.indexOf('sku');
      const idIdx = headers.indexOf('id');
      const nameIdx = headers.indexOf('name');
      const stockIdx = headers.indexOf('stock');
      const threshIdx = headers.indexOf('lowstockthreshold');
      const reorderIdx = headers.indexOf('reorderlevel');
      const costIdx = headers.indexOf('costprice');

      if (skuIdx === -1 && idIdx === -1 && nameIdx === -1) {
        showToast('CSV header must include sku, id, or name column.', 'error');
        return;
      }

      const matches: Array<{ product: Product; stock?: number; lowStockThreshold?: number; reorderLevel?: number; costPrice?: number }> = [];
      rows.slice(1).forEach((cols) => {
        const skuVal = skuIdx > -1 ? cols[skuIdx]?.toLowerCase() : '';
        const idVal = idIdx > -1 ? cols[idIdx] : '';
        const nameVal = nameIdx > -1 ? cols[nameIdx]?.toLowerCase() : '';
        const found = allProducts.find(
          (p) =>
            (idVal && p.id === idVal) ||
            (skuVal && (p.sku || '').toLowerCase() === skuVal) ||
            (nameVal && p.name.toLowerCase() === nameVal)
        );
        if (!found) return;
        matches.push({
          product: found,
          stock: stockIdx > -1 && cols[stockIdx] !== '' ? Math.max(0, Number(cols[stockIdx])) : undefined,
          lowStockThreshold:
            threshIdx > -1 && cols[threshIdx] !== '' ? Math.max(0, Number(cols[threshIdx])) : undefined,
          reorderLevel:
            reorderIdx > -1 && cols[reorderIdx] !== '' ? Math.max(0, Number(cols[reorderIdx])) : undefined,
          costPrice:
            costIdx > -1 && cols[costIdx] !== '' ? Math.max(0, Number(cols[costIdx])) : undefined,
        });
      });

      if (matches.length === 0) {
        showToast('No matching SKUs or products found in CSV.', 'error');
        return;
      }

      const ok = await confirm({
        title: 'Import Inventory CSV?',
        message: `Apply updates to ${matches.length} matched product(s)? Stock changes will be recorded in Movement History.`,
        confirmLabel: `Update ${matches.length} Products`,
      });
      if (!ok) return;

      setSaving(true);
      const now = new Date().toISOString();
      for (let i = 0; i < matches.length; i += 200) {
        const chunk = matches.slice(i, i + 200);
        const batch = writeBatch(db);
        chunk.forEach((m) => {
          const patch = buildAllowedInventoryPatch({
            stock: Number.isFinite(m.stock) ? m.stock : undefined,
            lowStockThreshold: Number.isFinite(m.lowStockThreshold) ? m.lowStockThreshold : undefined,
            reorderLevel: Number.isFinite(m.reorderLevel) ? m.reorderLevel : undefined,
            costPrice: Number.isFinite(m.costPrice) ? m.costPrice : undefined,
            updatedAt: now,
          });
          batch.update(doc(db, 'products', m.product.id), patch);

          const prevStock = m.product.stock ?? 0;
          if (typeof m.stock === 'number' && Number.isFinite(m.stock) && m.stock !== prevStock) {
            batch.set(doc(collection(db, 'stockMovements')), {
              productId: m.product.id,
              productName: m.product.name,
              variant: 'CSV Import',
              change: m.stock - prevStock,
              before: prevStock,
              after: m.stock,
              reason: 'Correction',
              note: `Imported via ${file.name}`,
              byUid: user?.uid || '',
              byName: profile?.name || profile?.email || 'Staff',
              createdAt: now,
            });
          }
        });
        await batch.commit();
      }
      await logAdminActivity(
        profile?.email || 'staff',
        'Imported Inventory CSV',
        `${matches.length} products updated`,
        profile?.name
      );
      await refreshData();
      showToast(`Imported ${matches.length} inventory updates.`, 'success');
    } catch (err) {
      showToast(formatFirestoreError(err, 'import inventory CSV'), 'error');
    } finally {
      setSaving(false);
    }
  };

  // Suppliers & Restock actions
  const handleSaveSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editSupplier || !editSupplier.name.trim()) return;
    setSaving(true);
    try {
      const id = editSupplier.id || `sup-${Date.now()}`;
      await setDoc(doc(db, 'suppliers', id), {
        name: editSupplier.name.trim(),
        location: editSupplier.location.trim(),
        contact: editSupplier.contact.trim(),
        notes: editSupplier.notes.trim(),
        createdAt: editSupplier.createdAt || new Date().toISOString(),
      });
      await logAdminActivity(
        profile?.email || 'staff',
        'Saved Supplier',
        editSupplier.name.trim(),
        profile?.name
      );
      setEditSupplier(null);
      await loadSuppliers();
      showToast('Supplier saved.', 'success');
    } catch (err) {
      showToast(formatFirestoreError(err, 'save supplier'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSupplier = async (sup: Supplier) => {
    const ok = await confirm({
      title: 'Delete Supplier?',
      message: `Remove "${sup.name}" from supplier records?`,
      confirmLabel: 'Delete',
      destructive: true,
    });
    if (!ok) return;
    try {
      await deleteDoc(doc(db, 'suppliers', sup.id));
      await logAdminActivity(profile?.email || 'staff', 'Deleted Supplier', sup.name, profile?.name);
      await loadSuppliers();
      showToast('Supplier removed.', 'success');
    } catch (err) {
      showToast(formatFirestoreError(err, 'delete supplier'), 'error');
    }
  };

  const handleRecordRestock = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = allProducts.find((p) => p.id === restockForm.productId);
    const sup = suppliers.find((s) => s.id === restockForm.supplierId);
    if (!target || restockForm.qty <= 0) {
      showToast('Select a product and enter a positive restock quantity.', 'error');
      return;
    }

    setSaving(true);
    const now = new Date().toISOString();
    const before = target.stock ?? 0;
    const after = before + Number(restockForm.qty);
    const costOverride = restockForm.costPrice !== '' ? Math.max(0, Number(restockForm.costPrice)) : undefined;

    try {
      const batch = writeBatch(db);
      batch.update(
        doc(db, 'products', target.id),
        buildAllowedInventoryPatch({
          stock: after,
          costPrice: costOverride,
          updatedAt: now,
        })
      );
      batch.set(doc(collection(db, 'stockMovements')), {
        productId: target.id,
        productName: target.name,
        variant: 'Supplier Delivery',
        change: Number(restockForm.qty),
        before,
        after,
        reason: 'Restock',
        note: `${sup ? `Supplier: ${sup.name}. ` : ''}${restockForm.note.trim()}`.trim(),
        byUid: user?.uid || '',
        byName: profile?.name || profile?.email || 'Staff',
        createdAt: now,
      });
      await batch.commit();
      await logAdminActivity(
        profile?.email || 'staff',
        'Recorded Supplier Restock',
        `${target.name} (+${restockForm.qty})`,
        profile?.name
      );
      await refreshData();
      setRestockForm({ productId: '', supplierId: '', qty: 10, costPrice: '', note: '' });
      showToast(`Restocked ${target.name} (+${restockForm.qty} units).`, 'success');
    } catch (err) {
      showToast(formatFirestoreError(err, 'record supplier restock'), 'error');
    } finally {
      setSaving(false);
    }
  };

  const filteredMovements = useMemo(() => {
    const q = mvSearch.trim().toLowerCase();
    return movements.filter((m) => {
      if (mvReason !== 'All' && m.reason !== mvReason) return false;
      if (q) {
        return (
          m.productName.toLowerCase().includes(q) ||
          m.byName.toLowerCase().includes(q) ||
          (m.note || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [movements, mvReason, mvSearch]);

  return (
    <div className="space-y-6">
      {/* Sub-navigation */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSubTab('overview')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold cursor-pointer ${
              subTab === 'overview'
                ? 'bg-[#8B0F1F] text-[#FBF4E4]'
                : 'bg-[#F5EBD6] dark:bg-[#33060C] border border-[#D4A437]/40'
            }`}
          >
            <PackageCheck className="w-3.5 h-3.5" /> Stock Overview ({allProducts.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('movements')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold cursor-pointer ${
              subTab === 'movements'
                ? 'bg-[#8B0F1F] text-[#FBF4E4]'
                : 'bg-[#F5EBD6] dark:bg-[#33060C] border border-[#D4A437]/40'
            }`}
          >
            <History className="w-3.5 h-3.5" /> Movement History
          </button>
          <button
            type="button"
            onClick={() => setSubTab('suppliers')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-semibold cursor-pointer ${
              subTab === 'suppliers'
                ? 'bg-[#8B0F1F] text-[#FBF4E4]'
                : 'bg-[#F5EBD6] dark:bg-[#33060C] border border-[#D4A437]/40'
            }`}
          >
            <Truck className="w-3.5 h-3.5" /> Suppliers &amp; Restock
          </button>
        </div>

        {subTab === 'overview' && (
          <div className="flex flex-wrap items-center gap-2">
            {selectedIds.length > 0 && (
              <button
                type="button"
                onClick={() => setBulkModalOpen(true)}
                className="px-3 py-2 rounded-md bg-[#D4A437] text-[#2A070C] text-xs font-bold cursor-pointer"
              >
                Bulk Edit ({selectedIds.length})
              </button>
            )}
            <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#D4A437] text-xs font-semibold cursor-pointer hover:bg-[#8B0F1F]/5">
              <Upload className="w-3.5 h-3.5" /> Import CSV
              <input type="file" accept=".csv,text/csv" onChange={handleImportCsv} className="hidden" />
            </label>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-md border border-[#D4A437] text-xs font-semibold cursor-pointer hover:bg-[#8B0F1F]/5"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          </div>
        )}
      </div>

      {/* 5 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="p-4 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C]">
          <p className="text-[11px] uppercase tracking-wider opacity-75">Total SKUs</p>
          <p className="font-display text-2xl font-bold tabular-nums mt-1">{kpis.totalSkus}</p>
        </div>
        <div className="p-4 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C]">
          <p className="text-[11px] uppercase tracking-wider opacity-75">Total Units in Stock</p>
          <p className="font-display text-2xl font-bold tabular-nums mt-1">
            {kpis.totalUnits.toLocaleString()}
          </p>
        </div>
        <div className="p-4 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C]">
          <p className="text-[11px] uppercase tracking-wider opacity-75">Inventory Value (Cost)</p>
          <p className="font-display text-2xl font-bold tabular-nums text-[#8B0F1F] dark:text-[#F2C96B] mt-1">
            ₱{kpis.totalValue.toLocaleString()}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setSubTab('overview');
            setStatusFilter(statusFilter === 'low' ? 'all' : 'low');
          }}
          className="text-left p-4 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] hover:border-[#D4A437] cursor-pointer"
        >
          <p className="text-[11px] uppercase tracking-wider opacity-75 flex items-center justify-between">
            <span>Low-Stock Items</span>
            <AlertTriangle className="w-3.5 h-3.5 text-[#B45309] dark:text-[#F2C96B]" />
          </p>
          <p className="font-display text-2xl font-bold tabular-nums text-[#B45309] dark:text-[#F2C96B] mt-1">
            {kpis.lowCount}
          </p>
        </button>
        <button
          type="button"
          onClick={() => {
            setSubTab('overview');
            setStatusFilter(statusFilter === 'out' ? 'all' : 'out');
          }}
          className="text-left p-4 rounded-xl border border-[#8B0F1F]/50 bg-[#F5EBD6] dark:bg-[#33060C] hover:border-[#8B0F1F] cursor-pointer"
        >
          <p className="text-[11px] uppercase tracking-wider opacity-75 flex items-center justify-between">
            <span>Out of Stock</span>
            <AlertTriangle className="w-3.5 h-3.5 text-[#8B0F1F] dark:text-[#F2C96B]" />
          </p>
          <p className="font-display text-2xl font-bold tabular-nums text-[#8B0F1F] dark:text-[#F2C96B] mt-1">
            {kpis.outCount}
          </p>
        </button>
      </div>

      {/* TAB 1: STOCK OVERVIEW */}
      {subTab === 'overview' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-64">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-60" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search SKU, product, origin..."
                className="w-full pl-9 pr-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
              />
            </div>

            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
            >
              <option value="All">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
              <option value="N/A">N/A (Needs category)</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
              className="px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
            >
              <option value="all">All Stock Statuses</option>
              <option value="in">Healthy Stock</option>
              <option value="low">Low Stock</option>
              <option value="out">Out of Stock</option>
            </select>

            <span className="ml-auto text-xs opacity-75 tabular-nums">
              {filteredProducts.length} item(s)
            </span>
          </div>

          <div className="rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] overflow-x-auto">
            <table className="w-full text-xs text-left">
              <thead>
                <tr className="border-b border-[#D4A437]/30 opacity-80">
                  <th className="py-3 px-3 w-8">
                    <input
                      type="checkbox"
                      aria-label="Select all on page"
                      checked={
                        pagedProducts.length > 0 &&
                        pagedProducts.every((p) => selectedIds.includes(p.id))
                      }
                      onChange={(e) => {
                        if (e.target.checked) {
                          setSelectedIds((prev) =>
                            Array.from(new Set([...prev, ...pagedProducts.map((p) => p.id)]))
                          );
                        } else {
                          const pageSet = new Set(pagedProducts.map((p) => p.id));
                          setSelectedIds((prev) => prev.filter((id) => !pageSet.has(id)));
                        }
                      }}
                    />
                  </th>
                  <th className="py-3 px-3">
                    <button type="button" onClick={() => toggleSort('sku')} className="font-semibold cursor-pointer">
                      SKU {sortBy === 'sku' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                    </button>
                  </th>
                  <th className="py-3 px-3">
                    <button type="button" onClick={() => toggleSort('name')} className="font-semibold cursor-pointer">
                      Product &amp; Variants {sortBy === 'name' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                    </button>
                  </th>
                  <th className="py-3 px-3">Category</th>
                  <th className="py-3 px-3 text-right">
                    <button type="button" onClick={() => toggleSort('stock')} className="font-semibold cursor-pointer">
                      Stock {sortBy === 'stock' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                    </button>
                  </th>
                  <th className="py-3 px-3 text-right">Thresh / Reorder</th>
                  <th className="py-3 px-3 text-right">
                    <button type="button" onClick={() => toggleSort('value')} className="font-semibold cursor-pointer">
                      Cost Value {sortBy === 'value' ? (sortDir === 'asc' ? '↑' : '↓') : ''}
                    </button>
                  </th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D4A437]/20">
                {pagedProducts.map((p) => {
                  const st = typeof p.stock === 'number' ? p.stock : 0;
                  const threshold = p.lowStockThreshold ?? 5;
                  const reorder = p.reorderLevel ?? 8;
                  const cost = p.costPrice ?? Math.round(p.pricePhp * 0.55);
                  const status = st <= 0 ? 'Out of Stock' : st <= threshold ? 'Low Stock' : 'In Stock';

                  return (
                    <tr key={p.id} className="hover:bg-[#8B0F1F]/5">
                      <td className="py-3 px-3">
                        <input
                          type="checkbox"
                          aria-label={`Select ${p.name}`}
                          checked={selectedIds.includes(p.id)}
                          onChange={(e) =>
                            setSelectedIds((prev) =>
                              e.target.checked ? [...prev, p.id] : prev.filter((id) => id !== p.id)
                            )
                          }
                        />
                      </td>
                      <td className="py-3 px-3 font-mono text-[11px]">{p.sku || '—'}</td>
                      <td className="py-3 px-3">
                        <p className="font-semibold">{p.name}</p>
                        {p.variants?.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-1">
                            {p.variants.map((vg) =>
                              vg.options.map((opt) => {
                                const optQty = vg.stockByOption?.[opt];
                                return (
                                  <span
                                    key={`${vg.label}-${opt}`}
                                    className="px-1.5 py-0.5 rounded bg-white/60 dark:bg-[#1A0306]/60 border border-[#D4A437]/25 text-[10px]"
                                  >
                                    {opt}
                                    {typeof optQty === 'number' ? `: ${optQty}` : ''}
                                  </span>
                                );
                              })
                            )}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-3">
                        {p.needsCategory ? (
                          <span className="px-2 py-0.5 rounded bg-[#8B0F1F] text-[#FBF4E4] text-[10px] font-semibold">
                            Needs category
                          </span>
                        ) : (
                          <span>{p.category}</span>
                        )}
                      </td>
                      <td className="py-3 px-3 text-right font-bold tabular-nums">{st}</td>
                      <td className="py-3 px-3 text-right tabular-nums opacity-80">
                        {threshold} / {reorder}
                      </td>
                      <td className="py-3 px-3 text-right tabular-nums">
                        ₱{(st * cost).toLocaleString()}
                        <p className="text-[10px] opacity-65">₱{cost.toLocaleString()}/unit</p>
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                            st <= 0
                              ? 'bg-[#8B0F1F] text-[#FBF4E4]'
                              : st <= threshold
                              ? 'bg-[#D4A437] text-[#2A070C]'
                              : 'bg-[#1E7F74] text-[#FBF4E4]'
                          }`}
                        >
                          {status}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right whitespace-nowrap space-x-1.5">
                        <button
                          type="button"
                          onClick={() => openAdjustModal(p)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-[#8B0F1F] text-[#FBF4E4] text-[11px] font-semibold cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />/<Minus className="w-3 h-3" /> Stock
                        </button>
                        <button
                          type="button"
                          onClick={() => openMetaModal(p)}
                          title="Edit SKU, Cost & Thresholds"
                          className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#D4A437]/50 text-[11px] cursor-pointer"
                        >
                          <Edit3 className="w-3 h-3" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between text-xs">
              <span className="opacity-75">
                Page {page} of {totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="px-3 py-1 rounded border border-[#D4A437]/45 disabled:opacity-40 cursor-pointer"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-3 py-1 rounded border border-[#D4A437]/45 disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MOVEMENT HISTORY */}
      {subTab === 'movements' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-64">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 opacity-60" />
              <input
                type="search"
                value={mvSearch}
                onChange={(e) => setMvSearch(e.target.value)}
                placeholder="Search product, actor, note..."
                className="w-full pl-9 pr-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
              />
            </div>
            <select
              value={mvReason}
              onChange={(e) => setMvReason(e.target.value)}
              className="px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
            >
              <option value="All">All Reasons</option>
              {[...MANUAL_REASONS, 'Order Confirmed', 'Order Cancelled'].map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() =>
                exportToCsv(
                  'potre-maamor-stock-movements.csv',
                  ['Time', 'Product', 'Variant', 'Change', 'Before', 'After', 'Reason', 'Note', 'By'],
                  filteredMovements.map((m) => [
                    m.createdAt,
                    m.productName,
                    m.variant,
                    m.change,
                    m.before,
                    m.after,
                    m.reason,
                    m.note,
                    m.byName,
                  ])
                )
              }
              className="ml-auto inline-flex items-center gap-1.5 px-3 py-2 rounded border border-[#D4A437] text-xs font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Export Movements CSV
            </button>
          </div>

          <div className="rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] overflow-x-auto">
            {mvLoading && movements.length === 0 ? (
              <div className="p-8 text-center text-xs opacity-75">Loading stock movements...</div>
            ) : filteredMovements.length === 0 ? (
              <div className="p-8 text-center text-xs opacity-75">No stock movements recorded yet.</div>
            ) : (
              <table className="w-full text-xs text-left">
                <thead>
                  <tr className="border-b border-[#D4A437]/30 opacity-75">
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4">Product</th>
                    <th className="py-3 px-4">Reason</th>
                    <th className="py-3 px-4 text-right">Change</th>
                    <th className="py-3 px-4 text-right">Before &rarr; After</th>
                    <th className="py-3 px-4">By &amp; Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D4A437]/20">
                  {filteredMovements.map((m) => (
                    <tr key={m.id}>
                      <td className="py-2.5 px-4 tabular-nums whitespace-nowrap">
                        {new Date(m.createdAt).toLocaleString()}
                      </td>
                      <td className="py-2.5 px-4">
                        <p className="font-semibold">{m.productName}</p>
                        <p className="text-[11px] opacity-70">{m.variant}</p>
                      </td>
                      <td className="py-2.5 px-4">
                        <span className="px-2 py-0.5 rounded bg-[#4A0A12] text-[#F2C96B] text-[10px]">
                          {m.reason}
                        </span>
                      </td>
                      <td
                        className={`py-2.5 px-4 text-right font-bold tabular-nums ${
                          m.change >= 0 ? 'text-[#1E7F74]' : 'text-[#8B0F1F] dark:text-[#F2C96B]'
                        }`}
                      >
                        {m.change >= 0 ? `+${m.change}` : m.change}
                      </td>
                      <td className="py-2.5 px-4 text-right tabular-nums">
                        {m.before} &rarr; <strong>{m.after}</strong>
                      </td>
                      <td className="py-2.5 px-4">
                        <p className="font-medium">{m.byName}</p>
                        {m.note && <p className="text-[11px] opacity-75">{m.note}</p>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {movements.length >= mvLimit && (
            <div className="text-center">
              <button
                type="button"
                onClick={() => setMvLimit((l) => l + 60)}
                className="px-4 py-2 rounded border border-[#D4A437]/50 text-xs font-semibold cursor-pointer"
              >
                Load Older Movements
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: SUPPLIERS & RESTOCK */}
      {subTab === 'suppliers' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Restock Record Form */}
          <form
            onSubmit={handleRecordRestock}
            className="lg:col-span-5 p-5 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] space-y-4 h-fit"
          >
            <div className="flex items-center gap-2 border-b border-[#D4A437]/25 pb-2">
              <PackagePlus className="w-4 h-4 text-[#8B0F1F] dark:text-[#F2C96B]" />
              <h3 className="font-display text-lg text-[#8B0F1F] dark:text-[#F2C96B]">
                Record Restock Delivery
              </h3>
            </div>
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Product</label>
                <select
                  required
                  value={restockForm.productId}
                  onChange={(e) => setRestockForm({ ...restockForm, productId: e.target.value })}
                  className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
                >
                  <option value="">Choose a product...</option>
                  {allProducts.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.sku ? `[${p.sku}] ` : ''}{p.name} (Stock: {p.stock ?? 0})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Artisan Guild / Supplier</label>
                <select
                  value={restockForm.supplierId}
                  onChange={(e) => setRestockForm({ ...restockForm, supplierId: e.target.value })}
                  className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
                >
                  <option value="">Select supplier (optional)</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.location})
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold mb-1">Quantity Received (+)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    value={restockForm.qty}
                    onChange={(e) => setRestockForm({ ...restockForm, qty: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
                  />
                </div>
                <div>
                  <label className="block font-semibold mb-1">New Unit Cost (Optional)</label>
                  <input
                    type="number"
                    min={0}
                    value={restockForm.costPrice}
                    onChange={(e) => setRestockForm({ ...restockForm, costPrice: e.target.value })}
                    placeholder="Keep current"
                    className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
                  />
                </div>
              </div>
              <div>
                <label className="block font-semibold mb-1">Delivery Note / Batch Ref</label>
                <input
                  value={restockForm.note}
                  onChange={(e) => setRestockForm({ ...restockForm, note: e.target.value })}
                  placeholder="Batch #2026-11, Lanao cargo"
                  className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 rounded-md bg-[#8B0F1F] text-[#FBF4E4] text-xs font-semibold border border-[#D4A437] cursor-pointer"
            >
              {saving ? 'Recording...' : 'Record Restock & Add Stock'}
            </button>
          </form>

          {/* Suppliers Directory */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg text-[#8B0F1F] dark:text-[#F2C96B]">
                Artisan Suppliers ({suppliers.length})
              </h3>
              <button
                type="button"
                onClick={() =>
                  setEditSupplier({
                    id: '',
                    name: '',
                    location: 'Lanao del Sur',
                    contact: '',
                    notes: '',
                    createdAt: '',
                  })
                }
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#8B0F1F] text-[#FBF4E4] text-xs font-semibold border border-[#D4A437] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 text-[#F2C96B]" /> Add Supplier
              </button>
            </div>

            {editSupplier && (
              <form
                onSubmit={handleSaveSupplier}
                className="p-4 rounded-xl border border-[#D4A437] bg-[#F5EBD6] dark:bg-[#33060C] space-y-3 text-xs"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    required
                    value={editSupplier.name}
                    onChange={(e) => setEditSupplier({ ...editSupplier, name: e.target.value })}
                    placeholder="Supplier / Guild Name"
                    className="px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
                  />
                  <input
                    value={editSupplier.location}
                    onChange={(e) => setEditSupplier({ ...editSupplier, location: e.target.value })}
                    placeholder="Town / Municipality"
                    className="px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
                  />
                  <input
                    value={editSupplier.contact}
                    onChange={(e) => setEditSupplier({ ...editSupplier, contact: e.target.value })}
                    placeholder="Phone or Email"
                    className="px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
                  />
                  <input
                    value={editSupplier.notes}
                    onChange={(e) => setEditSupplier({ ...editSupplier, notes: e.target.value })}
                    placeholder="Crafts supplied / notes"
                    className="px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setEditSupplier(null)}
                    className="px-3 py-1.5 rounded border border-[#D4A437]/45 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-4 py-1.5 rounded bg-[#8B0F1F] text-[#FBF4E4] font-semibold cursor-pointer"
                  >
                    Save Supplier
                  </button>
                </div>
              </form>
            )}

            {supLoading && suppliers.length === 0 ? (
              <div className="p-6 text-xs opacity-75">Loading suppliers...</div>
            ) : suppliers.length === 0 ? (
              <div className="p-6 rounded-xl border border-[#D4A437]/35 text-xs opacity-75">
                No suppliers added yet.
              </div>
            ) : (
              <div className="space-y-3">
                {suppliers.map((s) => (
                  <div
                    key={s.id}
                    className="p-4 rounded-xl border border-[#D4A437]/35 bg-[#F5EBD6] dark:bg-[#33060C] flex items-start justify-between gap-3 text-xs"
                  >
                    <div>
                      <p className="font-display text-base text-[#8B0F1F] dark:text-[#F2C96B]">
                        {s.name}
                      </p>
                      <p className="opacity-80">
                        {s.location} {s.contact ? `· ${s.contact}` : ''}
                      </p>
                      {s.notes && <p className="mt-1 opacity-75">{s.notes}</p>}
                    </div>
                    <div className="flex gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setEditSupplier(s)}
                        className="p-1.5 rounded border border-[#D4A437]/40 cursor-pointer"
                        aria-label={`Edit ${s.name}`}
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSupplier(s)}
                        className="p-1.5 rounded border border-[#8B0F1F]/40 text-[#8B0F1F] cursor-pointer"
                        aria-label={`Delete ${s.name}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Quick Adjust Modal */}
      {adjustTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Adjust product stock"
        >
          <form
            onSubmit={handleApplyAdjustment}
            className="max-w-md w-full rounded-xl bg-[#FBF4E4] dark:bg-[#2A070C] border border-[#D4A437]/50 p-6 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#D4A437]/25 pb-2">
              <div>
                <h3 className="font-display text-lg text-[#8B0F1F] dark:text-[#F2C96B]">
                  Adjust Stock
                </h3>
                <p className="opacity-75">{adjustTarget.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setAdjustTarget(null)}
                className="p-1 rounded hover:bg-[#8B0F1F]/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-lg bg-[#F5EBD6] dark:bg-[#33060C] flex justify-between items-center">
              <span>Current Stock: <strong>{adjustTarget.stock ?? 0}</strong></span>
              <span>
                New Stock:{' '}
                <strong className="text-[#8B0F1F] dark:text-[#F2C96B]">
                  {Math.max(0, (adjustTarget.stock ?? 0) + adjustDelta)}
                </strong>
              </span>
            </div>

            {adjustTarget.variants.length > 0 && (
              <div>
                <label className="block font-semibold mb-1">Variant (Optional)</label>
                <select
                  value={adjustVariant}
                  onChange={(e) => setAdjustVariant(e.target.value)}
                  className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
                >
                  <option value="Overall">Overall Product Stock</option>
                  {adjustTarget.variants.flatMap((vg) =>
                    vg.options.map((opt) => (
                      <option key={`${vg.label}::${opt}`} value={`${vg.label}::${opt}`}>
                        {vg.label}: {opt} (
                        {vg.stockByOption?.[opt] !== undefined ? `${vg.stockByOption[opt]} tracked` : 'untracked'})
                      </option>
                    ))
                  )}
                </select>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">Adjustment (+/-)</label>
                <input
                  type="number"
                  required
                  value={adjustDelta}
                  onChange={(e) => setAdjustDelta(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Reason (Required)</label>
                <select
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value as StockMovementReason)}
                  className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
                >
                  {MANUAL_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block font-semibold mb-1">Note</label>
              <input
                value={adjustNote}
                onChange={(e) => setAdjustNote(e.target.value)}
                placeholder="Reason details or count reference..."
                className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAdjustTarget(null)}
                className="px-4 py-2 rounded border border-[#D4A437]/45 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving || adjustDelta === 0}
                className="px-4 py-2 rounded bg-[#8B0F1F] text-[#FBF4E4] font-semibold border border-[#D4A437] cursor-pointer"
              >
                {saving ? 'Updating...' : 'Apply Adjustment'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Edit SKU / Cost / Threshold / Variant Stock Modal */}
      {metaTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-label="Edit inventory thresholds and SKU"
        >
          <form
            onSubmit={handleSaveMeta}
            className="max-w-lg w-full rounded-xl bg-[#FBF4E4] dark:bg-[#2A070C] border border-[#D4A437]/50 p-6 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#D4A437]/25 pb-2">
              <h3 className="font-display text-lg text-[#8B0F1F] dark:text-[#F2C96B]">
                {metaTarget.name}
              </h3>
              <button
                type="button"
                onClick={() => setMetaTarget(null)}
                className="p-1 rounded hover:bg-[#8B0F1F]/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold mb-1">SKU</label>
                <input
                  value={metaForm.sku}
                  onChange={(e) => setMetaForm({ ...metaForm, sku: e.target.value })}
                  className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Unit Cost Price (PHP)</label>
                <input
                  type="number"
                  min={0}
                  value={metaForm.costPrice}
                  onChange={(e) => setMetaForm({ ...metaForm, costPrice: Number(e.target.value) })}
                  className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Low-Stock Threshold</label>
                <input
                  type="number"
                  min={0}
                  value={metaForm.lowStockThreshold}
                  onChange={(e) =>
                    setMetaForm({ ...metaForm, lowStockThreshold: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
                />
              </div>
              <div>
                <label className="block font-semibold mb-1">Reorder Level</label>
                <input
                  type="number"
                  min={0}
                  value={metaForm.reorderLevel}
                  onChange={(e) =>
                    setMetaForm({ ...metaForm, reorderLevel: Number(e.target.value) })
                  }
                  className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
                />
              </div>
            </div>

            {metaForm.variants.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-[#D4A437]/25">
                <p className="font-semibold">Per-Variant Stock Breakdown</p>
                {metaForm.variants.map((vg, vgIdx) => (
                  <div key={vg.label} className="space-y-1.5">
                    <p className="text-[11px] opacity-75">{vg.label}</p>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {vg.options.map((opt) => (
                        <label key={opt} className="flex items-center justify-between gap-2 p-2 rounded border border-[#D4A437]/30 bg-white/70 dark:bg-[#1A0306]/70">
                          <span className="truncate">{opt}</span>
                          <input
                            type="number"
                            min={0}
                            value={vg.stockByOption?.[opt] ?? ''}
                            placeholder="—"
                            onChange={(e) => {
                              const next = [...metaForm.variants];
                              const map = { ...(next[vgIdx].stockByOption || {}) };
                              if (e.target.value === '') {
                                delete map[opt];
                              } else {
                                map[opt] = Math.max(0, Number(e.target.value));
                              }
                              next[vgIdx] = { ...next[vgIdx], stockByOption: map };
                              setMetaForm({ ...metaForm, variants: next });
                            }}
                            className="w-16 px-2 py-1 rounded border border-[#D4A437]/40 bg-white dark:bg-[#1A0306] text-right"
                          />
                        </label>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setMetaTarget(null)}
                className="px-4 py-2 rounded border border-[#D4A437]/45 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded bg-[#8B0F1F] text-[#FBF4E4] font-semibold border border-[#D4A437] cursor-pointer"
              >
                {saving ? 'Saving...' : 'Save Inventory Fields'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Bulk Edit Modal */}
      {bulkModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Bulk inventory edit"
        >
          <form
            onSubmit={handleBulkApply}
            className="max-w-md w-full rounded-xl bg-[#FBF4E4] dark:bg-[#2A070C] border border-[#D4A437]/50 p-6 space-y-4 text-xs"
          >
            <div className="flex items-center justify-between border-b border-[#D4A437]/25 pb-2">
              <h3 className="font-display text-lg text-[#8B0F1F] dark:text-[#F2C96B]">
                Bulk Edit ({selectedIds.length} Selected)
              </h3>
              <button
                type="button"
                onClick={() => setBulkModalOpen(false)}
                className="p-1 rounded hover:bg-[#8B0F1F]/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setBulkMode('threshold')}
                className={`flex-1 py-2 rounded font-semibold cursor-pointer ${
                  bulkMode === 'threshold' ? 'bg-[#8B0F1F] text-[#FBF4E4]' : 'border border-[#D4A437]/45'
                }`}
              >
                Set Threshold
              </button>
              <button
                type="button"
                onClick={() => setBulkMode('adjust')}
                className={`flex-1 py-2 rounded font-semibold cursor-pointer ${
                  bulkMode === 'adjust' ? 'bg-[#8B0F1F] text-[#FBF4E4]' : 'border border-[#D4A437]/45'
                }`}
              >
                Adjust Stock (+/-)
              </button>
            </div>

            {bulkMode === 'threshold' ? (
              <div>
                <label className="block font-semibold mb-1">Low-Stock Threshold</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={bulkThreshold}
                  onChange={(e) => setBulkThreshold(Number(e.target.value))}
                  className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
                />
              </div>
            ) : (
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1">Delta (+/-)</label>
                    <input
                      type="number"
                      required
                      value={bulkDelta}
                      onChange={(e) => setBulkDelta(Number(e.target.value))}
                      className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
                    />
                  </div>
                  <div>
                    <label className="block font-semibold mb-1">Reason</label>
                    <select
                      value={bulkReason}
                      onChange={(e) => setBulkReason(e.target.value as StockMovementReason)}
                      className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
                    >
                      {MANUAL_REASONS.map((r) => (
                        <option key={r} value={r}>
                          {r}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
                <input
                  value={bulkNote}
                  onChange={(e) => setBulkNote(e.target.value)}
                  placeholder="Optional note..."
                  className="w-full px-3 py-2 rounded border border-[#D4A437]/45 bg-white dark:bg-[#1A0306]"
                />
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setBulkModalOpen(false)}
                className="px-4 py-2 rounded border border-[#D4A437]/45 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-2 rounded bg-[#8B0F1F] text-[#FBF4E4] font-semibold cursor-pointer"
              >
                {saving ? 'Applying...' : 'Apply to Selected'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
