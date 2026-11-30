# Potre Maamor — Firebase & Admin Setup Guide

Potre Maamor runs on **Firebase Authentication (Email/Password)** and **Cloud Firestore** (Spark plan, image URLs only — no Firebase Storage required), with hash-based routing (`HashRouter`) for seamless hosting on GitHub Pages.

---

## 1. Enable Firebase Services in Firebase Console

1. Open [Firebase Console](https://console.firebase.google.com/) and select project **`potre-maamor`**.
2. Go to **Authentication -> Sign-in method** and enable **Email/Password**.
3. Go to **Firestore Database -> Create database** (Production mode recommended).
4. Ensure your authorized domains under **Authentication -> Settings -> Authorized domains** include `localhost` and your GitHub Pages domain (e.g., `<username>.github.io`).

---

## 2. Create Your First Admin Account

For security, there is **no public option anywhere on the website to sign up as an admin**. Every user who registers through the header **Log in -> Sign up** tab is created with `role: "customer"`.

To promote your account to Administrator:

1. Open the website and click **Log in** in the top-right header.
2. Switch to the **Sign up** tab and register with your email, name, phone, and password.
3. Open **Firebase Console -> Firestore Database -> Data -> `users`**.
4. Click your user document (matching your Firebase Auth UID).
5. Edit the `role` field from `"customer"` to `"admin"` and save.
6. Log out and log back in — you will be redirected automatically to `#/admin` (and **Admin Dashboard** will appear in your header account menu).

---

## 3. Import Initial Site Content into Firestore

1. Log in as an admin and go to `#/admin`.
2. In the **Dashboard** banner at the top, click **"Import current site content into Firestore"**.
3. This batch-imports:
   - All 10 Culture Hub chapters (`chapters`)
   - All 20 Heritage Shop products (`products`)
   - Gallery plates (`gallery`), Voices of Lanao (`voices`), and Documentary slots (`documentaries`)
   - 24 Maranao Glossary entries (`glossary`)
   - Default storefront settings (`settings/site`)
   - Sample coupon (`coupons/RANAO10` — 10% off)

---

## 4. Firestore Collections & Field Reference

- **`users/{uid}`**
  - `name` (string), `email` (string), `phone` (string), `role` (`"customer"` | `"admin"`), `address` (string), `wishlist` (string[]), `createdAt` (ISO string)
- **`chapters/{id}`**
  - `slug`, `chapterNumber`, `order`, `title`, `subtitle`, `category`, `readTime`, `heroImage`, `heroCaption`, `heroAlt`, `summary`, `paragraphs` (string[]), `pullQuote` (`{ text, attribution }`), `didYouKnow` (`{ title, fact }`), `inlineTerms` (`[{ term, pronunciation, meaning }]`), `relatedProductIds` (string[]), `interactiveType`, `verificationNote`, `published` (boolean)
- **`products/{id}`**
  - `slug`, `name`, `category`, `pricePhp` (number), `salePricePhp` (number | null), `image` (URL string), `images` (string[]), `svgMotif`, `alt`, `shortLine`, `badge`, `halalCertified` (boolean), `artisanOrigin`, `artisanCredit`, `variants` (`[{ label, options }]`), `culturalStory`, `motifMeaning`, `careInstructions`, `cultureSlug`, `cultureLinkLabel`, `inStock` (boolean), `stock` (number), `featured` (boolean), `published` (boolean), `isBundle` (boolean)
- **`gallery/{id}`**
  - `title`, `category`, `image`, `svgVisual`, `alt`, `caption`, `provenance`, `featured` (boolean), `order` (number)
- **`voices/{id}`**
  - `name`, `role`, `community`, `quote`, `excerpt`, `image`, `order` (number)
- **`documentaries/{id}`**
  - `title`, `duration`, `topic`, `slug`, `embedUrl`, `order` (number)
- **`glossary/{id}`**
  - `term`, `pronunciation`, `category`, `definition`, `culturalContext`
- **`orders/{orderId}`**
  - `userId`, `customerName`, `email`, `phone`, `shippingAddress`, `items` (`[{ productId, name, price, qty, variant, image, category }]`), `subtotal`, `discount`, `couponCode`, `shippingFee`, `total`, `paymentMethod` (`"COD"` | `"GCash (manual)"` | `"Bank Transfer"`), `paymentStatus` (`"unpaid"` | `"paid"`), `status` (`"pending"` | `"confirmed"` | `"packed"` | `"shipped"` | `"delivered"` | `"cancelled"`), `notes`, `internalNotes`, `createdAt`
- **`messages/{id}`**
  - `name`, `email`, `organization`, `type` (`"general"` | `"school"`), `message`, `read` (boolean), `createdAt`
- **`newsletter/{id}`**
  - `email`, `source`, `createdAt`
- **`reviews/{id}`**
  - `productId`, `productName`, `userId`, `userName`, `rating` (1-5), `comment`, `approved` (boolean), `createdAt`
- **`coupons/{code}`**
  - `code`, `type` (`"percent"` | `"fixed"`), `value` (number), `expiry` (YYYY-MM-DD), `active` (boolean)
- **`activity/{id}`**
  - `actorEmail`, `action`, `target`, `createdAt`
- **`settings/site`**
  - `announcementText`, `freeShippingThreshold`, `shippingFee`, `heroHeadline`, `heroSubtext`, `heroImageUrl`, `aboutStoryTitle`, `aboutStoryBody`, `contactEmail`, `contactPhone`, `whatsappUrl`, `messengerUrl`, `instagramUrl`, `facebookUrl`, `gcashInstructions`, `bankInstructions`, `returnPolicyText`, `maintenanceMode` (boolean)

---

## 5. Firestore Security Rules Notes

Keep your production Firestore Security Rules strict:
- Public read is enabled for `chapters`, `products`, `gallery`, `voices`, `documentaries`, `glossary`, `settings/site`, `coupons` (or active coupon lookup), and approved `reviews`.
- Only `users` with `role == "admin"` can write to `chapters`, `products`, `gallery`, `voices`, `documentaries`, `glossary`, `settings`, `coupons`, `activity`, and moderate `reviews` or `messages`/`newsletter`.
- Customers can read/update only their own `users/{uid}` document **without changing `role`**, and can create `orders` with `userId == request.auth.uid` and query only `orders` where `userId == request.auth.uid`.
- Note on stock decrement at checkout: Checkout attempts an atomic Firestore transaction to decrement `products/{id}.stock`, and automatically falls back to creating the pending order document if Firestore rules enforce strict admin-only writes on `products` (in which case admins reconcile stock upon confirming/packing orders).
