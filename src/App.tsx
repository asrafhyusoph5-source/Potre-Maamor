/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useState } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { DataProvider, useData } from './contexts/DataContext';
import { ToastProvider } from './contexts/ToastContext';
import { trackEvent, updateSeoMeta } from './lib/analytics';
import { CartItem, LanguageCode, PageRoute, Product } from './types/heritage';
import { LayoutShell } from './components/LayoutShell';
import { CartDrawer } from './components/CartDrawer';
import { ProductDetailModal } from './components/ProductDetailModal';
import { AuthModal } from './components/auth/AuthModal';
import { ProtectedAdminRoute, ProtectedCustomerRoute } from './components/auth/ProtectedRoute';
import { CustomerChatWidget } from './components/CustomerChatWidget';
import { HomePage } from './pages/HomePage';
import { CultureHubPage } from './pages/CultureHubPage';
import { LearnPage } from './pages/LearnPage';
import { GalleryPage } from './pages/GalleryPage';
import { ShopPage } from './pages/ShopPage';
import { AboutPage, ContactPage, LegalPage } from './pages/SecondaryPages';
import { MyAccountPage, MyOrdersPage, WishlistPage } from './pages/AccountPage';
import { OrderConfirmationPage } from './pages/OrderConfirmationPage';
import { CheckoutPage } from './pages/CheckoutPage';
import { CheckoutAddressPage } from './pages/CheckoutAddressPage';
import { CheckoutAddressMapPage } from './pages/CheckoutAddressMapPage';
import { AdminPage } from './pages/AdminPage';

function getPageRouteFromPath(pathname: string): PageRoute {
  if (pathname.startsWith('/culture')) return 'culture';
  if (pathname.startsWith('/learn')) return 'learn';
  if (pathname.startsWith('/gallery')) return 'gallery';
  if (pathname.startsWith('/shop')) return 'shop';
  if (pathname.startsWith('/about')) return 'about';
  if (pathname.startsWith('/contact')) return 'contact';
  if (pathname.startsWith('/legal')) return 'legal';
  if (pathname.startsWith('/account')) return 'account';
  if (pathname.startsWith('/orders') || pathname.startsWith('/order-confirmation')) return 'orders';
  if (pathname.startsWith('/wishlist')) return 'wishlist';
  if (pathname.startsWith('/checkout')) return 'checkout';
  if (pathname.startsWith('/admin')) return 'admin';
  return 'home';
}

const CultureHubRoute: React.FC<{
  onNavigate: (page: PageRoute, slug?: string) => void;
  onOpenProduct: (product: Product) => void;
}> = ({ onNavigate, onOpenProduct }) => {
  const { slug } = useParams<{ slug?: string }>();
  const navigate = useNavigate();
  return (
    <CultureHubPage
      selectedSlug={slug}
      onSelectSlug={(nextSlug) => navigate(`/culture/${nextSlug}`)}
      onNavigate={onNavigate}
      onOpenProduct={onOpenProduct}
    />
  );
};

const AppShellContent: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { wishlist, toggleWishlist } = useAuth();
  const { chapters } = useData();

  const currentPage = getPageRouteFromPath(location.pathname);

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

  const [cartOpen, setCartOpen] = useState(false);
  const [activeProduct, setActiveProduct] = useState<Product | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  useEffect(() => {
    try {
      localStorage.setItem('potre_maamor_cart', JSON.stringify(cart));
    } catch {
      // Ignore storage quota errors
    }
  }, [cart]);

  useEffect(() => {
    const path = location.pathname;
    if (path === '/') {
      updateSeoMeta({
        title: 'Potre Maamor — Discover Maranao Culture & Artisan Heritage',
        description:
          'Wear the Heritage. Know the Story. Explore Lake Lanao history, okir artistry, malong weaving, torogan architecture, and Maranao artisan creations.',
      });
    } else if (path.startsWith('/culture')) {
      const slugMatch = path.replace('/culture/', '').replace('/culture', '');
      const article = chapters.find((a) => a.slug === slugMatch) || chapters[0];
      if (article) {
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
      }
    } else if (path.startsWith('/learn')) {
      updateSeoMeta({
        title: 'Learn Maranao Glossary, Quiz & Educator Guides — Potre Maamor',
        description:
          'Search Maranao glossary terms with pronunciation guides, take our Maranao heritage quiz, and download classroom lesson plans.',
        schema: {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          name: 'Maranao Heritage Glossary & Quiz',
        },
      });
    } else if (path.startsWith('/shop')) {
      updateSeoMeta({
        title: 'The Heritage Shop — Buy Authentic Maranao Malong, Okir & Halal Attar',
        description:
          'Shop handwoven malong a landap, Tugaya brassware, okir wood carvings, and halal alcohol-free attars—every piece tied to its cultural story.',
      });
    } else if (path.startsWith('/gallery')) {
      updateSeoMeta({
        title: 'Gallery & Voices of Lanao — Potre Maamor',
        description:
          'Explore curated photography, okir motif studies, and interviews with Maranao weavers, carvers, and elders.',
      });
    } else if (path.startsWith('/about')) {
      updateSeoMeta({
        title: 'About Potre Maamor — Maranao Cultural Stewardship',
        description:
          'Learn how Potre Maamor partners with Maranao weavers, brass casters, and cultural bearers across Lanao del Sur.',
      });
    } else if (path.startsWith('/contact')) {
      updateSeoMeta({
        title: 'Contact & School Visits — Potre Maamor',
        description:
          'Connect with Potre Maamor for cultural advisory notes, school workshops, and artisan inquiries.',
      });
    } else if (path.startsWith('/admin')) {
      updateSeoMeta({
        title: 'Admin Atelier — Potre Maamor',
        description: 'Potre Maamor administrative dashboard for cultural content, shop catalog, and orders.',
      });
    } else {
      updateSeoMeta({
        title: 'Potre Maamor — Maranao Cultural Heritage',
        description:
          'Wear the Heritage. Know the Story. Potre Maamor Maranao cultural education and fair-trade artisan atelier.',
      });
    }
  }, [location.pathname, chapters]);

  const handleNavigate = (page: PageRoute, slug?: string) => {
    if (page === 'home') {
      navigate('/');
    } else if (page === 'culture') {
      navigate(slug ? `/culture/${slug}` : '/culture');
    } else {
      navigate(`/${page}`);
    }
    if (page === 'shop') {
      trackEvent('shop_click', { from: currentPage });
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAddToCart = (product: Product, selectedVariants?: Record<string, string>) => {
    const stockCount = typeof product.stock === 'number' ? product.stock : product.inStock ? 10 : 0;
    if (stockCount <= 0) return;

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
    void toggleWishlist(id);
  };

  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

  if (location.pathname.startsWith('/admin')) {
    return (
      <>
        <Routes>
          <Route
            path="/admin"
            element={
              <ProtectedAdminRoute>
                <AdminPage />
              </ProtectedAdminRoute>
            }
          />
          <Route
            path="/admin/:section"
            element={
              <ProtectedAdminRoute>
                <AdminPage />
              </ProtectedAdminRoute>
            }
          />
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
        <AuthModal />
      </>
    );
  }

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
      <Routes>
        <Route
          path="/"
          element={
            <HomePage
              language={language}
              onNavigate={handleNavigate}
              onOpenProduct={setActiveProduct}
              onQuickAdd={(p) => handleAddToCart(p)}
            />
          }
        />
        <Route
          path="/culture"
          element={
            <CultureHubRoute onNavigate={handleNavigate} onOpenProduct={setActiveProduct} />
          }
        />
        <Route
          path="/culture/:slug"
          element={
            <CultureHubRoute onNavigate={handleNavigate} onOpenProduct={setActiveProduct} />
          }
        />
        <Route path="/learn" element={<LearnPage onNavigate={handleNavigate} />} />
        <Route path="/gallery" element={<GalleryPage onNavigate={handleNavigate} />} />
        <Route
          path="/shop"
          element={
            <ShopPage
              onOpenProduct={setActiveProduct}
              onQuickAdd={(p) => handleAddToCart(p)}
              wishlist={wishlist}
              onToggleWishlist={handleToggleWishlist}
              onNavigate={handleNavigate}
            />
          }
        />
        <Route path="/about" element={<AboutPage onNavigate={handleNavigate} />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/legal" element={<LegalPage />} />
        <Route
          path="/account"
          element={
            <ProtectedCustomerRoute>
              <MyAccountPage />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/orders"
          element={
            <ProtectedCustomerRoute>
              <MyOrdersPage />
            </ProtectedCustomerRoute>
          }
        />
        <Route
          path="/wishlist"
          element={
            <WishlistPage
              onOpenProduct={setActiveProduct}
              onQuickAdd={(p) => handleAddToCart(p)}
              onNavigate={handleNavigate}
            />
          }
        />
        <Route
          path="/checkout"
          element={<CheckoutPage items={cart} onClearCart={() => setCart([])} />}
        />
        <Route path="/checkout/address" element={<CheckoutAddressPage />} />
        <Route path="/checkout/address/map" element={<CheckoutAddressMapPage />} />
        <Route
          path="/order-confirmation/:orderId"
          element={
            <ProtectedCustomerRoute>
              <OrderConfirmationPage />
            </ProtectedCustomerRoute>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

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
        onNavigate={handleNavigate}
      />

      <AuthModal />
      <CustomerChatWidget />
    </LayoutShell>
  );
};

export default function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <DataProvider>
          <AppShellContent />
        </DataProvider>
      </AuthProvider>
    </ToastProvider>
  );
}
