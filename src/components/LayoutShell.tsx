import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, LogIn, LogOut, Menu, Moon, Package, Settings, Shield, ShoppingBag, Sun, User, Heart, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { LanguageCode, PageRoute } from '../types/heritage';
import { TRANSLATIONS } from '../lib/i18n';
import { useAuth } from '../contexts/AuthContext';
import { useData } from '../contexts/DataContext';
import { LandapDivider } from './OkirOrnaments';

interface LayoutShellProps {
  currentPage: PageRoute;
  onNavigate: (page: PageRoute, slug?: string) => void;
  language: LanguageCode;
  onChangeLanguage: (lang: LanguageCode) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  cartCount: number;
  onOpenCart: () => void;
  children: React.ReactNode;
}

export const LayoutShell: React.FC<LayoutShellProps> = ({
  currentPage,
  onNavigate,
  language,
  onChangeLanguage,
  isDark,
  onToggleTheme,
  cartCount,
  onOpenCart,
  children,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const { user, profile, isAdmin, hasPortalAccess, openAuthModal, logout, wishlist } = useAuth();
  const { settings } = useData();
  const routerNavigate = useNavigate();

  const t = TRANSLATIONS[language];

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setAccountMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const navItems: Array<{ route: PageRoute; label: string }> = [
    { route: 'culture', label: t.nav.culture },
    { route: 'learn', label: t.nav.learn },
    { route: 'gallery', label: t.nav.gallery },
    { route: 'shop', label: t.nav.shop },
    { route: 'about', label: t.nav.about },
  ];

  const handleNav = (route: PageRoute, slug?: string) => {
    setMobileMenuOpen(false);
    setAccountMenuOpen(false);
    onNavigate(route, slug);
  };

  const handleLogout = async () => {
    setAccountMenuOpen(false);
    setMobileMenuOpen(false);
    await logout();
    routerNavigate('/');
  };

  const announcementCopy =
    language === 'en' && settings.announcementText
      ? settings.announcementText
      : t.announcement;

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF4E4] text-[#2A070C] dark:bg-[#230408] dark:text-[#F5F1EA] transition-colors duration-200">
      {/* Slim Non-Sticky Announcement & Preferences Strip */}
      {!bannerDismissed && (
        <div className="bg-[#4A0A12] text-[#FBF4E4] border-b border-[#D4A437]/30 px-4 py-1.5 text-xs">
          <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
            <p className="text-[#F5EBD6]/95 truncate max-w-xl">{announcementCopy}</p>
            <div className="flex items-center gap-3 shrink-0">
              {/* Language Switcher */}
              <div className="flex items-center gap-1 border border-[#D4A437]/40 rounded px-1.5 py-0.5" role="group" aria-label="Language selection">
                {(['en', 'fil', 'mrw'] as LanguageCode[]).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => onChangeLanguage(code)}
                    className={`px-1.5 py-0.5 text-[11px] font-medium uppercase rounded transition-colors cursor-pointer whitespace-nowrap ${
                      language === code
                        ? 'bg-[#D4A437] text-[#2A070C]'
                        : 'text-[#F5EBD6]/80 hover:text-[#F2C96B]'
                    }`}
                  >
                    {code}
                  </button>
                ))}
              </div>

              {/* Crimson-Gold Light/Dark Toggle */}
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={isDark ? 'Switch to Ivory Cream light mode' : 'Switch to Deep Maroon dark mode'}
                className="inline-flex items-center gap-1.5 px-2 py-0.5 border border-[#D4A437]/40 rounded text-[11px] font-medium text-[#F2C96B] hover:bg-[#8B0F1F]/60 transition-colors cursor-pointer whitespace-nowrap"
              >
                {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
                <span>{isDark ? t.labels.lightTheme : t.labels.darkTheme}</span>
              </button>

              <button
                type="button"
                onClick={() => setBannerDismissed(true)}
                aria-label="Dismiss announcement"
                className="text-[#F5EBD6]/60 hover:text-[#FBF4E4] p-0.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Optional Maintenance Banner */}
      {settings.maintenanceMode && !isAdmin && (
        <div className="bg-[#8B0F1F] text-[#FBF4E4] text-center text-xs py-2 px-4 border-b border-[#D4A437]/40">
          Scheduled maintenance notice: browsing remains open while checkout fulfillment is temporarily paused.
        </div>
      )}

      {/* 3-Zone Sticky Header */}
      <header className="sticky top-0 z-40 h-16 bg-[#FBF4E4]/95 dark:bg-[#230408]/95 backdrop-blur-md border-b border-[#D4A437]/35">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Wordmark */}
          <a
            href="#/"
            onClick={(e) => {
              e.preventDefault();
              handleNav('home');
            }}
            className="font-display text-xl sm:text-2xl font-semibold tracking-wide text-[#8B0F1F] dark:text-[#F2C96B] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#D4A437]"
          >
            Potre Maamor
          </a>

          {/* Zone 2: 5 Clean Single-Line Nav Links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium" aria-label="Primary navigation">
            {navItems.map((item) => {
              const active = currentPage === item.route;
              return (
                <a
                  key={item.route}
                  href={`#/${item.route}`}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNav(item.route);
                  }}
                  className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-[#D4A437] ${
                    active
                      ? 'border-[#D4A437] text-[#8B0F1F] dark:text-[#F2C96B]'
                      : 'border-transparent text-[#3D1218]/85 dark:text-[#F5F1EA]/85 hover:text-[#8B0F1F] dark:hover:text-[#F2C96B] hover:border-[#D4A437]/50'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          {/* Zone 3: Bag + Single Header Login / Account Dropdown + Mobile Menu */}
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onOpenCart}
              aria-label={`Open shopping bag with ${cartCount} items`}
              className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] rounded-md bg-[#8B0F1F] hover:bg-[#6E0B18] text-[#FBF4E4] border border-[#D4A437]/60 text-xs font-semibold tracking-wide transition-colors duration-150 cursor-pointer whitespace-nowrap shrink-0 tabular-nums focus-visible:outline-2 focus-visible:outline-[#D4A437]"
            >
              <ShoppingBag className="w-4 h-4 text-[#F2C96B]" />
              <span>
                {t.nav.bag} ({cartCount})
              </span>
            </button>

            {/* Single Header Log in / Account Dropdown */}
            {!user || !profile ? (
              <button
                type="button"
                onClick={() => openAuthModal('login', null)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-md border border-[#D4A437]/65 text-[#8B0F1F] dark:text-[#F2C96B] hover:bg-[#8B0F1F]/10 text-xs font-semibold tracking-wide transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Log in</span>
              </button>
            ) : (
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setAccountMenuOpen((v) => !v)}
                  aria-expanded={accountMenuOpen}
                  aria-haspopup="menu"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 min-h-[40px] rounded-md border border-[#D4A437]/65 bg-[#F5EBD6] dark:bg-[#3A080F] text-[#2A070C] dark:text-[#F2C96B] text-xs font-semibold tracking-wide cursor-pointer whitespace-nowrap shrink-0"
                >
                  <User className="w-3.5 h-3.5 text-[#8B0F1F] dark:text-[#F2C96B]" />
                  <span className="max-w-[90px] truncate">{profile.name.split(' ')[0] || 'Account'}</span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>

                {accountMenuOpen && (
                  <div
                    role="menu"
                    className="absolute right-0 mt-2 w-52 rounded-lg border border-[#D4A437]/50 bg-[#FBF4E4] dark:bg-[#2A070C] text-[#2A070C] dark:text-[#F5F1EA] shadow-xl py-1.5 z-50"
                  >
                    <div className="px-3.5 py-2 border-b border-[#D4A437]/25">
                      <p className="text-xs font-semibold truncate">{profile.name}</p>
                      <p className="text-[11px] text-[#5C3A3F] dark:text-[#F5EBD6]/70 truncate">{profile.email}</p>
                    </div>
                    {hasPortalAccess && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setAccountMenuOpen(false);
                          routerNavigate('/admin');
                        }}
                        className="w-full flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#8B0F1F] dark:text-[#F2C96B] hover:bg-[#8B0F1F]/10 cursor-pointer"
                      >
                        <Shield className="w-3.5 h-3.5" />
                        <span>{isAdmin ? 'Admin Dashboard' : 'Staff Portal'}</span>
                      </button>
                    )}
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        routerNavigate('/account');
                      }}
                      className="w-full flex items-center gap-2 px-3.5 py-2 text-xs hover:bg-[#8B0F1F]/10 cursor-pointer"
                    >
                      <Settings className="w-3.5 h-3.5 text-[#8B0F1F] dark:text-[#F2C96B]" />
                      <span>My Account</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        routerNavigate('/orders');
                      }}
                      className="w-full flex items-center gap-2 px-3.5 py-2 text-xs hover:bg-[#8B0F1F]/10 cursor-pointer"
                    >
                      <Package className="w-3.5 h-3.5 text-[#8B0F1F] dark:text-[#F2C96B]" />
                      <span>My Orders</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setAccountMenuOpen(false);
                        routerNavigate('/wishlist');
                      }}
                      className="w-full flex items-center justify-between px-3.5 py-2 text-xs hover:bg-[#8B0F1F]/10 cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-2">
                        <Heart className="w-3.5 h-3.5 text-[#8B0F1F] dark:text-[#F2C96B]" />
                        <span>Wishlist</span>
                      </span>
                      <span className="tabular-nums text-[11px] opacity-75">{wishlist.length}</span>
                    </button>
                    <div className="my-1 border-t border-[#D4A437]/25" />
                    <button
                      type="button"
                      role="menuitem"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2 px-3.5 py-2 text-xs text-[#8B0F1F] dark:text-[#F2C96B] hover:bg-[#8B0F1F]/10 cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      <span>Log out</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-md border border-[#D4A437]/40 text-[#8B0F1F] dark:text-[#F2C96B] cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-[#FBF4E4] dark:bg-[#2E060C] border-b border-[#D4A437]/40 px-4 py-4 space-y-2 shadow-lg">
            {navItems.map((item) => (
              <button
                key={item.route}
                type="button"
                onClick={() => handleNav(item.route)}
                className={`block w-full text-left px-3 py-2.5 rounded text-sm font-medium min-h-[44px] cursor-pointer ${
                  currentPage === item.route
                    ? 'bg-[#8B0F1F] text-[#FBF4E4]'
                    : 'text-[#2A070C] dark:text-[#F5F1EA] hover:bg-[#8B0F1F]/10'
                }`}
              >
                {item.label}
              </button>
            ))}
            <div className="pt-2 border-t border-[#D4A437]/30 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => handleNav('contact')}
                className="text-xs font-medium text-[#8B0F1F] dark:text-[#F2C96B] py-2"
              >
                Contact &amp; School Visits
              </button>
              <button
                type="button"
                onClick={onToggleTheme}
                className="text-xs font-medium px-3 py-1.5 rounded border border-[#D4A437]/40 text-[#8B0F1F] dark:text-[#F2C96B]"
              >
                {isDark ? t.labels.lightTheme : t.labels.darkTheme}
              </button>
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Landap Band Separator & Footer */}
      <LandapDivider />
      <footer className="bg-[#2B060B] text-[#F5EBD6] pt-14 pb-10 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-[#D4A437]/25">
          <div className="md:col-span-5 space-y-4">
            <h2 className="font-display text-2xl text-[#F2C96B] tracking-wide">Potre Maamor</h2>
            <p className="font-editorial italic text-lg text-[#FBF4E4]">
              &ldquo;Wear the Heritage. Know the Story.&rdquo;
            </p>
            <p className="text-sm text-[#F5EBD6]/80 leading-relaxed max-w-md">
              A Maranao cultural-heritage storytelling home and fair-trade artisan atelier honoring the People of Lake Lanao, Islamic modesty, and the living masters of Tugaya, Lumbayanague, and Marawi.
            </p>
            <div className="pt-2 text-xs text-[#F2C96B]/90 leading-relaxed border border-[#D4A437]/30 rounded-lg p-3.5 bg-[#4A0A12]/50">
              <strong className="font-semibold text-[#F2C96B]">Cultural Advisory:</strong> We honor Maranao elders, scholars, and artisans as primary keepers of tradition. Community corrections or genealogical clarifications are warmly welcomed via our Contact page.
            </div>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="font-display text-sm tracking-wider text-[#F2C96B]">Explore</h3>
            <ul className="space-y-2 text-sm text-[#F5EBD6]/80">
              <li>
                <button type="button" onClick={() => handleNav('culture')} className="hover:text-[#F2C96B] cursor-pointer">
                  Culture Hub
                </button>
              </li>
              <li>
                <button type="button" onClick={() => handleNav('learn')} className="hover:text-[#F2C96B] cursor-pointer">
                  Maranao Glossary &amp; Quiz
                </button>
              </li>
              <li>
                <button type="button" onClick={() => handleNav('gallery')} className="hover:text-[#F2C96B] cursor-pointer">
                  Gallery &amp; Voices
                </button>
              </li>
              <li>
                <button type="button" onClick={() => handleNav('shop')} className="hover:text-[#F2C96B] cursor-pointer">
                  The Heritage Shop
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-3">
            <h3 className="font-display text-sm tracking-wider text-[#F2C96B]">Organization</h3>
            <ul className="space-y-2 text-sm text-[#F5EBD6]/80">
              <li>
                <button type="button" onClick={() => handleNav('about')} className="hover:text-[#F2C96B] cursor-pointer">
                  About Potre Maamor
                </button>
              </li>
              <li>
                <button type="button" onClick={() => handleNav('contact')} className="hover:text-[#F2C96B] cursor-pointer">
                  Contact &amp; School Visits
                </button>
              </li>
              <li>
                <button type="button" onClick={() => handleNav('legal')} className="hover:text-[#F2C96B] cursor-pointer">
                  Cultural-Use &amp; Respect Policy
                </button>
              </li>
              <li>
                <button type="button" onClick={() => handleNav('legal')} className="hover:text-[#F2C96B] cursor-pointer">
                  Shipping, Returns &amp; Privacy
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-3">
            <h3 className="font-display text-sm tracking-wider text-[#F2C96B]">Artisan Commitments</h3>
            <p className="text-xs text-[#F5EBD6]/75 leading-relaxed">
              100% Halal, alcohol-free botanical oils and soaps · Direct fair-trade sourcing with Lanao del Sur weaving and brassware families · Every piece arrives with its printed cultural story card.
            </p>
            <div className="pt-2 flex items-center gap-2 text-xs text-[#D4A437]">
              <span>Pat a Pangampong a Ranao</span>
              <span aria-hidden="true">·</span>
              <span>Mindanao</span>
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#F5EBD6]/65">
          <p>© {new Date().getFullYear()} Potre Maamor Cultural Heritage Atelier. All rights reserved.</p>
          <p>Made with respect for Maranao cultural bearers and artisans.</p>
        </div>
      </footer>
    </div>
  );
};
