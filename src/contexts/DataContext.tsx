import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { collection, doc, getDoc, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { CULTURE_ARTICLES } from '../data/articles';
import { GLOSSARY_TERMS } from '../data/glossary';
import { PRODUCTS } from '../data/products';
import { GALLERY_ITEMS, VOICES_OF_LANAO } from '../data/quizAndGallery';
import {
  CultureArticle,
  DocumentarySlot,
  GalleryItem,
  GlossaryTerm,
  Product,
  SiteSettings,
  VoiceStory,
} from '../types/heritage';

export const DEFAULT_DOCUMENTARIES: DocumentarySlot[] = [
  {
    id: 'doc-1',
    title: 'The Looms of Lumbayanague',
    duration: '14 min documentary reel',
    topic: 'Backstrap langkit weaving and women’s household cooperatives.',
    slug: 'traditional-clothing',
    embedUrl: '',
    order: 1,
  },
  {
    id: 'doc-2',
    title: 'Molten Brass Along Lake Lanao',
    duration: '18 min craft portrait',
    topic: 'Inside Tugaya’s lost-wax foundries forging kendi and kulintang.',
    slug: 'okir-arts',
    embedUrl: '',
    order: 2,
  },
  {
    id: 'doc-3',
    title: 'Songs of Bembaran Under Canvas',
    duration: '22 min oral archive',
    topic: 'Elders and youth keepers chanting Darangen verses in rebuilt Marawi.',
    slug: 'literature-darangen',
    embedUrl: '',
    order: 3,
  },
];

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  announcementText:
    'Free Philippine shipping on heritage orders over ₱3,500 · Free Maranao Culture Guide available below',
  freeShippingThreshold: 3500,
  shippingFee: 180,
  heroHeadline: 'Discover the Maranao: People of the Lake',
  heroSubtext:
    'Wear the Heritage. Know the Story. Enter a living tradition of Lake Lanao royalty, Islamic honor, handwoven landap, and carved okir artistry.',
  heroImageUrl: '/src/assets/images/hero_royal_regalia_1795964812799.jpg',
  aboutStoryTitle: 'Why Education Leads and Commerce Follows',
  aboutStoryBody:
    'Potre Maamor was founded by Maranao heritage storytellers and design stewards who noticed a painful gap: while Maranao fabrics, brassware, and motifs were admired from afar, the deeper meanings of maratabat, Islamic modesty, the Pat a Pangampong, and the Darangen were rarely taught alongside them.',
  contactEmail: 'salaam@potremaamor.ph',
  contactPhone: '+63 917 555 0148',
  whatsappUrl: 'https://wa.me/639175550148',
  messengerUrl: 'https://m.me/potremaamor',
  instagramUrl: 'https://instagram.com/potremaamor',
  facebookUrl: 'https://facebook.com/potremaamor',
  gcashInstructions: 'Send payment to GCash 0917-555-0148 (Potre Maamor Heritage Atelier) and keep your reference number.',
  bankInstructions: 'BPI Account # 0045-8921-12 · Account Name: Potre Maamor Heritage Atelier.',
  returnPolicyText:
    'Unused, unworn textiles and home pieces in original condition may be exchanged or returned within 14 days of delivery. Opened alcohol-free attars and unwrapped botanical soaps cannot be returned unless damaged in transit.',
  maintenanceMode: false,
};

interface DataContextValue {
  loading: boolean;
  chapters: CultureArticle[];
  allChapters: CultureArticle[];
  products: Product[];
  allProducts: Product[];
  gallery: GalleryItem[];
  voices: VoiceStory[];
  documentaries: DocumentarySlot[];
  glossary: GlossaryTerm[];
  settings: SiteSettings;
  isSeeded: boolean;
  refreshData: () => Promise<void>;
}

const DataContext = createContext<DataContextValue | null>(null);

export const DataProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [allChapters, setAllChapters] = useState<CultureArticle[]>(
    CULTURE_ARTICLES.map((c, idx) => ({ ...c, order: idx + 1, published: true }))
  );
  const [allProducts, setAllProducts] = useState<Product[]>(
    PRODUCTS.map((p, idx) => ({
      ...p,
      stock: p.inStock ? 14 : 0,
      featured: idx < 4,
      published: true,
    }))
  );
  const [gallery, setGallery] = useState<GalleryItem[]>(
    GALLERY_ITEMS.map((g, idx) => ({ ...g, featured: idx < 3, order: idx + 1 }))
  );
  const [voices, setVoices] = useState<VoiceStory[]>(
    VOICES_OF_LANAO.map((v, idx) => ({ ...v, order: idx + 1 }))
  );
  const [documentaries, setDocumentaries] = useState<DocumentarySlot[]>(DEFAULT_DOCUMENTARIES);
  const [glossary, setGlossary] = useState<GlossaryTerm[]>(GLOSSARY_TERMS);
  const [settings, setSettings] = useState<SiteSettings>(DEFAULT_SITE_SETTINGS);
  const [isSeeded, setIsSeeded] = useState(false);

  const refreshData = useCallback(async () => {
    setLoading(true);
    try {
      const [chapSnap, prodSnap, galSnap, voiceSnap, docSnap, glossSnap, setSnap] =
        await Promise.all([
          getDocs(collection(db, 'chapters')),
          getDocs(collection(db, 'products')),
          getDocs(collection(db, 'gallery')),
          getDocs(collection(db, 'voices')),
          getDocs(collection(db, 'documentaries')),
          getDocs(collection(db, 'glossary')),
          getDoc(doc(db, 'settings', 'site')),
        ]);

      let seededFlag = false;

      if (!chapSnap.empty) {
        seededFlag = true;
        const rows = chapSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<CultureArticle, 'id'>) }));
        rows.sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
        setAllChapters(rows);
      }

      if (!prodSnap.empty) {
        seededFlag = true;
        const rows = prodSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) }));
        setAllProducts(rows);
      }

      if (!galSnap.empty) {
        seededFlag = true;
        const rows = galSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GalleryItem, 'id'>) }));
        rows.sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
        setGallery(rows);
      }

      if (!voiceSnap.empty) {
        const rows = voiceSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<VoiceStory, 'id'>) }));
        rows.sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
        setVoices(rows);
      }

      if (!docSnap.empty) {
        const rows = docSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<DocumentarySlot, 'id'>) }));
        rows.sort((a, b) => (a.order ?? 99) - (b.order ?? 99));
        setDocumentaries(rows);
      }

      if (!glossSnap.empty) {
        seededFlag = true;
        const rows = glossSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<GlossaryTerm, 'id'>) }));
        rows.sort((a, b) => a.term.localeCompare(b.term));
        setGlossary(rows);
      }

      if (setSnap.exists()) {
        setSettings({ ...DEFAULT_SITE_SETTINGS, ...(setSnap.data() as Partial<SiteSettings>) });
      }

      setIsSeeded(seededFlag);
    } catch {
      // Fallback gracefully to bundled cultural seed content so unauthenticated / unseeded renders stay intact
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const chapters = allChapters.filter((c) => c.published !== false);
  const products = allProducts.filter((p) => p.published !== false);

  return (
    <DataContext.Provider
      value={{
        loading,
        chapters,
        allChapters,
        products,
        allProducts,
        gallery,
        voices,
        documentaries,
        glossary,
        settings,
        isSeeded,
        refreshData,
      }}
    >
      {children}
    </DataContext.Provider>
  );
};

export function useData() {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData must be used within DataProvider');
  return ctx;
}
