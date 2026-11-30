import React, { useMemo, useState } from 'react';
import { ExternalLink, Film, X } from 'lucide-react';
import { useData } from '../contexts/DataContext';
import { GalleryItem, PageRoute } from '../types/heritage';
import { HeritageImage } from '../components/HeritageImage';
import { OkirHeaderDivider } from '../components/OkirOrnaments';

interface GalleryPageProps {
  onNavigate: (page: PageRoute, slug?: string) => void;
}

function isSafeHttpUrl(url?: string): boolean {
  if (!url) return false;
  return /^https?:\/\//i.test(url.trim());
}

export const GalleryPage: React.FC<GalleryPageProps> = ({ onNavigate }) => {
  const { gallery, voices, documentaries } = useData();
  const [filter, setFilter] = useState<'All' | GalleryItem['category']>('All');
  const [lightboxItem, setLightboxItem] = useState<GalleryItem | null>(null);

  const categories: Array<'All' | GalleryItem['category']> = [
    'All',
    'Clothing',
    'Okir',
    'Architecture',
    'People',
    'Events',
  ];

  const filteredItems = useMemo(() => {
    if (filter === 'All') return gallery;
    return gallery.filter((item) => item.category === filter);
  }, [filter, gallery]);

  return (
    <div className="bg-[#FBF4E4] dark:bg-[#230408] min-h-screen">
      {/* Header */}
      <section className="bg-[#4A0A12] text-[#FBF4E4] px-4 sm:px-6 py-12 border-b border-[#D4A437]/30">
        <div className="max-w-7xl mx-auto space-y-3">
          <p className="text-xs tracking-[0.18em] uppercase text-[#F2C96B]">Visual Archive &amp; Oral History</p>
          <h1 className="font-display text-3xl sm:text-5xl text-[#FBF4E4]">Gallery &amp; Stories of Lanao</h1>
          <p className="text-sm sm:text-base text-[#F5EBD6]/80 max-w-2xl">
            Every photograph and visual plate is accompanied by provenance notes honoring Maranao weavers, woodcarvers, elders, and communities.
          </p>
        </div>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-20">
        {/* 1. GALLERY GRID + FILTERS */}
        <section className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap gap-2" role="tablist" aria-label="Gallery category filters">
              {categories.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={filter === cat}
                  onClick={() => setFilter(cat)}
                  className={`px-4 py-2 rounded-md text-xs font-semibold cursor-pointer transition-colors ${
                    filter === cat
                      ? 'bg-[#8B0F1F] text-[#FBF4E4]'
                      : 'bg-[#F5EBD6] dark:bg-[#3A080F] text-[#2A070C] dark:text-[#F5EBD6] border border-[#D4A437]/30'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
            <span className="text-xs text-[#5C3A3F] dark:text-[#F5EBD6]/70 tabular-nums">
              Showing {filteredItems.length} plates
            </span>
          </div>

          <div className="columns-1 sm:columns-2 lg:columns-3 gap-6 space-y-6">
            {filteredItems.map((item) => (
              <figure
                key={item.id}
                onClick={() => setLightboxItem(item)}
                className="break-inside-avoid group rounded-xl overflow-hidden border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] cursor-pointer transition-transform hover:-translate-y-0.5"
              >
                <HeritageImage
                  src={item.image}
                  alt={item.alt}
                  fallbackTitle={item.title}
                  motif={item.svgVisual}
                  aspectClass="aspect-[4/3]"
                />
                <figcaption className="p-5 space-y-1.5">
                  <p className="text-[11px] uppercase tracking-wider text-[#8B0F1F] dark:text-[#F2C96B] font-semibold">
                    {item.category}
                  </p>
                  <h2 className="font-display text-lg text-[#2A070C] dark:text-[#FBF4E4]">
                    {item.title}
                  </h2>
                  <p className="text-xs text-[#5C3A3F] dark:text-[#F5EBD6]/80 leading-relaxed">
                    {item.caption}
                  </p>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>

        <OkirHeaderDivider />

        {/* 2. DOCUMENTARY & VIDEO SHOWCASE PLACEHOLDERS */}
        <section className="space-y-6">
          <div>
            <p className="text-xs uppercase tracking-widest text-[#8B0F1F] dark:text-[#F2C96B] font-semibold">
              Documentary Reel Archive
            </p>
            <h2 className="font-display text-3xl text-[#2A070C] dark:text-[#FBF4E4] mt-1">
              Field Films &amp; Cultural Recordings
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {documentaries.map((doc) => (
              <div
                key={doc.id || doc.title}
                className="rounded-xl border border-[#D4A437]/40 bg-[#4A0A12] text-[#FBF4E4] p-6 flex flex-col justify-between space-y-5"
              >
                <div className="space-y-3">
                  <div className="aspect-video rounded-lg bg-[#230408] border border-[#D4A437]/30 flex flex-col items-center justify-center p-4 text-center">
                    <Film className="w-8 h-8 text-[#F2C96B] mb-2" />
                    <span className="text-xs text-[#F2C96B] font-semibold">{doc.duration}</span>
                    {isSafeHttpUrl(doc.embedUrl) ? (
                      <a
                        href={doc.embedUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-2 inline-flex items-center gap-1 text-xs underline text-[#FBF4E4] hover:text-[#F2C96B]"
                      >
                        <span>Watch Reel</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : (
                      <span className="text-[11px] text-[#F5EBD6]/65 mt-1">Documentary video embed slot</span>
                    )}
                  </div>
                  <h3 className="font-display text-xl text-[#FBF4E4]">{doc.title}</h3>
                  <p className="text-sm text-[#F5EBD6]/80 leading-relaxed">{doc.topic}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('culture', doc.slug)}
                  className="text-left text-xs font-semibold text-[#F2C96B] hover:underline cursor-pointer"
                >
                  Read accompanying Culture Hub essay
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* 3. VOICES OF LANAO */}
        <section className="space-y-6">
          <div>
            <p className="text-xs uppercase tracking-widest text-[#8B0F1F] dark:text-[#F2C96B] font-semibold">
              Voices of Lanao
            </p>
            <h2 className="font-display text-3xl text-[#2A070C] dark:text-[#FBF4E4] mt-1">
              Conversations with Weavers, Carvers &amp; Elders
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {voices.map((voice) => (
              <article
                key={voice.id}
                className="p-6 sm:p-8 rounded-xl border border-[#D4A437]/40 bg-[#F5EBD6] dark:bg-[#33060C] space-y-4"
              >
                <div className="text-xs text-[#8B0F1F] dark:text-[#F2C96B] font-semibold">
                  {voice.community} · {voice.role}
                </div>
                <h3 className="font-display text-2xl text-[#2A070C] dark:text-[#FBF4E4]">{voice.name}</h3>
                <blockquote className="py-3 border-y border-[#D4A437]/30 font-editorial italic text-xl text-[#8B0F1F] dark:text-[#F2C96B]">
                  &ldquo;{voice.quote}&rdquo;
                </blockquote>
                <p className="text-sm text-[#3D1218]/90 dark:text-[#F5EBD6]/85 leading-relaxed">
                  {voice.excerpt}
                </p>
              </article>
            ))}
          </div>
        </section>
      </div>

      {/* Cultural Lightbox Modal */}
      {lightboxItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
          role="dialog"
          aria-modal="true"
          aria-label={lightboxItem.title}
        >
          <div className="max-w-3xl w-full rounded-xl overflow-hidden bg-[#2B060B] text-[#FBF4E4] border border-[#D4A437]/50 shadow-2xl">
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#D4A437]/25">
              <span className="text-xs uppercase tracking-widest text-[#F2C96B]">
                {lightboxItem.category} · {lightboxItem.provenance}
              </span>
              <button
                type="button"
                onClick={() => setLightboxItem(null)}
                aria-label="Close lightbox"
                className="p-1.5 rounded hover:bg-[#8B0F1F] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <HeritageImage
              src={lightboxItem.image}
              alt={lightboxItem.alt}
              fallbackTitle={lightboxItem.title}
              motif={lightboxItem.svgVisual}
              aspectClass="aspect-[16/10]"
            />
            <div className="p-6 space-y-2">
              <h3 className="font-display text-2xl text-[#F2C96B]">{lightboxItem.title}</h3>
              <p className="text-sm text-[#F5EBD6]/90 leading-relaxed">{lightboxItem.caption}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
