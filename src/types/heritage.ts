export type LanguageCode = 'en' | 'fil' | 'mrw';

export type PageRoute =
  | 'home'
  | 'culture'
  | 'learn'
  | 'gallery'
  | 'shop'
  | 'about'
  | 'contact'
  | 'legal';

export type ProductCategory =
  | 'Clothing'
  | 'Arts'
  | 'Perfume & Attar'
  | 'Handmade Soap'
  | 'Home Decor'
  | 'Gifts & Bundles';

export interface InlineGlossaryHint {
  term: string;
  pronunciation: string;
  meaning: string;
}

export interface CultureArticle {
  id: string;
  slug: string;
  chapterNumber: string;
  title: string;
  subtitle: string;
  category: string;
  readTime: string;
  heroImage: string;
  heroAlt: string;
  summary: string;
  paragraphs: string[];
  pullQuote: {
    text: string;
    attribution: string;
  };
  didYouKnow: {
    title: string;
    fact: string;
  };
  inlineTerms: InlineGlossaryHint[];
  relatedProductIds: string[];
  interactiveType?:
    | 'timeline'
    | 'malong-guide'
    | 'okir-explorer'
    | 'torogan-cutaway'
    | 'kulintang-studio'
    | 'darangen-reader';
  verificationNote: string;
}

export interface GlossaryTerm {
  id: string;
  term: string;
  pronunciation: string;
  category: 'Royalty & Society' | 'Art & Textiles' | 'Architecture & Music' | 'Faith & Values' | 'Culinary & Life';
  definition: string;
  culturalContext: string;
}

export interface ProductVariant {
  label: string;
  options: string[];
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: ProductCategory;
  pricePhp: number;
  image: string;
  svgMotif: 'malong' | 'sarimanok' | 'okir' | 'torogan' | 'attar' | 'kulintang' | 'soap' | 'bundle';
  alt: string;
  shortLine: string;
  badge?: string;
  halalCertified?: boolean;
  artisanOrigin: string;
  artisanCredit: string;
  variants: ProductVariant[];
  culturalStory: string;
  motifMeaning: string;
  careInstructions: string;
  cultureSlug: string;
  cultureLinkLabel: string;
  inStock: boolean;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  relatedSlug: string;
}

export interface GalleryItem {
  id: string;
  title: string;
  category: 'Clothing' | 'Okir' | 'Architecture' | 'People' | 'Events';
  image?: string;
  svgVisual?: 'sarimanok' | 'naga' | 'pako-rabong' | 'landap-loom' | 'lake-lanao' | 'darangen-scroll';
  alt: string;
  caption: string;
  provenance: string;
}

export interface VoiceStory {
  id: string;
  name: string;
  role: string;
  community: string;
  quote: string;
  excerpt: string;
}

export interface CartItem {
  product: Product;
  selectedVariants: Record<string, string>;
  quantity: number;
}
