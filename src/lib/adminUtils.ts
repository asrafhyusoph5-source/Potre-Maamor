import { addDoc, collection, doc, writeBatch } from 'firebase/firestore';
import { db } from '../firebase';
import { CULTURE_ARTICLES } from '../data/articles';
import { GLOSSARY_TERMS } from '../data/glossary';
import { PRODUCTS } from '../data/products';
import { GALLERY_ITEMS, VOICES_OF_LANAO } from '../data/quizAndGallery';
import { DEFAULT_CATEGORIES, DEFAULT_DOCUMENTARIES, DEFAULT_SITE_SETTINGS } from '../contexts/DataContext';
import { StaffPermissionKey, StaffPermissions } from '../types/heritage';

export const ALL_PERMISSION_KEYS: Array<{ key: StaffPermissionKey; label: string }> = [
  { key: 'dashboard', label: 'Dashboard' },
  { key: 'culture', label: 'Culture' },
  { key: 'gallery', label: 'Gallery' },
  { key: 'shop', label: 'Shop & Categories' },
  { key: 'inventory', label: 'Inventory' },
  { key: 'orders', label: 'Orders' },
  { key: 'customers', label: 'Customers' },
  { key: 'messages', label: 'Messages' },
  { key: 'sales', label: 'Sales' },
  { key: 'reports', label: 'Reports' },
];

export const PERMISSION_PRESETS: Array<{ label: string; keys: StaffPermissionKey[] }> = [
  { label: 'Message Agent', keys: ['messages'] },
  { label: 'Inventory Clerk', keys: ['inventory'] },
  { label: 'Content Editor', keys: ['culture', 'gallery'] },
  { label: 'Order Fulfillment', keys: ['orders', 'customers'] },
  { label: 'Shop Manager', keys: ['shop', 'inventory', 'orders', 'messages'] },
];

export function buildPermissionsObject(keys: StaffPermissionKey[]): StaffPermissions {
  const perms: StaffPermissions = {};
  ALL_PERMISSION_KEYS.forEach(({ key }) => {
    perms[key] = keys.includes(key);
  });
  return perms;
}

export function formatFirestoreError(err: unknown, actionDescription: string): string {
  const code = (err as { code?: string })?.code || '';
  const msg = err instanceof Error ? err.message : '';
  if (
    code === 'permission-denied' ||
    msg.toLowerCase().includes('missing or insufficient permissions') ||
    msg.toLowerCase().includes('permission_denied')
  ) {
    return `Permission denied while trying to ${actionDescription}. Check your account role permissions or Firestore security rules.`;
  }
  return msg || `Failed to ${actionDescription}.`;
}

export async function logAdminActivity(
  actorEmail: string,
  action: string,
  target: string,
  actorName?: string
) {
  try {
    await addDoc(collection(db, 'activity'), {
      actorEmail,
      actorName: actorName || actorEmail,
      action,
      target,
      createdAt: new Date().toISOString(),
    });
  } catch {
    // Non-blocking audit log
  }
}

export function exportToCsv(filename: string, headers: string[], rows: Array<Array<string | number>>) {
  const escapeCell = (val: string | number) => {
    const str = String(val ?? '');
    if (/[",\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escapeCell).join(','), ...rows.map((r) => r.map(escapeCell).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export async function seedInitialContentToFirestore(actorEmail: string) {
  const batch = writeBatch(db);
  const now = new Date().toISOString();

  DEFAULT_CATEGORIES.forEach((cat) => {
    batch.set(doc(db, 'categories', cat.id), cat);
  });

  const catLookup = new Map(DEFAULT_CATEGORIES.map((c) => [c.name, c.id]));

  CULTURE_ARTICLES.forEach((chapter, idx) => {
    batch.set(doc(db, 'chapters', chapter.id), {
      ...chapter,
      order: idx + 1,
      heroCaption: chapter.heroAlt,
      published: true,
    });
  });

  PRODUCTS.forEach((product, idx) => {
    const categoryId = catLookup.get(product.category) || 'cat-clothing';
    const baseStock = product.inStock ? 14 : 0;
    batch.set(doc(db, 'products', product.id), {
      ...product,
      categoryId,
      needsCategory: false,
      images: [product.image],
      stock: baseStock,
      sku: `PM-${String(idx + 1).padStart(3, '0')}`,
      costPrice: Math.round(product.pricePhp * 0.55),
      lowStockThreshold: 5,
      reorderLevel: 8,
      updatedAt: now,
      featured: idx < 4,
      published: true,
      isBundle: product.category === 'Gifts & Bundles',
    });
  });

  GALLERY_ITEMS.forEach((item, idx) => {
    batch.set(doc(db, 'gallery', item.id), {
      ...item,
      featured: idx < 3,
      order: idx + 1,
    });
  });

  VOICES_OF_LANAO.forEach((voice, idx) => {
    batch.set(doc(db, 'voices', voice.id), {
      ...voice,
      order: idx + 1,
    });
  });

  DEFAULT_DOCUMENTARIES.forEach((d, idx) => {
    batch.set(doc(db, 'documentaries', d.id), {
      ...d,
      order: idx + 1,
    });
  });

  GLOSSARY_TERMS.forEach((term) => {
    batch.set(doc(db, 'glossary', term.id), term);
  });

  batch.set(doc(db, 'settings', 'site'), DEFAULT_SITE_SETTINGS);

  batch.set(doc(db, 'coupons', 'RANAO10'), {
    code: 'RANAO10',
    type: 'percent',
    value: 10,
    expiry: '2027-12-31',
    active: true,
  });

  batch.set(doc(db, 'suppliers', 'sup-lumbayanague'), {
    name: 'Lumbayanague Women Weavers Guild',
    location: 'Lumbayanague, Lanao del Sur',
    contact: '+63 917 555 0101',
    notes: 'Primary cooperative for handwoven langkit and malong a landap.',
    createdAt: now,
  });

  batch.set(doc(db, 'suppliers', 'sup-tugaya'), {
    name: 'Tugaya Brass & Woodcraft Foundry',
    location: 'Tugaya, Lanao del Sur',
    contact: '+63 917 555 0102',
    notes: 'Lost-wax bronze casting, kendi vessels, and carved okir plaques.',
    createdAt: now,
  });

  batch.set(doc(db, 'cannedReplies', 'canned-greeting'), {
    title: 'Warm Maranao Greeting',
    category: 'General',
    text: 'Assalamu Alaikum! Thank you for reaching out to Potre Maamor. How may we help you today?',
    createdAt: now,
  });

  batch.set(doc(db, 'cannedReplies', 'canned-shipping'), {
    title: 'Shipping & Dispatch Lead Time',
    category: 'Orders',
    text: 'In-stock pieces dispatch within 2–4 business days. Complimentary Philippine shipping applies on orders ₱3,500 and above.',
    createdAt: now,
  });

  await batch.commit();
  await logAdminActivity(
    actorEmail,
    'Seeded Initial Site Content',
    'categories, chapters, products, gallery, glossary, suppliers, cannedReplies, settings'
  );
}
