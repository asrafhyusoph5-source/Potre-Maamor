# Potre Maamor — Firebase, Roles, Inventory & Chat Setup Guide

Potre Maamor runs on **Firebase Authentication (Email/Password)** and **Cloud Firestore** (Spark plan, image URLs only — no Firebase Storage or Cloud Functions required), with hash-based routing (`HashRouter`) for GitHub Pages.

---

## 1. Enable Firebase Services in Firebase Console

1. Open [Firebase Console](https://console.firebase.google.com/) and select project **`potre-maamor`**.
2. Go to **Authentication -> Sign-in method** and enable **Email/Password**.
3. Go to **Firestore Database -> Create database** (Production mode recommended).
4. Ensure **Authentication -> Settings -> Authorized domains** includes `localhost` and your GitHub Pages domain (e.g., `<username>.github.io`).

---

## 2. Roles & First Admin Account

- Roles: `"customer"`, `"staff"`, `"admin"`.
- Public **Sign up** always creates `role: "customer"`.
- To promote your first Admin:
  1. Register an account via header **Log in -> Sign up**.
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

- **`users/{uid}`**: `name`, `email`, `phone`, `role` (`"customer" | "staff" | "admin"`), `active` (boolean), `permissions` (map of 10 boolean keys), `address`, `wishlist` (string[]), `createdAt`, `createdBy`
- **`categories/{id}`**: `name`, `slug`, `order`, `active` (boolean)
- **`products/{id}`**: `slug`, `name`, `category`, `categoryId`, `needsCategory` (boolean), `pricePhp`, `salePricePhp`, `image`, `images` (string[]), `svgMotif`, `alt`, `shortLine`, `badge`, `halalCertified`, `artisanOrigin`, `artisanCredit`, `variants` (`[{ label, options, stockByOption? }]`), `culturalStory`, `motifMeaning`, `careInstructions`, `cultureSlug`, `cultureLinkLabel`, `inStock`, `stock`, `sku`, `costPrice`, `lowStockThreshold`, `reorderLevel`, `updatedAt`, `featured`, `published`, `isBundle`
- **`stockMovements/{id}`**: `productId`, `productName`, `variant`, `change` (+/-), `before`, `after`, `reason` (`Restock`, `Damaged`, `Returned`, `Correction`, `Lost`, `Manual sale`, `Order Confirmed`, `Order Cancelled`), `note`, `byUid`, `byName`, `createdAt`
- **`suppliers/{id}`**: `name`, `location`, `contact`, `notes`, `createdAt`
- **`orders/{orderId}`**: `userId`, `customerName`, `email`, `phone`, `shippingAddress`, `items`, `subtotal`, `discount`, `couponCode`, `shippingFee`, `total`, `paymentMethod`, `paymentStatus`, `status`, `stockDeducted` (boolean), `notes`, `internalNotes`, `createdAt`
- **`conversations/{id}`**: `customerId`, `customerName`, `customerEmail`, `status` (`"unassigned" | "assigned" | "resolved"`), `assignedTo`, `assignedToName`, `assignedToRole`, `createdAt`, `lastMessageAt`, `lastMessageText`, `unreadForStaff`, `unreadForCustomer`, `conversationNumber`, `closedAt`, `resolvedBy`
  - Subcollection **`conversations/{id}/messages/{msgId}`**: `senderId`, `senderName`, `senderRole` (`"customer" | "staff" | "admin" | "system"`), `text`, `createdAt`
  - Subcollection **`conversations/{id}/notes/{noteId}`**: `authorId`, `authorName`, `text`, `createdAt` (Staff/Admin internal notes)
- **`cannedReplies/{id}`**: `title`, `category`, `text`, `createdAt`
- **`chapters/{id}`**, **`gallery/{id}`**, **`voices/{id}`**, **`documentaries/{id}`**, **`glossary/{id}`**
- **`messages/{id}`** (contact form), **`newsletter/{id}`**, **`reviews/{id}`**, **`coupons/{code}`**, **`activity/{id}`** (`actorEmail`, `actorName`, `action`, `target`, `createdAt`), **`settings/site`**

---

## 5. Security & Inventory Integrity Notes

- **Checkout & Stock**: Customers never write to `products` or `coupons`. Stock is verified and deducted by Staff/Admin when an order moves from `pending` to `confirmed` (setting `stockDeducted: true`), and restored if a stock-deducted order is `cancelled` (`stockDeducted: false`). Every change writes an audit doc to `stockMovements`.
- **Inventory Field Scoping**: Inventory adjustments and order stock updates only modify `(stock, variants, lowStockThreshold, sku, costPrice, reorderLevel, updatedAt)` on `products`.
- **Category Deletion Safety**: Deleting a category never deletes products; affected products are batch-updated to `categoryId: ""`, `category: "N/A"`, `needsCategory: true` and hidden from the public storefront until reassigned.
