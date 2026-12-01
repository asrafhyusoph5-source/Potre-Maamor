import React, { useMemo, useState } from 'react';
import { Heart, Search, ShieldCheck, Truck } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { PageRoute, Product, ProductCategory } from '../types/heritage';
import { HeritageImage } from '../components/HeritageImage';
import { OkirHeaderDivider } from '../components/OkirOrnaments';

interface ShopPageProps {
  onOpenProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
  wishlist: string[];
  onToggleWishlist: (id: string) => void;
  onNavigate: (page: PageRoute, slug?: string) => void;
}

export const ShopPage: React.FC<ShopPageProps> = ({
  onOpenProduct,
  onQuickAdd,
  wishlist,
  onToggleWishlist,
  onNavigate,
}) => {
  const { products, activeCategories, settings } = useData();
  const [category, setCategory] = useState<string>('All');
  const [sortBy, setSortBy] = useState<'featured' | 'price-asc' | 'price-desc'>('featured');
  const [search, setSearch] = useState('');
  const [savedOnly, setSavedOnly] = useState(false);

  const categories = useMemo(
    () => ['All', ...activeCategories.map((c) => c.name)],
    [activeCategories]
  );

  const effectivePrice = (p: Product) =>
    typeof p.salePricePhp === 'number' && p.salePricePhp > 0 && p.salePricePhp < p.pricePhp
      ? p.salePricePhp
      : p.pricePhp;

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((p) => {
      const catMatch = category === 'All' || p.category === category;
      const savedMatch = !savedOnly || wishlist.includes(p.id);
      const searchMatch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.shortLine.toLowerCase().includes(q) ||
        p.artisanOrigin.toLowerCase().includes(q);
      return catMatch && savedMatch && searchMatch;
    });

    if (sortBy === 'price-asc') return [...list].sort((a, b) => effectivePrice(a) - effectivePrice(b));
    if (sortBy === 'price-desc') return [...list].sort((a, b) => effectivePrice(b) - effectivePrice(a));
    return list;
  }, [category, products, savedOnly, search, sortBy, wishlist]);

  return (
    <div className="bg-[#FBF4E4] dark:bg-[#230408] min-h-screen">
      {/* Header */}
      <section className="bg-[#4A0A12] text-[#FBF4E4] px-4 sm:px-6 py-12 border-b border-[#D4A437]/30">
        <div className="max-w-7xl mx-auto space-y-3">
          <p className="text-xs tracking-[0.18em] uppercase text-[#F2C96B]">
            Artisan Fair-Trade Atelier · Every Piece Tied to a Story
          </p>
          <h1 className="font-display text-3xl sm:text-5xl text-[#FBF4E4]">The Heritage Shop</h1>
          <p className="text-sm sm:text-base text-[#F5EBD6]/80 max-w-2xl">
            Handwoven malongs, Tugaya brassware, okir wood carvings, and 100% halal alcohol-free attars—crafted alongside Maranao artisans of Lanao del Sur.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-10">
        {/* Filter & Search Bar */}
        <div className="space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Product categories">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={category === cat}
                  onClick={() => setCategory(cat)}
                  className={`px-3.5 py-2 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                    category === cat
                      ? 'bg-[#8B0F1F] text-[#FBF4E4]'
                      : 'bg-[#F5EBD6] dark:bg-[#3A080F] text-[#2A070C] dark:text-[#F5EBD6] border border-[#D4A437]/30'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 sm:w-64">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#5C3A3F] dark:text-[#F5EBD6]/60" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search malong, brass, attar..."
                  aria-label="Search heritage products"
                  className="w-full pl-9 pr-3 py-2 rounded-md border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
                />
              </div>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                aria-label="Sort products"
                className="px-3 py-2 rounded-md border border-[#D4A437]/45 bg-white dark:bg-[#1A0306] text-xs"
              >
                <option value="featured">Sort: Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
              </select>

              <button
                type="button"
                onClick={() => setSavedOnly((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md border text-xs font-medium cursor-pointer ${
                  savedOnly
                    ? 'bg-[#8B0F1F] text-[#FBF4E4] border-[#D4A437]'
                    : 'border-[#D4A437]/45 text-[#2A070C] dark:text-[#F5EBD6]'
                }`}
              >
                <Heart className="w-3.5 h-3.5" fill={savedOnly ? 'currentColor' : 'none'} />
                <span className="tabular-nums">Saved ({wishlist.length})</span>
              </button>
            </div>
          </div>

          <p className="text-xs text-[#5C3A3F] dark:text-[#F5EBD6]/70 tabular-nums">
            Showing {filteredProducts.length} of {products.length} heritage pieces
          </p>
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="p-12 rounded-xl border border-[#D4A437]/35 text-center space-y-3">
            <p className="font-display text-xl">No pieces match your current filters</p>
            <button
              type="button"
              onClick={() => {
                setCategory('All');
                setSearch('');
                setSavedOnly(false);
              }}
              className="text-xs font-semibold text-[#8B0F1F] dark:text-[#F2C96B] underline cursor-pointer"
            >
              Show all {products.length} heritage pieces
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
            {filteredProducts.map((product) => {
              const saved = wishlist.includes(product.id);
              const hasSale =
                typeof product.salePricePhp === 'number' &&
                product.salePricePhp > 0 &&
                product.salePricePhp < product.pricePhp;
              const stockCount = typeof product.stock === 'number' ? product.stock : product.inStock ? 10 : 0;
              const threshold = typeof product.lowStockThreshold === 'number' ? product.lowStockThreshold : 5;
              const outOfStock = stockCount <= 0;

              return (
                <article
                  key={product.id}
                  className="group flex flex-col rounded-xl overflow-hidden border border-[#D4A437]/35 bg-[#F5EBD6] dark:bg-[#33060C] transition-transform duration-200 hover:-translate-y-0.5"
                >
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => onOpenProduct(product)}
                      className="block w-full text-left cursor-pointer"
                    >
                      <HeritageImage
                        src={product.image}
                        alt={product.alt}
                        fallbackTitle={product.name}
                        motif={product.svgMotif}
                        aspectClass="aspect-[4/3]"
                      />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleWishlist(product.id)}
                      aria-label={saved ? `Remove ${product.name} from wishlist` : `Save ${product.name} to wishlist`}
                      className="absolute top-3 right-3 w-9 h-9 rounded-full bg-[#230408]/75 text-[#F2C96B] flex items-center justify-center border border-[#D4A437]/40 hover:bg-[#8B0F1F] cursor-pointer"
                    >
                      <Heart className="w-4 h-4" fill={saved ? 'currentColor' : 'none'} />
                    </button>
                  </div>

                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[11px] uppercase tracking-wider text-[#8B0F1F] dark:text-[#F2C96B]">
                        <span>{product.category}</span>
                        {outOfStock ? (
                          <span className="text-[#8B0F1F] dark:text-[#F2C96B] font-semibold">Sold out</span>
                        ) : stockCount <= threshold ? (
                          <span className="text-[#B45309] dark:text-[#F2C96B] font-semibold">Only {stockCount} left</span>
                        ) : product.badge ? (
                          <span className="text-[#1E7F74] dark:text-[#F2C96B] font-semibold">{product.badge}</span>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        onClick={() => onOpenProduct(product)}
                        className="text-left font-display text-lg font-semibold text-[#2A070C] dark:text-[#FBF4E4] hover:text-[#8B0F1F] dark:hover:text-[#F2C96B] cursor-pointer"
                      >
                        {product.name}
                      </button>
                      <p className="text-xs text-[#5C3A3F] dark:text-[#F5EBD6]/75 leading-relaxed">
                        {product.shortLine}
                      </p>
                    </div>

                    <div className="space-y-3 pt-2 border-t border-[#D4A437]/20">
                      <div className="flex items-baseline justify-between">
                        <div className="flex items-baseline gap-2">
                          <span className="text-base font-bold tabular-nums text-[#8B0F1F] dark:text-[#F2C96B]">
                            ₱{(hasSale ? product.salePricePhp! : product.pricePhp).toLocaleString()}
                          </span>
                          {hasSale && (
                            <span className="text-xs line-through tabular-nums opacity-60">
                              ₱{product.pricePhp.toLocaleString()}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => onNavigate('culture', product.cultureSlug)}
                          className="text-[11px] font-medium text-[#5C3A3F] dark:text-[#F5EBD6]/75 hover:text-[#8B0F1F] dark:hover:text-[#F2C96B] underline cursor-pointer"
                        >
                          {product.cultureLinkLabel}
                        </button>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenProduct(product)}
                          className="flex-1 py-2.5 rounded-md border border-[#D4A437]/50 text-xs font-semibold hover:bg-[#8B0F1F]/10 cursor-pointer"
                        >
                          Story &amp; Details
                        </button>
                        <button
                          type="button"
                          disabled={outOfStock}
                          onClick={() => onQuickAdd(product)}
                          className="flex-1 py-2.5 rounded-md bg-[#8B0F1F] hover:bg-[#6E0B18] disabled:opacity-50 text-[#FBF4E4] text-xs font-semibold border border-[#D4A437]/50 cursor-pointer"
                        >
                          {outOfStock ? 'Sold out' : 'Add to Bag'}
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        <OkirHeaderDivider className="my-12" />

        {/* SUPPORTS MARANAO ARTISANS IMPACT SECTION + SOCIAL PROOF */}
        <section className="rounded-xl border border-[#D4A437]/45 bg-[#4A0A12] text-[#FBF4E4] p-8 sm:p-10 space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-3">
              <p className="text-xs uppercase tracking-widest text-[#F2C96B]">Fair-Trade &amp; Community Impact</p>
              <h2 className="font-display text-3xl text-[#FBF4E4]">Supports Maranao Artisans Directly</h2>
              <p className="text-sm sm:text-base text-[#F5EBD6]/85 leading-relaxed">
                Every Potre Maamor purchase funds fair upfront commissions for family weaving guilds in Lumbayanague, lost-wax brass foundries in Tugaya, and Marawi women’s botanical cooperatives. No middleman markups—just dignified craft and documented attribution.
              </p>
            </div>
            <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-lg bg-[#2B060B] border border-[#D4A437]/30 space-y-1">
                <ShieldCheck className="w-5 h-5 text-[#F2C96B]" />
                <p className="font-semibold text-[#FBF4E4]">Made by Maranao Hands</p>
                <p className="text-[#F5EBD6]/75">Each piece arrives signed with its town of origin and motif story.</p>
              </div>
              <div className="p-4 rounded-lg bg-[#2B060B] border border-[#D4A437]/30 space-y-1">
                <Truck className="w-5 h-5 text-[#F2C96B]" />
                <p className="font-semibold text-[#FBF4E4]">Trusted Delivery</p>
                <p className="text-[#F5EBD6]/75">
                  Free shipping above ₱{(settings.freeShippingThreshold || 3500).toLocaleString()} · 14-day respectful exchanges.
                </p>
              </div>
            </div>
          </div>

          {/* Attributable Community Testimonials */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-[#D4A437]/25">
            <blockquote className="p-5 rounded-lg bg-[#2B060B] border border-[#D4A437]/25 space-y-2">
              <p className="font-editorial italic text-lg text-[#F2C96B]">
                &ldquo;Before gifting my daughter her graduation landap, we read the Culture Hub chapter together. The story card inside the box brought tears to my mother’s eyes.&rdquo;
              </p>
              <footer className="text-xs text-[#F5EBD6]/80">
                — Sittie Aisah Macapanton, High School Literature Teacher, Iligan City
              </footer>
            </blockquote>
            <blockquote className="p-5 rounded-lg bg-[#2B060B] border border-[#D4A437]/25 space-y-2">
              <p className="font-editorial italic text-lg text-[#F2C96B]">
                &ldquo;Consistent langkit commissions allow our twelve weavers to work safely from home while teaching our daughters the geometry of okir a bai.&rdquo;
              </p>
              <footer className="text-xs text-[#F5EBD6]/80">
                — Baicon Disomimba, Lumbayanague Women Weavers Guild
              </footer>
            </blockquote>
          </div>
        </section>
      </div>
    </div>
  );
};
