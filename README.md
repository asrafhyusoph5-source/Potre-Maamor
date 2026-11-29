# Potre Maamor — Maranao Cultural Heritage & Artisan Platform

**"Wear the Heritage. Know the Story."**

Potre Maamor is a culture-first editorial platform and fair-trade heritage atelier dedicated to helping visitors learn, appreciate, and preserve Maranao culture of Lake Lanao (*Ranao*), while gently connecting patrons to authentic, story-driven Maranao artisan pieces.

---

## 1. Architecture & Sitemap

- **Home (`home`)**: Full-screen royal crimson palace hero, interactive Lake Lanao *Pat a Pangampong* map, cultural highlights carousel, featured story of the month, interactive Symbol of the Day (*Sarimanok*, *Malong*, *Okir*), 4-item Heritage Collection strip, weekly newsletter, and printable Culture Guide download.
- **Culture Hub (`culture`)**: 10 editorial chapters (*History & Origins*, *Royalty & Potre*, *Traditional Clothing*, *Okir Arts*, *Torogan Architecture*, *Music & Dance*, *Darangen Literature*, *Food & Hospitality*, *Faith & Values*, *Living Culture Today*) featuring interactive modules (Timeline, How to Wear a Malong, Okir Pattern Explorer, Torogan Cutaway, Web Audio Kulintang Studio, Bilingual Darangen Reader), inline pronunciation hints, and `"Bring This Heritage Home"` product bridges.
- **Learn (`learn`)**: Searchable 24-term A–Z Maranao Glossary with spoken pronunciation cues, 8-question interactive Quiz with copyable result card, 3 downloadable Educator Lesson Plans, and curated Reading List.
- **Gallery & Stories (`gallery`)**: Filterable masonry gallery with cultural lightbox, documentary film archive cards, and *Voices of Lanao* artisan/elder interviews.
- **The Heritage Shop (`shop`)**: 20 sample products in PHP across 6 categories (*Clothing*, *Arts*, *Perfume & Attar*, *Handmade Soap*, *Home Decor*, *Gifts & Bundles*), search/sort/wishlist, Product Detail Modal (*The Story Behind This* + *Care & Provenance*), and slide-over Cart Drawer with Guest Checkout ready for GCash/PayMongo/Maya/Stripe integration.
- **About (`about`)**, **Contact & School Visits (`contact`)**, and **Legal & Cultural-Use Policy (`legal`)**.

---

## 2. Design System & Component Inventory

### Color Tokens (`src/index.css`)
- **Royal Crimson**: `#8B0F1F` (primary CTA & accents)
- **Deep Maroon**: `#4A0A12` / `#230408` (velvet palace sections & dark mode canvas)
- **Antique Gold**: `#D4A437` & **Warm Candlelight Gold**: `#F2C96B` (borders, highlights, gold-foil headings)
- **Ivory Cream**: `#FBF4E4` & `#F5EBD6` (warm editorial light surfaces)
- **Landap Band Accents**: Teal `#1E7F74`, Royal Purple `#6B3FA0`, Pearl White `#F5F1EA`

### Typography
- Display headings: `Cinzel`
- Editorial pull quotes: `Cormorant Garamond`
- Body & UI prose: `Plus Jakarta Sans`

### Key Components
- `src/components/LayoutShell.tsx` — Slim non-sticky utility strip (EN/FIL/MRW toggle, Ivory/Royal Dark toggle), 3-zone sticky header, Landap footer.
- `src/components/OkirOrnaments.tsx` — SVG Landap bands, Okir dividers/corners, Sarimanok, Pako Rabong, Naga, and interactive Lake Lanao map.
- `src/components/CultureInteractives.tsx` — Timeline, Malong Draping Guide, Okir Explorer, Torogan Cutaway, Web Audio Kulintang, Darangen Reader.
- `src/components/CartDrawer.tsx` & `src/components/ProductDetailModal.tsx` — Bag, variant selection, story tabs, and guest checkout.

---

## 3. Setup, Development & Deployment

```bash
npm install
npm run dev      # Runs Vite dev server on http://localhost:3000
npm run lint     # TypeScript check (tsc --noEmit)
npm run build    # Production bundle output to dist/
```

---

## 4. How to Edit Content

All cultural copy, glossary entries, products, and quiz items live in typed files inside `src/data/`:
- **Culture Articles (10 chapters)**: `src/data/articles.ts`
- **Maranao Glossary (24 terms)**: `src/data/glossary.ts`
- **Heritage Shop Catalog (20 products)**: `src/data/products.ts`
- **Quiz Questions, Gallery, Voices & Lesson Plans**: `src/data/quizAndGallery.ts`
- **Multilingual Strings (EN / FIL / MRW)**: `src/lib/i18n.ts`

Review `/docs/content-review-checklist.md` before publishing updates to ensure historical and cultural verification with Maranao elders and scholars.
