import React, { useEffect, useState } from 'react';
import { addDoc, collection } from 'firebase/firestore';
import { ArrowRight, Check, ChevronRight, Volume2 } from 'lucide-react';
import { db } from '../firebase';
import { useData } from '../contexts/DataContext';
import { useToast } from '../contexts/ToastContext';
import { trackEvent } from '../lib/analytics';
import { CultureArticle, PageRoute, Product } from '../types/heritage';
import { HeritageImage } from '../components/HeritageImage';
import {
  DarangenPassageReader,
  HistoricalTimelineInteractive,
  KulintangStudioInteractive,
  MalongWearingGuide,
  OkirPatternExplorer,
  ToroganCutawayInteractive,
} from '../components/CultureInteractives';
import { OkirHeaderDivider } from '../components/OkirOrnaments';

interface CultureHubPageProps {
  selectedSlug?: string;
  onSelectSlug: (slug: string) => void;
  onNavigate: (page: PageRoute, slug?: string) => void;
  onOpenProduct: (product: Product) => void;
}

export const CultureHubPage: React.FC<CultureHubPageProps> = ({
  selectedSlug,
  onSelectSlug,
  onNavigate,
  onOpenProduct,
}) => {
  const { chapters, products } = useData();
  const { showToast } = useToast();

  const activeArticle: CultureArticle =
    chapters.find((a) => a.slug === selectedSlug) || chapters[0];

  const [showScrollPrompt, setShowScrollPrompt] = useState(false);
  const [promptDismissed, setPromptDismissed] = useState(false);
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [subscribing, setSubscribing] = useState(false);

  useEffect(() => {
    if (!activeArticle) return;
    trackEvent('story_read', { slug: activeArticle.slug, title: activeArticle.title });
    setShowScrollPrompt(false);
  }, [activeArticle?.slug, activeArticle?.title]);

  useEffect(() => {
    const onScroll = () => {
      const scrolled = window.scrollY;
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight > 200 && scrolled / docHeight >= 0.6) {
        setShowScrollPrompt(true);
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  if (!activeArticle) return null;

  const relatedProducts = products.filter((p) =>
    activeArticle.relatedProductIds.includes(p.id)
  );

  const speakWord = (word: string) => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(word);
      utter.rate = 0.85;
      window.speechSynthesis.speak(utter);
    }
  };

  const renderInteractive = () => {
    switch (activeArticle.interactiveType) {
      case 'timeline':
        return <HistoricalTimelineInteractive />;
      case 'malong-guide':
        return <MalongWearingGuide />;
      case 'okir-explorer':
        return <OkirPatternExplorer />;
      case 'torogan-cutaway':
        return <ToroganCutawayInteractive />;
      case 'kulintang-studio':
        return <KulintangStudioInteractive />;
      case 'darangen-reader':
        return <DarangenPassageReader />;
      default:
        return null;
    }
  };

  return (
    <div className="bg-[#FBF4E4] dark:bg-[#230408] min-h-screen">
      {/* Chapter Ribbon Header */}
      <div className="bg-[#4A0A12] text-[#FBF4E4] border-b border-[#D4A437]/30 px-4 sm:px-6 py-8">
        <div className="max-w-7xl mx-auto">
          <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs text-[#F5EBD6]/75 mb-4">
            <button type="button" onClick={() => onNavigate('home')} className="hover:text-[#F2C96B] cursor-pointer">
              Home
            </button>
            <ChevronRight className="w-3.5 h-3.5" />
            <span>Culture Hub</span>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-[#F2C96B] truncate">{activeArticle.category}</span>
          </nav>

          <h1 className="font-display text-3xl sm:text-4xl text-[#FBF4E4]">The Maranao Culture Hub</h1>
          <p className="text-sm sm:text-base text-[#F5EBD6]/80 mt-2 max-w-2xl">
            Ten curated chapters exploring Lake Lanao history, Islamic faith, royal lineage, textiles, okir art, and living resilience.
          </p>

          {/* Chapter Selector Pills */}
          <div className="mt-6 flex items-center gap-2 overflow-x-auto pb-2" role="tablist" aria-label="Culture Hub chapters">
            {chapters.map((article) => {
              const isSelected = article.slug === activeArticle.slug;
              return (
                <button
                  key={article.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onSelectSlug(article.slug)}
                  className={`px-3.5 py-2 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#D4A437] text-[#2A070C] font-semibold'
                      : 'bg-[#2B060B] text-[#F5EBD6]/85 border border-[#D4A437]/30 hover:border-[#D4A437]'
                  }`}
                >
                  {article.chapterNumber}. {article.category}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Editorial Article Canvas */}
      <article className="max-w-5xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
        <header className="space-y-4 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#8B0F1F] dark:text-[#F2C96B] uppercase tracking-widest font-semibold">
            <span>Chapter {activeArticle.chapterNumber}</span>
            <span aria-hidden="true">·</span>
            <span>{activeArticle.category}</span>
            <span aria-hidden="true">·</span>
            <span>{activeArticle.readTime}</span>
          </div>
          <h2 className="font-display text-3xl sm:text-5xl text-[#2A070C] dark:text-[#FBF4E4] leading-tight text-balance">
            {activeArticle.title}
          </h2>
          <p className="font-editorial italic text-xl sm:text-2xl text-[#5C3A3F] dark:text-[#F5EBD6]/85">
            {activeArticle.subtitle}
          </p>
        </header>

        <figure className="my-8">
          <HeritageImage
            src={activeArticle.heroImage}
            alt={activeArticle.heroAlt}
            fallbackTitle={activeArticle.title}
            aspectClass="aspect-[16/9]"
            className="rounded-xl border border-[#D4A437]/35"
          />
          <figcaption className="text-xs font-editorial italic text-[#5C3A3F] dark:text-[#F5EBD6]/75 mt-2.5">
            {activeArticle.heroCaption || activeArticle.heroAlt}
          </figcaption>
        </figure>

        {/* Two-Column Asymmetric Layout: Main Prose + Margin Notes */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 mt-10">
          <div className="lg:col-span-8 space-y-6">
            {activeArticle.paragraphs.map((para, idx) => (
              <p
                key={idx}
                className={`text-base sm:text-[17px] leading-[1.8] text-[#2A070C]/90 dark:text-[#F5EBD6]/90 ${
                  idx === 0
                    ? 'first-letter:text-5xl first-letter:font-display first-letter:font-bold first-letter:text-[#8B0F1F] dark:first-letter:text-[#F2C96B] first-letter:float-left first-letter:mr-3 first-letter:mt-1'
                    : ''
                }`}
              >
                {para}
              </p>
            ))}

            {/* Pull Quote */}
            <blockquote className="my-8 py-6 border-y border-[#D4A437]/45 text-center px-4">
              <p className="font-editorial italic text-2xl sm:text-3xl text-[#8B0F1F] dark:text-[#F2C96B] leading-snug">
                &ldquo;{activeArticle.pullQuote.text}&rdquo;
              </p>
              <footer className="text-xs uppercase tracking-widest text-[#5C3A3F] dark:text-[#F5EBD6]/70 mt-3">
                — {activeArticle.pullQuote.attribution}
              </footer>
            </blockquote>

            {/* Interactive Module */}
            {renderInteractive()}
          </div>

          {/* Right Curatorial Margin Sidebar */}
          <aside className="lg:col-span-4 space-y-6">
            {/* Did You Know? Card */}
            <div className="p-6 rounded-xl border border-[#D4A437]/45 bg-[#F5EBD6] dark:bg-[#3A080F] space-y-2.5">
              <p className="text-xs uppercase tracking-widest font-semibold text-[#8B0F1F] dark:text-[#F2C96B]">
                {activeArticle.didYouKnow.title}
              </p>
              <p className="text-sm text-[#2A070C]/90 dark:text-[#F5EBD6]/85 leading-relaxed">
                {activeArticle.didYouKnow.fact}
              </p>
            </div>

            {/* Inline Maranao Glossary Terms with Pronunciation */}
            <div className="p-6 rounded-xl border border-[#D4A437]/40 bg-[#FBF4E4] dark:bg-[#2B060B] space-y-4">
              <h3 className="font-display text-base text-[#8B0F1F] dark:text-[#F2C96B]">
                Maranao Terms in This Chapter
              </h3>
              <dl className="divide-y divide-[#D4A437]/25 space-y-3">
                {activeArticle.inlineTerms.map((item) => (
                  <div key={item.term} className="pt-3 first:pt-0">
                    <div className="flex items-center justify-between gap-2">
                      <dt className="font-display text-sm font-semibold">{item.term}</dt>
                      <button
                        type="button"
                        onClick={() => speakWord(item.term)}
                        aria-label={`Hear pronunciation of ${item.term}`}
                        className="inline-flex items-center gap-1 text-[11px] text-[#8B0F1F] dark:text-[#F2C96B] hover:underline cursor-pointer"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>{item.pronunciation}</span>
                      </button>
                    </div>
                    <dd className="text-xs text-[#5C3A3F] dark:text-[#F5EBD6]/75 mt-1 leading-relaxed">
                      {item.meaning}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div className="p-4 rounded-lg border border-[#D4A437]/25 text-xs text-[#5C3A3F] dark:text-[#F5EBD6]/70 leading-relaxed">
              <strong>Editorial Verification Note:</strong> {activeArticle.verificationNote}
            </div>
          </aside>
        </div>

        <OkirHeaderDivider className="my-14" />

        {/* Story-to-Product Bridge: Bring This Heritage Home */}
        <section aria-labelledby="bridge-heading" className="space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div>
              <p className="text-xs uppercase tracking-widest text-[#8B0F1F] dark:text-[#F2C96B] font-semibold">
                Story-to-Craft Connection
              </p>
              <h3 id="bridge-heading" className="font-display text-2xl sm:text-3xl text-[#2A070C] dark:text-[#FBF4E4]">
                Bring This Heritage Home
              </h3>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('shop')}
              className="text-xs font-semibold text-[#8B0F1F] dark:text-[#F2C96B] hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>Browse full Heritage Shop</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {relatedProducts.map((product) => (
              <div
                key={product.id}
                onClick={() => onOpenProduct(product)}
                className="group rounded-xl overflow-hidden border border-[#D4A437]/35 bg-[#F5EBD6] dark:bg-[#3A080F] cursor-pointer hover:-translate-y-0.5 transition-transform"
              >
                <HeritageImage
                  src={product.image}
                  alt={product.alt}
                  fallbackTitle={product.name}
                  motif={product.svgMotif}
                  aspectClass="aspect-[4/3]"
                />
                <div className="p-5 space-y-1.5">
                  <p className="text-[11px] uppercase tracking-wider text-[#8B0F1F] dark:text-[#F2C96B]">
                    {product.artisanOrigin}
                  </p>
                  <h4 className="font-display text-base font-semibold">{product.name}</h4>
                  <p className="text-xs text-[#5C3A3F] dark:text-[#F5EBD6]/75 line-clamp-2">
                    {product.shortLine}
                  </p>
                  <p className="text-sm font-semibold tabular-nums text-[#8B0F1F] dark:text-[#F2C96B] pt-1">
                    ₱{product.pricePhp.toLocaleString()}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Next / Previous Chapter Navigation */}
        <div className="mt-14 pt-8 border-t border-[#D4A437]/30 flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => {
              const cur = chapters.findIndex((a) => a.slug === activeArticle.slug);
              const prev = chapters[(cur - 1 + chapters.length) % chapters.length];
              if (prev) onSelectSlug(prev.slug);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="px-4 py-2.5 rounded-md border border-[#D4A437]/50 text-xs font-semibold hover:bg-[#8B0F1F]/10 cursor-pointer"
          >
            Previous Chapter
          </button>
          <button
            type="button"
            onClick={() => {
              const cur = chapters.findIndex((a) => a.slug === activeArticle.slug);
              const next = chapters[(cur + 1) % chapters.length];
              if (next) onSelectSlug(next.slug);
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="px-4 py-2.5 rounded-md bg-[#8B0F1F] text-[#FBF4E4] text-xs font-semibold border border-[#D4A437]/60 cursor-pointer"
          >
            Next Chapter
          </button>
        </div>
      </article>

      {/* Gentle 60%-Scroll Newsletter Prompt (Article Pages Only, Never Exit-Intent) */}
      {showScrollPrompt && !promptDismissed && (
        <div className="max-w-3xl mx-auto px-4 pb-12">
          <div className="p-6 rounded-xl border border-[#D4A437]/50 bg-[#4A0A12] text-[#FBF4E4] flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-lg">
            <div className="space-y-1">
              <p className="font-display text-base text-[#F2C96B]">Enjoying this Maranao story?</p>
              <p className="text-xs text-[#F5EBD6]/80">Receive one thoughtfully researched heritage letter every week.</p>
            </div>
            {subscribed ? (
              <span className="inline-flex items-center gap-1.5 text-xs text-[#F2C96B] font-semibold">
                <Check className="w-4 h-4" /> Subscribed
              </span>
            ) : (
              <form
                onSubmit={async (e) => {
                  e.preventDefault();
                  const clean = email.trim();
                  if (!clean) return;
                  setSubscribing(true);
                  try {
                    await addDoc(collection(db, 'newsletter'), {
                      email: clean,
                      source: `culture:${activeArticle.slug}`,
                      createdAt: new Date().toISOString(),
                    });
                    trackEvent('newsletter_signup', { location: 'article_scroll_60' });
                    setSubscribed(true);
                    showToast('Shukran! Weekly heritage letter confirmed.', 'success');
                  } catch {
                    showToast('Unable to subscribe right now.', 'error');
                  } finally {
                    setSubscribing(false);
                  }
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email address"
                  aria-label="Email address for weekly story"
                  className="px-3 py-2 rounded bg-[#230408] border border-[#D4A437]/45 text-xs text-[#FBF4E4]"
                />
                <button
                  type="submit"
                  disabled={subscribing}
                  className="px-3.5 py-2 rounded bg-[#D4A437] text-[#2A070C] text-xs font-semibold cursor-pointer whitespace-nowrap"
                >
                  {subscribing ? '...' : 'Join'}
                </button>
                <button
                  type="button"
                  onClick={() => setPromptDismissed(true)}
                  className="text-xs text-[#F5EBD6]/60 hover:text-[#FBF4E4] px-1.5 cursor-pointer"
                >
                  Dismiss
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
