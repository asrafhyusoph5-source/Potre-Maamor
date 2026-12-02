export type LanguageCode = 'en' | 'fil' | 'mrw';

export type PageRoute =
  | 'home'
  | 'culture'
  | 'learn'
  | 'gallery'
  | 'shop'
  | 'about'
  | 'contact'
  | 'legal'
  | 'account'
  | 'orders'
  | 'wishlist'
  | 'checkout'
  | 'admin';

export type ProductCategory =
  | 'Clothing'
  | 'Arts'
  | 'Perfume & Attar'
  | 'Handmade Soap'
  | 'Home Decor'
  | 'Gifts & Bundles';

export interface ShopCategory {
  id: string;
  name: string;
  slug: string;
  order: number;
  active: boolean;
}

export interface InlineGlossaryHint {
  term: string;
  pronunciation: string;
  meaning: string;
}

export interface CultureArticle {
  id: string;
  slug: string;
  chapterNumber: string;
  order?: number;
  title: string;
  subtitle: string;
  category: string;
  readTime: string;
  heroImage: string;
  heroCaption?: string;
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
  published?: boolean;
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
  stockByOption?: Record<string, number>;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  category: ProductCategory | string;
  categoryId?: string;
  needsCategory?: boolean;
  pricePhp: number;
  salePricePhp?: number | null;
  image: string;
  images?: string[];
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
  stock?: number;
  sku?: string;
  costPrice?: number;
  lowStockThreshold?: number;
  reorderLevel?: number;
  updatedAt?: string;
  featured?: boolean;
  published?: boolean;
  isBundle?: boolean;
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
  featured?: boolean;
  order?: number;
}

export interface VoiceStory {
  id: string;
  name: string;
  role: string;
  community: string;
  quote: string;
  excerpt: string;
  image?: string;
  order?: number;
}

export interface DocumentarySlot {
  id: string;
  title: string;
  duration: string;
  topic: string;
  slug: string;
  embedUrl?: string;
  order?: number;
}

export interface CartItem {
  product: Product;
  selectedVariants: Record<string, string>;
  quantity: number;
}

export type UserRole = 'customer' | 'staff' | 'admin';

export type StaffPermissionKey =
  | 'dashboard'
  | 'culture'
  | 'gallery'
  | 'shop'
  | 'inventory'
  | 'orders'
  | 'customers'
  | 'messages'
  | 'sales'
  | 'reports';

export type StaffPermissions = Partial<Record<StaffPermissionKey, boolean>>;

export type AuthProviderType = 'password' | 'google';

export type AddressLabel = 'Home' | 'Work' | 'Other';

export interface ShippingLocation {
  lat: number;
  lng: number;
}

export interface ShippingAddress {
  id: string;
  recipient: string;
  phone: string;
  country: string;
  region: string;
  province: string;
  city: string;
  barangay: string;
  subdivision?: string;
  street: string;
  building: string;
  postalCode: string;
  landmark?: string;
  label: AddressLabel;
  lat: number;
  lng: number;
  fullText: string;
  isDefault: boolean;
}

export interface UserProfile {
  uid: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  authProvider?: AuthProviderType;
  active?: boolean;
  permissions?: StaffPermissions;
  address: string;
  addresses?: ShippingAddress[];
  defaultAddress?: ShippingAddress | null;
  wishlist: string[];
  createdAt: string;
  createdBy?: string;
}

export type OrderStatus =
  | 'pending'
  | 'confirmed'
  | 'packed'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export type OrderPaymentMethod = 'COD' | 'GCash (manual)' | 'Bank Transfer';

export interface OrderItem {
  productId: string;
  name: string;
  price: number;
  qty: number;
  variant: string;
  image: string;
  category?: string;
}

export interface OrderRecord {
  id: string;
  userId: string;
  customerName: string;
  email: string;
  phone: string;
  shippingAddress: string | ShippingAddress;
  shippingLocation?: ShippingLocation | null;
  items: OrderItem[];
  subtotal: number;
  discount?: number;
  couponCode?: string;
  shippingFee: number;
  total: number;
  paymentMethod: OrderPaymentMethod;
  paymentStatus: 'unpaid' | 'paid';
  status: OrderStatus;
  stockDeducted?: boolean;
  notes?: string;
  internalNotes?: string;
  createdAt: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  organization?: string;
  type: 'general' | 'school';
  message: string;
  read: boolean;
  createdAt: string;
}

export interface NewsletterSubscriber {
  id: string;
  email: string;
  source?: string;
  createdAt: string;
}

export interface ProductReview {
  id: string;
  productId: string;
  productName: string;
  userId: string;
  userName: string;
  rating: number;
  comment: string;
  approved: boolean;
  createdAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  type: 'percent' | 'fixed';
  value: number;
  expiry: string;
  active: boolean;
}

export interface ActivityLog {
  id: string;
  actorEmail: string;
  actorName?: string;
  action: string;
  target: string;
  createdAt: string;
}

export interface SiteSettings {
  announcementText: string;
  freeShippingThreshold: number;
  shippingFee: number;
  heroHeadline: string;
  heroSubtext: string;
  heroImageUrl: string;
  aboutStoryTitle: string;
  aboutStoryBody: string;
  contactEmail: string;
  contactPhone: string;
  whatsappUrl: string;
  messengerUrl: string;
  instagramUrl: string;
  facebookUrl: string;
  gcashInstructions: string;
  bankInstructions: string;
  returnPolicyText: string;
  maintenanceMode: boolean;
}

export type ConversationStatus = 'unassigned' | 'assigned' | 'resolved';

export interface Conversation {
  id: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  status: ConversationStatus;
  assignedTo: string | null;
  assignedToName: string | null;
  assignedToRole: UserRole | null;
  createdAt: string;
  lastMessageAt: string;
  lastMessageText: string;
  unreadForStaff: number;
  unreadForCustomer: number;
  conversationNumber: number;
  closedAt?: string;
  resolvedBy?: string;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole | 'system';
  text: string;
  createdAt: string;
}

export interface ConversationNote {
  id: string;
  authorId: string;
  authorName: string;
  text: string;
  createdAt: string;
}

export interface CannedReply {
  id: string;
  title: string;
  text: string;
  category?: string;
  createdAt: string;
}

export type StockMovementReason =
  | 'Restock'
  | 'Damaged'
  | 'Returned'
  | 'Correction'
  | 'Lost'
  | 'Manual sale'
  | 'Order Confirmed'
  | 'Order Cancelled';

export interface StockMovement {
  id: string;
  productId: string;
  productName: string;
  variant: string;
  change: number;
  before: number;
  after: number;
  reason: StockMovementReason | string;
  note: string;
  byUid: string;
  byName: string;
  createdAt: string;
}

export interface Supplier {
  id: string;
  name: string;
  location: string;
  contact: string;
  notes: string;
  createdAt: string;
}
