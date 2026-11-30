import { addDoc, collection, doc, writeBatch } from 'firebase/firestore';
import { db } from '../firebase';
import { CULTURE_ARTICLES } from '../data/articles';
import { GLOSSARY_TERMS } from '../data/glossary';
import { PRODUCTS } from '../data/products';
import { GALLERY_ITEMS, VOICES_OF_LANAO } from '../data/quizAndGallery';
import { DEFAULT_DOCUMENTARIES, DEFAULT_SITE_SETTINGS } from '../contexts/DataContext';

export async function logAdminActivity(actorEmail: string, action: string, target: string) {
  try {
    await addDoc(collection(db, 'activity'), {
      actorEmail,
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

  CULTURE_ARTICLES.forEach((chapter, idx) => {
    batch.set(doc(db, 'chapters', chapter.id), {
      ...chapter,
      order: idx + 1,
      heroCaption: chapter.heroAlt,
      published: true,
    });
  });

  PRODUCTS.forEach((product, idx) => {
    batch.set(doc(db, 'products', product.id), {
      ...product,
      images: [product.image],
      stock: product.inStock ? 14 : 0,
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

  // Sample active coupon
  batch.set(doc(db, 'coupons', 'RANAO10'), {
    code: 'RANAO10',
    type: 'percent',
    value: 10,
    expiry: '2027-12-31',
    active: true,
  });

  await batch.commit();
  await logAdminActivity(actorEmail, 'Seeded Initial Site Content', 'chapters, products, gallery, glossary, settings');
}
