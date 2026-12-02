# Potre Maamor — Firebase, Roles, Maps, Inventory & Chat Setup Guide

Potre Maamor runs on **Firebase Authentication (Email/Password & Google Sign-In)** and **Cloud Firestore** (Spark plan, image URLs only — no Firebase Storage, no paid map APIs, and no Cloud Functions required), with hash-based routing (`HashRouter`) for GitHub Pages.

---

## 1. Enable Firebase Services in Firebase Console

1. Open [Firebase Console](https://console.firebase.google.com/) and select project **`potre-maamor`**.
2. Go to **Authentication -> Sign-in method**:
   - Enable **Email/Password**.
   - Enable **Google** (select a support email and save so `"Continue with Google"` works on Log in and Sign up).
3. Go to **Firestore Database -> Create database** (Production mode recommended).
4. Ensure **Authentication -> Settings -> Authorized domains** includes `localhost` and your GitHub Pages domain (e.g., `<username>.github.io`).

---

## 2. Roles & First Admin Account

- Roles: `"customer"`, `"staff"`, `"admin"`.
- Public **Sign up** (Email/Password or Google) always creates `role: "customer"`.
- To promote your first Admin:
  1. Register an account via header **Log in -> Sign up** (or **Continue with Google**).
  2. In **Firebase Console -> Firestore Database -> `users/{uid}`**, change `role` from `"customer"` to `"admin"` and ensure `active: true`.
  3. Log out and log back in — Admins and active Staff redirect to `#/admin`.
- From **Admin -> Staff & Roles**, Admins can:
  - Create new Staff or Admin accounts (via secondary Firebase Auth instance so the Admin remains signed in, followed by a password reset email).
  - Promote existing customers to Staff or Admin.
  - Assign granular permissions (`dashboard`, `culture`, `gallery`, `shop`, `inventory`, `orders`, `customers`, `messages`, `sales`, `reports`) or apply role presets (`Message Agent`, `Inventory Clerk`, `Content Editor`, `Order Fulfillment`, `Shop Manager`).
  - Deactivate/reactivate Staff accounts (`active: false` signs the staff member out immediately with `"Your account is deactivated."`).

---

## 3. Import Initial Site Content into Firestore

1. Log in as an Admin and open `#/admin`.
2. Click **"Import current site content into Firestore"** in the Dashboard banner.
3. This batch-imports:
   - 6 Shop Categories (`categories`)
   - 10 Culture Hub chapters (`chapters`)
   - 20 Heritage Shop products (`products`, linked via `categoryId` with SKUs, cost price, thresholds, and reorder levels)
   - Gallery (`gallery`), Voices of Lanao (`voices`), Documentary slots (`documentaries`), and 24 Glossary terms (`glossary`)
   - Default site settings (`settings/site`), sample coupon (`coupons/RANAO10`), 2 starter artisan suppliers (`suppliers`), and 2 chat canned replies (`cannedReplies`)

---

## 4. Firestore Collections & Field Reference

- **`users/{uid}`**:
  - `name`, `email`, `phone`, `role` (`"customer" | "staff" | "admin"`), `authProvider` (`"password" | "google"`), `active` (boolean), `permissions` (map of 10 boolean keys), `wishlist` (string[]), `createdAt`, `createdBy`
  - **`address`** (legacy string summary synced from default address for backward compatibility)
  - **`addresses`** (array of up to 5 saved `ShippingAddress` objects): `{ id, recipient, phone, country, region, province, city, barangay, subdivision, street, building, postalCode, landmark, label ("Home" | "Work" | "Other"), lat, lng, fullText, isDefault }`
  - **`defaultAddress`**: copy of the customer's default `ShippingAddress` object (or `null`)
- **`categories/{id}`**: `name`, `slug`, `order`, `active` (boolean)
- **`products/{id}`**: `slug`, `name`, `category`, `categoryId`, `needsCategory` (boolean), `pricePhp`, `salePricePhp`, `image`, `images` (string[]), `svgMotif`, `alt`, `shortLine`, `badge`, `halalCertified`, `artisanOrigin`, `artisanCredit`, `variants` (`[{ label, options, stockByOption? }]`), `culturalStory`, `motifMeaning`, `careInstructions`, `cultureSlug`, `cultureLinkLabel`, `inStock`, `stock`, `sku`, `costPrice`, `lowStockThreshold`, `reorderLevel`, `updatedAt`, `featured`, `published`, `isBundle`
- **`stockMovements/{id}`**: `productId`, `productName`, `variant`, `change` (+/-), `before`, `after`, `reason` (`Restock`, `Damaged`, `Returned`, `Correction`, `Lost`, `Manual sale`, `Order Confirmed`, `Order Cancelled`), `note`, `byUid`, `byName`, `createdAt`
- **`suppliers/{id}`**: `name`, `location`, `contact`, `notes`, `createdAt`
- **`orders/{orderId}`**:
  - `userId`, `customerName`, `email`, `phone`, `items`, `subtotal`, `discount`, `couponCode`, `shippingFee`, `total`, `paymentMethod`, `paymentStatus`, `status`, `stockDeducted` (boolean), `notes`, `internalNotes`, `createdAt`
  - **`shippingAddress`**: structured `ShippingAddress` object (legacy orders may contain a plain `string` — UI views handle both cleanly)
  - **`shippingLocation`**: `{ lat: number, lng: number }` pinned delivery coordinates
- **`conversations/{id}`**: `customerId`, `customerName`, `customerEmail`, `status` (`"unassigned" | "assigned" | "resolved"`), `assignedTo`, `assignedToName`, `assignedToRole`, `createdAt`, `lastMessageAt`, `lastMessageText`, `unreadForStaff`, `unreadForCustomer`, `conversationNumber`, `closedAt`, `resolvedBy`
  - Subcollection **`conversations/{id}/messages/{msgId}`**: `senderId`, `senderName`, `senderRole` (`"customer" | "staff" | "admin" | "system"`), `text`, `createdAt`
  - Subcollection **`conversations/{id}/notes/{noteId}`**: `authorId`, `authorName`, `text`, `createdAt` (Staff/Admin internal notes)
- **`cannedReplies/{id}`**: `title`, `category`, `text`, `createdAt`
- **`chapters/{id}`**, **`gallery/{id}`**, **`voices/{id}`**, **`documentaries/{id}`**, **`glossary/{id}`**
- **`messages/{id}`** (contact form), **`newsletter/{id}`**, **`reviews/{id}`**, **`coupons/{code}`**, **`activity/{id}`** (`actorEmail`, `actorName`, `action`, `target`, `createdAt`), **`settings/site`**

### Firestore Index Notes
All customer, order, product, stock movement, and inbox queries use single-field equality/ordering filters (`where('userId', '==', uid)`, `where('role', '==', 'customer')`, `where('status', '==', 'unassigned')`, `orderBy('lastMessageAt', 'desc')`), so **no extra Firestore composite indexes are required**.

---

## 5. Free Maps & Nominatim Usage Limits

- Interactive address pinning (`#/checkout/address/map`), customer address previews, and admin order/customer map previews use **Leaflet** + **OpenStreetMap** (`https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png`) with `© OpenStreetMap contributors` attribution.
- Geocoding & reverse-geocoding use the public **OpenStreetMap Nominatim** API (`countrycodes=ph`) strictly on user search submit or post-drag pin settlement (**no keystroke autocomplete**) and enforce a **client-side rate limit of at most 1 request per second** in `src/lib/addressUtils.ts`.

---

## 6. Security & Inventory Integrity Notes

- **Checkout & Stock**: Customers never write to `products` or `coupons`. Stock is verified and deducted by Staff/Admin when an order moves from `pending` to `confirmed` (setting `stockDeducted: true`), and restored if a stock-deducted order is `cancelled` (`stockDeducted: false`). Every change writes an audit doc to `stockMovements`.
- **Customer Account Isolation**: Customer writes to `users/{uid}` (profile info, saved `addresses`, `defaultAddress`, `wishlist`, `authProvider`) never include privileged keys (`role`, `active`, `permissions`).
- **Password Privacy**: Passwords are never stored in Firestore or exposed to admins; admins can trigger `sendPasswordResetEmail` for Email/Password accounts.
- **Inventory Field Scoping**: Inventory adjustments and order stock updates only modify `(stock, variants, lowStockThreshold, sku, costPrice, reorderLevel, updatedAt)` on `products`.
- **Category Deletion Safety**: Deleting a category never deletes products; affected products are batch-updated to `categoryId: ""`, `category: "N/A"`, `needsCategory: true` and hidden from the public storefront until reassigned.
