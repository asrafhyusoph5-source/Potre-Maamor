import React, { useState } from 'react';
import { addDoc, collection } from 'firebase/firestore';
import { motion } from 'motion/react';
import { ArrowLeft, ArrowRight, BookOpen, Check, Download, Sparkles } from 'lucide-react';
import { db } from '../firebase';
import { useData } from '../contexts/DataContext';
import { useToast } from '../contexts/ToastContext';
import { TRANSLATIONS } from '../lib/i18n';
import { trackEvent } from '../lib/analytics';
import { downloadCulturalDocument } from '../lib/pdfGenerator';
import { LanguageCode, PageRoute, Product } from '../types/heritage';
import { HeritageImage, resolveAssetUrl } from '../components/HeritageImage';
import {
  LakeLanaoMapSvg,
  LandapDivider,
  NagaSvg,
  OkirCornerFlourish,
  OkirHeaderDivider,
  PakoRabongSvg,
  SarimanokSvg,
} from '../components/OkirOrnaments';

interface HomePageProps {
  language: LanguageCode;
  onNavigate: (page: PageRoute, slug?: string) => void;
  onOpenProduct: (product: Product) => void;
  onQuickAdd: (product: Product) => void;
}

export const HomePage: React.FC<HomePageProps> = ({
  language,
  onNavigate,
  onOpenProduct,
  onQuickAdd,
}) => {
  const { chapters, products, settings } = useData();
  const { showToast } = useToast();
  const t = TRANSLATIONS[language];
  const [activeDomain, setActiveDomain] = useState('Bayabao');
  const [carouselIndex, setCarouselIndex] = useState(0);
  const [symbolTab, setSymbolTab] = useState<'sarimanok' | 'malong' | 'okir'>('sarimanok');
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [newsletterJoined, setNewsletterJoined] = useState(false);
  const [newsletterSaving, setNewsletterSaving] = useState(false);

  const domainDetails: Record<string, string> = {
    Baloi: 'Baloi stands at the northern highland gateway toward Iligan Bay—historically bridging coastal trade with Lake Lanao communities.',
    Bayabao: 'Bayabao encompasses Marawi and the eastern shores, serving as a historic center of Islamic learning, royal councils, and governance.',
    Masiu: 'Masiu anchors the southeastern lakeshore—deeply revered for traditional jurisprudence (taritib), oral epics, and ancestral estates.',
    Onayan: 'Onayan stretches along the western and southern rim, home to Tugaya’s master brass casters, woodcarvers, and backstrap weavers.',
  };

  const highlights = [
    { title: 'Clothing', slug: 'traditional-clothing', kicker: 'Malong & Landap', image: '/src/assets/images/malong_landap_weaving_1795964813036.jpg', desc: 'Tubular silk-cotton textiles joined by handwoven langkit bands.' },
    { title: 'Okir Art', slug: 'okir-arts', kicker: 'Carving & Brassware', image: '/src/assets/images/okir_brass_carving_1795964813451.jpg', desc: 'Botanical pako rabong scrolls cast in brass and chiseled in narra.' },
    { title: 'Torogan', slug: 'architecture-torogan', kicker: 'Royal Architecture', image: '/src/assets/images/torogan_palace_architecture_1795964813780.jpg', desc: 'Earthquake-resilient ancestral palaces crowned with panolong prows.' },
    { title: 'Music', slug: 'music-dance', kicker: 'Kulintang & Singkil', image: '/src/assets/images/kulintang_brass_ensemble_1795964814458.jpg', desc: 'Eight graduated bronze gongs conversing in interlocking polyphony.' },
    { title: 'Darangen', slug: 'literature-darangen', kicker: 'UNESCO Oral Epic', image: '/src/assets/images/hero_royal_regalia_1795964812799.jpg', desc: '72,000 lines of chanted verse preserving the wisdom of Bembaran.' },
    { title: 'Food', slug: 'food-hospitality', kicker: 'Piaparan & Palapa', image: '/src/assets/images/okir_brass_carving_1795964813451.jpg', desc: 'Turmeric, toasted coconut, and sakurab served on ceremonial dulang.' },
  ];

  const symbols = {
    sarimanok: {
      name: 'Sarimanok',
      subtitle: 'Crested Royal Bird of Fortune',
      body: 'Descending from Lake Lanao folklore and the courtly splendor of Bembaran, the Sarimanok appears with sweeping okir tail plumes and a silver fish clasped in its beak. It reminds every household to greet visitors with abundance, eloquence, and warmth.',
      visual: <SarimanokSvg className="w-48 h-48 mx-auto" />,
      slug: 'okir-arts',
    },
    malong: {
      name: 'Malong a Landap',
      subtitle: 'Woven Companion of Every Milestone',
      body: 'More than a garment, the cylindrical malong shelters the Maranao from infant cradle to wedding canopy and quiet prayer. Its vertical and horizontal langkit tapestry bands bind individual families into shared ancestral geometry.',
      visual: <NagaSvg className="w-48 h-48 mx-auto" />,
      slug: 'traditional-clothing',
    },
    okir: {
      name: 'Pako Rabong (Okir)',
      subtitle: 'Unfolding Fern of Living Resilience',
      body: 'Carved across royal house beams and inlaid into brass vessels, the curling pako rabong fern honors growth that bends gently with wind and time without ever forsaking its root.',
      visual: <PakoRabongSvg className="w-48 h-48 mx-auto" />,
      slug: 'okir-arts',
    },
  };

  const featuredMatches = products.filter((p) => p.featured);
  const featuredCollection = (featuredMatches.length >= 4 ? featuredMatches : products).slice(0, 4);
  const featuredArticle =
    chapters.find((c) => c.slug === 'traditional-clothing') || chapters[2] || chapters[0];

  const visibleHighlights = [
    highlights[carouselIndex % highlights.length],
    highlights[(carouselIndex + 1) % highlights.length],
    highlights[(carouselIndex + 2) % highlights.length],
  ];

  const handleDownloadGuide = () => {
    trackEvent('guide_download', { source: 'home_lead_magnet' });
    downloadCulturalDocument('potre-maamor-maranao-culture-guide.html', 'Introductory Guide to Maranao Culture & Heritage', [
      {
        heading: '1. Who Are the Maranao?',
        body: 'The Maranao ("People of the Lake") are indigenous Muslim Filipinos rooted around alpine Lake Lanao (Ranao) in Mindanao, organized historically under the Pat a Pangampong a Ranao: Bayabao, Masiu, Onayan, and Baloi.',
      },
      {
        heading: '2. Understanding Okir & Malong a Landap',
        body: 'Okir encompasses flowing curvilinear wood and brass motifs (okir a dato) such as pako rabong and naga, alongside rectilinear weaving geometry (okir a bai) celebrated in handwoven langkit bands.',
      },
      {
        heading: '3. Etiquette, Maratabat & Hospitality',
        body: 'Maratabat expresses collective dignity and keeping one’s word. Visitors are honored through generous dulang meals featuring turmeric rice, piaparan, and sakurab-based palapa.',
      },
    ]);
  };

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = newsletterEmail.trim();
    if (!cleanEmail) return;
    setNewsletterSaving(true);
    try {
      await addDoc(collection(db, 'newsletter'), {
        email: cleanEmail,
        source: 'home',
        createdAt: new Date().toISOString(),
      });
      trackEvent('newsletter_signup', { location: 'home' });
      setNewsletterJoined(true);
      setNewsletterEmail('');
      showToast('Shukran! You are subscribed to weekly Maranao stories.', 'success');
    } catch {
      showToast('Unable to subscribe right now. Please try again.', 'error');
    } finally {
      setNewsletterSaving(false);
    }
  };

  const heroHeadline = language === 'en' && settings.heroHeadline ? settings.heroHeadline : t.hero.headline;
  const heroSubline = language === 'en' && settings.heroSubtext ? settings.heroSubtext : t.hero.subline;
  const heroBg = settings.heroImageUrl || '/src/assets/images/hero_royal_regalia_1795964812799.jpg';

  return (
    <div>
      {/* 1. FULL-SCREEN ROYAL PALACE HERO */}
      <section className="relative min-h-[82vh] flex items-center velvet-crimson-surface text-[#FBF4E4] overflow-hidden">
        <img
          src={resolveAssetUrl(heroBg)}
          alt="Dignified Maranao princess in modest royal crimson velvet and gold landap regalia inside a candlelit carved palace hall"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-center opacity-55"
        />
        <div
          className="absolute inset-0 bg-gradient-to-r from-[#230408]/95 via-[#4A0A12]/72 to-[#230408]/35"
          aria-hidden="true"
        />

        <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 py-20 lg:py-28">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="max-w-2xl space-y-6"
          >
            <p className="text-xs tracking-[0.2em] uppercase text-[#F2C96B] font-medium">
              {t.hero.kicker}
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-semibold leading-[1.12] text-[#FBF4E4] text-balance">
              {heroHeadline}
            </h1>
            <p className="font-editorial italic text-xl sm:text-2xl text-[#F2C96B]">
              &ldquo;Wear the Heritage. Know the Story.&rdquo;
            </p>
            <p className="text-base sm:text-lg text-[#F5EBD6]/90 leading-relaxed max-w-xl">
              {heroSubline}
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => {
                  trackEvent('story_read', { source: 'hero_cta' });
                  onNavigate('culture');
                }}
                className="inline-flex items-center gap-2 px-6 py-3.5 min-h-[44px] rounded-md bg-[#D4A437] hover:bg-[#F2C96B] text-[#2A070C] font-semibold text-sm tracking-wide transition-colors duration-150 cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                <span>{t.hero.primaryCta}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  trackEvent('shop_click', { source: 'hero_secondary_cta' });
                  onNavigate('shop');
                }}
                className="inline-flex items-center gap-2 px-6 py-3.5 min-h-[44px] rounded-md border border-[#D4A437] bg-[#4A0A12]/65 hover:bg-[#8B0F1F] text-[#FBF4E4] font-semibold text-sm tracking-wide transition-colors duration-150 cursor-pointer"
              >
                <span>{t.hero.secondaryCta}</span>
                <ArrowRight className="w-4 h-4 text-[#F2C96B]" />
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      <LandapDivider />

      {/* 2. WHO ARE THE MARANAO? + INTERACTIVE LAKE LANAO MAP */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 bg-[#FBF4E4] dark:bg-[#230408]">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-6 space-y-5">
            <p className="text-xs tracking-[0.18em] uppercase text-[#8B0F1F] dark:text-[#F2C96B] font-semibold">
              Ancestral Roots
            </p>
            <h2 className="font-display text-3xl sm:text-4xl text-[#2A070C] dark:text-[#FBF4E4] text-balance">
              {t.home.whoTitle}
            </h2>
            <p className="font-editorial italic text-xl text-[#8B0F1F] dark:text-[#F2C96B]">
              {t.home.whoSubtitle}
            </p>
            <p className="text-base text-[#3D1218]/90 dark:text-[#F5EBD6]/85 leading-relaxed">
              From <em>Ranao</em>—the highland lake cradled 700 meters above sea level in Mindanao—come the Maranao, People of the Lake. United through Islamic faith, the federated governance of the <em>Pat a Pangampong a Ranao</em>, and the chanted epic <em>Darangen</em>, their living artistry speaks through woven malongs, bronze kulintang chimes, and carved okir beams.
            </p>
            <div className="p-5 rounded-lg border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#3A080F] space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-display text-base text-[#8B0F1F] dark:text-[#F2C96B]">
                  Domain Selected: {activeDomain}
                </span>
                <span className="text-xs text-[#5C3A3F] dark:text-[#F5EBD6]/70">Tap a lake pin</span>
              </div>
              <p className="text-sm text-[#3D1218]/90 dark:text-[#F5EBD6]/85 leading-relaxed">
                {domainDetails[activeDomain]}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('culture', 'history-origins')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#8B0F1F] dark:text-[#F2C96B] hover:underline cursor-pointer"
            >
              <span>Read Chapter 01: History &amp; Lake Lanao Origins</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="lg:col-span-6">
            <div className="relative p-6 rounded-xl bg-[#4A0A12] border border-[#D4A437]/45 shadow-lg">
              <OkirCornerFlourish className="absolute top-2 left-2" />
              <OkirCornerFlourish className="absolute top-2 right-2" flip />
              <LakeLanaoMapSvg activeDomain={activeDomain} onSelectDomain={setActiveDomain} />
            </div>
          </div>
        </div>
      </section>

      {/* 3. CULTURAL HIGHLIGHTS CAROUSEL */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 bg-[#4A0A12] text-[#FBF4E4]">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs tracking-[0.18em] uppercase text-[#F2C96B]">Culture Hub Preview</p>
              <h2 className="font-display text-3xl sm:text-4xl text-[#FBF4E4] mt-1">
                {t.home.highlightsTitle}
              </h2>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Previous cultural highlights"
                onClick={() => setCarouselIndex((i) => (i - 1 + highlights.length) % highlights.length)}
                className="w-11 h-11 rounded-md border border-[#D4A437]/50 flex items-center justify-center hover:bg-[#8B0F1F] transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 text-[#F2C96B]" />
              </button>
              <button
                type="button"
                aria-label="Next cultural highlights"
                onClick={() => setCarouselIndex((i) => (i + 1) % highlights.length)}
                className="w-11 h-11 rounded-md border border-[#D4A437]/50 flex items-center justify-center hover:bg-[#8B0F1F] transition-colors cursor-pointer"
              >
                <ArrowRight className="w-4 h-4 text-[#F2C96B]" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {visibleHighlights.map((item) => (
              <article
                key={item.title}
                onClick={() => onNavigate('culture', item.slug)}
                className="group rounded-xl overflow-hidden border border-[#D4A437]/35 bg-[#2B060B] cursor-pointer transition-transform duration-200 hover:-translate-y-0.5"
              >
                <HeritageImage
                  src={item.image}
                  alt={item.title}
                  fallbackTitle={item.title}
                  aspectClass="aspect-[4/3]"
                />
                <div className="p-6 space-y-2">
                  <p className="text-xs text-[#F2C96B] tracking-wide">{item.kicker}</p>
                  <h3 className="font-display text-xl text-[#FBF4E4] group-hover:text-[#F2C96B] transition-colors">
                    {item.title}
                  </h3>
                  <p className="text-sm text-[#F5EBD6]/80 leading-relaxed">{item.desc}</p>
                  <div className="pt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#F2C96B]">
                    <span>{t.labels.readStory}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* 4. FEATURED STORY OF THE MONTH + INTERACTIVE SYMBOL OF THE DAY */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 bg-[#FBF4E4] dark:bg-[#230408]">
        <div className="max-w-7xl mx-auto space-y-16">
          {/* Featured Story */}
          {featuredArticle && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch rounded-xl overflow-hidden border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C]">
            <div className="lg:col-span-6">
              <HeritageImage
                src={featuredArticle.heroImage}
                alt={featuredArticle.heroAlt}
                fallbackTitle={featuredArticle.title}
                className="h-full"
                aspectClass="aspect-[4/3] lg:aspect-auto lg:h-full"
              />
            </div>
            <div className="lg:col-span-6 p-8 sm:p-10 flex flex-col justify-center space-y-4">
              <p className="text-xs tracking-widest uppercase text-[#8B0F1F] dark:text-[#F2C96B] font-semibold">
                {t.home.featuredStoryLabel} · {featuredArticle.readTime}
              </p>
              <h2 className="font-display text-2xl sm:text-3xl text-[#2A070C] dark:text-[#FBF4E4]">
                {featuredArticle.title}
              </h2>
              <p className="text-base text-[#3D1218]/90 dark:text-[#F5EBD6]/85 leading-relaxed">
                {featuredArticle.summary}
              </p>
              <blockquote className="py-3 border-y border-[#D4A437]/35 font-editorial italic text-lg text-[#8B0F1F] dark:text-[#F2C96B]">
                &ldquo;{featuredArticle.pullQuote.text}&rdquo;
              </blockquote>
              <div>
                <button
                  type="button"
                  onClick={() => onNavigate('culture', featuredArticle.slug)}
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-md bg-[#8B0F1F] hover:bg-[#6E0B18] text-[#FBF4E4] text-sm font-semibold border border-[#D4A437]/60 transition-colors cursor-pointer"
                >
                  <span>Read Full Story &amp; Interactive Draping Guide</span>
                  <ArrowRight className="w-4 h-4 text-[#F2C96B]" />
                </button>
              </div>
            </div>
          </div>
          )}

          {/* Interactive Symbol of the Day */}
          <div className="rounded-xl border border-[#D4A437]/45 bg-[#4A0A12] text-[#FBF4E4] p-8 sm:p-10">
            <div className="text-center max-w-2xl mx-auto">
              <p className="text-xs tracking-[0.18em] uppercase text-[#F2C96B]">{t.home.symbolTitle}</p>
              <h2 className="font-display text-3xl text-[#FBF4E4] mt-1">Living Emblems of Ranao</h2>
              <OkirHeaderDivider />
              <div className="inline-flex flex-wrap justify-center gap-2 mt-2 p-1 rounded-lg bg-[#2B060B] border border-[#D4A437]/30">
                {(['sarimanok', 'malong', 'okir'] as const).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSymbolTab(key)}
                    className={`px-4 py-2 rounded text-xs font-semibold capitalize transition-colors cursor-pointer ${
                      symbolTab === key
                        ? 'bg-[#D4A437] text-[#2A070C]'
                        : 'text-[#F5EBD6]/80 hover:text-[#F2C96B]'
                    }`}
                  >
                    {key}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-8 grid grid-cols-1 md:grid-cols-12 gap-8 items-center max-w-4xl mx-auto">
              <div className="md:col-span-5 flex items-center justify-center p-6 rounded-lg bg-[#2B060B] border border-[#D4A437]/25">
                {symbols[symbolTab].visual}
              </div>
              <div className="md:col-span-7 space-y-3">
                <p className="text-xs text-[#F2C96B]">{symbols[symbolTab].subtitle}</p>
                <h3 className="font-display text-2xl text-[#FBF4E4]">{symbols[symbolTab].name}</h3>
                <p className="text-sm sm:text-base text-[#F5EBD6]/85 leading-relaxed">
                  {symbols[symbolTab].body}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigate('culture', symbols[symbolTab].slug)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F2C96B] hover:underline pt-1 cursor-pointer"
                >
                  <span>Explore this motif in the Culture Hub</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. TASTEFUL HERITAGE COLLECTION STRIP (SECONDARY 20% COMMERCE) */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 bg-[#F5EBD6] dark:bg-[#2B060B] border-t border-[#D4A437]/25">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs tracking-[0.18em] uppercase text-[#8B0F1F] dark:text-[#F2C96B] font-semibold">
                Every Piece Carries a Story
              </p>
              <h2 className="font-display text-3xl text-[#2A070C] dark:text-[#FBF4E4] mt-1">
                {t.home.collectionTitle}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('shop')}
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#8B0F1F] dark:text-[#F2C96B] hover:underline cursor-pointer"
            >
              <span>View all {products.length} heritage pieces</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {featuredCollection.map((product) => {
              const stockCount = typeof product.stock === 'number' ? product.stock : product.inStock ? 10 : 0;
              const outOfStock = stockCount <= 0;
              return (
              <div
                key={product.id}
                className="group flex flex-col rounded-xl overflow-hidden border border-[#D4A437]/35 bg-[#FBF4E4] dark:bg-[#3A080F] transition-transform duration-200 hover:-translate-y-0.5"
              >
                <button
                  type="button"
                  onClick={() => onOpenProduct(product)}
                  className="text-left cursor-pointer"
                >
                  <HeritageImage
                    src={product.image}
                    alt={product.alt}
                    fallbackTitle={product.name}
                    motif={product.svgMotif}
                    aspectClass="aspect-[4/3]"
                  />
                </button>
                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-1.5">
                    <p className="text-[11px] uppercase tracking-wider text-[#8B0F1F] dark:text-[#F2C96B]">
                      {product.category} · {product.artisanOrigin.split(',')[0]}
                    </p>
                    <button
                      type="button"
                      onClick={() => onOpenProduct(product)}
                      className="text-left font-display text-base font-semibold text-[#2A070C] dark:text-[#FBF4E4] hover:text-[#8B0F1F] dark:hover:text-[#F2C96B] cursor-pointer"
                    >
                      {product.name}
                    </button>
                    <p className="text-sm font-semibold tabular-nums text-[#8B0F1F] dark:text-[#F2C96B]">
                      ₱{product.pricePhp.toLocaleString()}
                    </p>
                  </div>
                  <div className="space-y-2 pt-2 border-t border-[#D4A437]/20">
                    <button
                      type="button"
                      onClick={() => onNavigate('culture', product.cultureSlug)}
                      className="block text-xs text-[#5C3A3F] dark:text-[#F5EBD6]/75 hover:text-[#8B0F1F] dark:hover:text-[#F2C96B] underline cursor-pointer"
                    >
                      Story: {product.cultureLinkLabel}
                    </button>
                    <button
                      type="button"
                      disabled={outOfStock}
                      onClick={() => onQuickAdd(product)}
                      className="w-full py-2.5 rounded-md bg-[#8B0F1F] hover:bg-[#6E0B18] disabled:opacity-50 text-[#FBF4E4] text-xs font-semibold border border-[#D4A437]/50 transition-colors cursor-pointer"
                    >
                      {outOfStock ? 'Sold out' : t.labels.addToBag}
                    </button>
                  </div>
                </div>
              </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 6. NEWSLETTER + FREE MARANAO CULTURE GUIDE LEAD MAGNET */}
      <section className="py-16 sm:py-20 px-4 sm:px-6 velvet-crimson-surface text-[#FBF4E4]">
        <div className="max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs tracking-[0.18em] uppercase text-[#F2C96B]">Weekly Heritage Letter</p>
            <h2 className="font-display text-3xl text-[#FBF4E4] text-balance">
              {t.home.newsletterTitle}
            </h2>
            <p className="text-sm sm:text-base text-[#F5EBD6]/85 leading-relaxed">
              {t.home.newsletterSub}
            </p>
            {newsletterJoined ? (
              <div className="inline-flex items-center gap-2 px-4 py-3 rounded-md bg-[#1E7F74]/30 border border-[#1E7F74] text-sm text-[#FBF4E4]">
                <Check className="w-4 h-4 text-[#F2C96B]" />
                <span>Shukran! You are subscribed to weekly Maranao stories.</span>
              </div>
            ) : (
              <form onSubmit={handleNewsletterSubmit} className="flex flex-col sm:flex-row gap-3 pt-1">
                <label htmlFor="home-newsletter-email" className="sr-only">Email address</label>
                <input
                  id="home-newsletter-email"
                  type="email"
                  required
                  value={newsletterEmail}
                  onChange={(e) => setNewsletterEmail(e.target.value)}
                  placeholder="Enter your email address"
                  className="flex-1 px-4 py-3 rounded-md bg-[#230408] border border-[#D4A437]/50 text-sm text-[#FBF4E4] placeholder:text-[#F5EBD6]/50"
                />
                <button
                  type="submit"
                  disabled={newsletterSaving}
                  className="px-6 py-3 rounded-md bg-[#D4A437] hover:bg-[#F2C96B] disabled:opacity-60 text-[#2A070C] font-semibold text-sm whitespace-nowrap cursor-pointer"
                >
                  {newsletterSaving ? 'Joining...' : 'Subscribe'}
                </button>
              </form>
            )}
          </div>

          <div className="lg:col-span-5 p-6 sm:p-8 rounded-xl bg-[#2B060B] border border-[#D4A437]/45 space-y-4">
            <div className="flex items-center gap-2 text-xs text-[#F2C96B] uppercase tracking-wider">
              <Sparkles className="w-4 h-4" />
              <span>Free Educational Resource</span>
            </div>
            <h3 className="font-display text-xl text-[#FBF4E4]">
              Free Maranao Culture Guide (Printable)
            </h3>
            <p className="text-sm text-[#F5EBD6]/80 leading-relaxed">
              A concise companion covering Lake Lanao geography, royal titles, malong traditions, okir motifs, and pronunciation notes for families and classrooms.
            </p>
            <button
              type="button"
              onClick={handleDownloadGuide}
              className="w-full inline-flex items-center justify-center gap-2 py-3 px-4 rounded-md border border-[#D4A437] text-[#F2C96B] hover:bg-[#8B0F1F] font-semibold text-xs tracking-wide transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Download Culture Guide</span>
            </button>
          </div>
        </div>
      </section>
    </div>
  );
};
