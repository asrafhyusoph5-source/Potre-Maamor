/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import { CULTURE_ARTICLES } from './data/articles';
import { trackEvent, updateSeoMeta } from './lib/analytics';
import { CartItem, LanguageCode, PageRoute, Product } from './types/heritage';
import { LayoutShell } from './components/LayoutShell';
import { CartDrawer } from './components/CartDrawer';
import { ProductDetailModal } from './components/ProductDetailModal';
import { HomePage } from './pages/HomePage';
import { CultureHubPage } from './pages/CultureHubPage';
import { LearnPage } from './pages/LearnPage';
import { GalleryPage } from './pages/GalleryPage';
import { ShopPage } from './pages/ShopPage';
import { AboutPage, ContactPage, LegalPage } from './pages/SecondaryPages';

export default function App() {
  const [currentPage, setCurrentPage] = useState<PageRoute>('home');
  const [cultureSlug, setCultureSlug] = useState<string>(CULTURE_ARTICLES[0].slug);
  const [language, setLanguage] = useState<LanguageCode>('en');
  const [isDark, setIsDark] = useState<boolean>(false);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('potre_maamor_cart');
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });
  const [wishlist, setWishlist] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('potre_maamor_wishlist');
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  const [cartOpen, setCartOpen] = useState(false);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);

  // Sync dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  // Persist cart & wishlist
  useEffect(() => {
    try {
      localStorage.setItem('potre_maamor_cart', JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem('potre_maamor_wishlist', JSON.stringify(wishlist));
    } catch {
      // Ignore storage quota errors
    }
  }, [wishlist]);

  // Update page SEO & JSON-LD structured data on route change
  useEffect(() => {
    if (currentPage === 'home') {
      updateSeoMeta({
        title: 'Potre Maamor — Discover Maranao Culture & Artisan Heritage',
        description:
          'Wear the Heritage. Know the Story. Explore Lake Lanao history, okir artistry, malong weaving, torogan architecture, and Maranao artisan creations.',
      });
    } else if (currentPage === 'culture') {
      const article = CULTURE_ARTICLES.find((a) => a.slug === cultureSlug) || CULTURE_ARTICLES[0];
      updateSeoMeta({
        title: `${article.title} — Potre Maamor Culture Hub`,
        description: article.summary,
        schema: {
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: article.title,
          description: article.summary,
          author: { '@type': 'Organization', name: 'Potre Maamor' },
        },
      });
    } else if (currentPage === 'learn') {
      updateSeoMeta({
        title: 'Learn Maranao Glossary, Quiz & Educator Guides — Potre Maamor',
        description:
          'Search 24 Maranao glossary terms with pronunciation guides, take our Maranao heritage quiz, and download classroom lesson plans.',
        schema: {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          name: 'Maranao Heritage Glossary & Quiz',
        },
      });
    } else if (currentPage === 'shop') {
      updateSeoMeta({
        title: 'The Heritage Shop — Buy Authentic Maranao Malong, Okir & Halal Attar',
        description:
          'Shop handwoven malong a landap, Tugaya brassware, okir wood carvings, and halal alcohol-free attars—every piece tied to its cultural story.',
      });
    } else if (currentPage === 'gallery') {
      updateSeoMeta({
        title: 'Gallery & Voices of Lanao — Potre Maamor',
        description:
          'Explore curated photography, okir motif studies, and interviews with Maranao weavers, carvers, and elders.',
      });
    } else if (currentPage === 'about') {
      updateSeoMeta({
        title: 'About Potre Maamor — Maranao Cultural Stewardship',
        description:
          'Learn how Potre Maamor partners with Maranao weavers, brass casters, and cultural bearers across Lanao del Sur.',
      });
    } else if (currentPage === 'contact') {
      updateSeoMeta({
        title: 'Contact & School Visits — Potre Maamor',
        description:
          'Connect with Potre Maamor for cultural advisory notes, school workshops, and artisan inquiries.',
      });
    } else {
      updateSeoMeta({
        title: 'Legal & Cultural-Use Policy — Potre Maamor',
        description:
          'Read our Cultural-Use & Respect Policy, shipping guidelines, returns, privacy, and terms.',
      });
    }
  }, [currentPage, cultureSlug]);

  const handleNavigate = (page: PageRoute, slug?: string) => {
    setCurrentPage(page);
    if (page === 'culture' && slug) {
      setCultureSlug(slug);
    }
    if (page === 'shop') {
      trackEvent('shop_click', { from: currentPage });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddToCart = (product: Product, selectedVariants?: Record<string, string>) => {
    const defaults: Record<string, string> = {};
    product.variants.forEach((v) => {
      defaults[v.label] = selectedVariants?.[v.label] || v.options[0];
    });

    trackEvent('add_to_cart', {
      productId: product.id,
      name: product.name,
      pricePhp: product.pricePhp,
    });

    setCart((prev) => {
      const matchIdx = prev.findIndex(
        (item) =>
          item.product.id === product.id &&
          JSON.stringify(item.selectedVariants) === JSON.stringify(defaults)
      );
      if (matchIdx > -1) {
        const next = [...prev];
        next[matchIdx] = { ...next[matchIdx], quantity: next[matchIdx].quantity + 1 };
        return next;
      }
      return [...prev, { product, selectedVariants: defaults, quantity: 1 }];
    });
    setCartOpen(true);
  };

  const handleUpdateQty = (index: number, delta: number) => {
    setCart((prev) =>
      prev
        .map((item, idx) => (idx === index ? { ...item, quantity: item.quantity + delta } : item))
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveItem = (index: number) => {
    setCart((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleToggleWishlist = (id: string) => {
    setWishlist((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <LayoutShell
      currentPage={currentPage}
      onNavigate={handleNavigate}
      language={language}
      onChangeLanguage={setLanguage}
      isDark={isDark}
      onToggleTheme={() => setIsDark((d) => !d)}
      cartCount={totalItems}
      onOpenCart={() => setCartOpen(true)}
    >
      {currentPage === 'home' && (
        <HomePage
          language={language}
          onNavigate={handleNavigate}
          onOpenProduct={setActiveProduct}
          onQuickAdd={(p) => handleAddToCart(p)}
        />
      )}
      {currentPage === 'culture' && (
        <CultureHubPage
          selectedSlug={cultureSlug}
          onSelectSlug={setCultureSlug}
          onNavigate={handleNavigate}
          onOpenProduct={setActiveProduct}
        />
      )}
      {currentPage === 'learn' && <LearnPage onNavigate={handleNavigate} />}
      {currentPage === 'gallery' && <GalleryPage onNavigate={handleNavigate} />}
      {currentPage === 'shop' && (
        <ShopPage
          onOpenProduct={setActiveProduct}
          onQuickAdd={(p) => handleAddToCart(p)}
          wishlist={wishlist}
          onToggleWishlist={handleToggleWishlist}
          onNavigate={handleNavigate}
        />
      )}
      {currentPage === 'about' && <AboutPage onNavigate={handleNavigate} />}
      {currentPage === 'contact' && <ContactPage />}
      {currentPage === 'legal' && <LegalPage />}

      <ProductDetailModal
        product={activeProduct}
        onClose={() => setActiveProduct(null)}
        onAddToCart={handleAddToCart}
        isWishlisted={activeProduct ? wishlist.includes(activeProduct.id) : false}
        onToggleWishlist={handleToggleWishlist}
        onNavigate={handleNavigate}
      />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveItem}
        onClearCart={() => setCart([])}
        onNavigate={handleNavigate}
      />
    </LayoutShell>
  );
}
