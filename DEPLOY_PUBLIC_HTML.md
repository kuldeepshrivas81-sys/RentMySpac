# Deploying RentMySpace on Hostinger

This codebase is configured to run cleanly on **both** Hostinger Web/Shared Hosting (`public_html` with PHP + Apache/LiteSpeed) **and** Hostinger Node.js Web App / VPS hosting.

---

## Option A: Hostinger Shared / Cloud Web Hosting (`public_html`)

1. **Build the production bundle:**
   ```bash
   npm run build
   ```
   (If you use a Google Maps API key, set `VITE_GOOGLE_MAPS_API_KEY=...` in `.env` before running `npm run build`.)
   The `dist/` folder will contain:
   - `index.html` & `assets/`
   - `.htaccess` (SPA routing + `/api/` & `/uploads/` exclusions + Google Sign-In COOP header)
   - `api/uploads/property-image.php` (secure Hostinger PHP image upload & delete endpoint)
   - `robots.txt` & `images/`
2. **Upload to Hostinger `public_html`:**
   - Open **Hostinger hPanel → Websites → Manage → Files → File Manager → `public_html`**.
   - Delete Hostinger's default `default.php` if present.
   - Upload all files from inside `dist/` directly into `public_html/` (make sure hidden dotfiles like `.htaccess` are included).
   - Ensure `public_html/` allows PHP (`7.4` or `8.x`, enabled by default on Hostinger) so photo uploads save into `public_html/uploads/properties/` automatically without needing Firebase Storage permissions.
3. **Add Your Hostinger Domain to Firebase Authorized Domains (Required for Google Sign-In):**
   - Open **Firebase Console** → Project `gen-lang-client-0229140696` → **Authentication → Settings → Authorized domains**.
   - Add your domain (e.g., `yourdomain.com` and `www.yourdomain.com`).
   - Verify **Google** is enabled under **Authentication → Sign-in method** and publish `firestore.rules` under **Firestore Database → Rules** (database `ai-studio-86f132b3-03f2-4268-9676-2f98db63ec75`).

> **Note:** On `public_html` hosting, all marketplace listings, maps, bookings, favourites, suggestions, free plans (`₹0`), and photo uploads (via `property-image.php`) work out of the box. For server-side Razorpay paid checkout verification (`RAZORPAY_KEY_SECRET`), use Option B below.

---

## Option B: Hostinger Node.js Web App / VPS Hosting

Use this option if you want the full Node.js Express backend (`/api/uploads/*`, `/api/payments/*` Razorpay, and `/api/chat/assistant` Gemini AI):

1. **Build frontend + Node bundle:**
   ```bash
   npm run build:hostinger
   ```
   This produces `dist/` and `server.js` (compatible with Node 18, 20, and 22+).
2. **Upload files:**
   Upload `dist/`, `server.js` (or `server.ts` on Node 22.18+), `package.json`, `package-lock.json`, and `firebase-applet-config.json`.
3. **Install production dependencies & configure environment variables:**
   ```bash
   npm install --omit=dev
   ```
   Set environment variables in Hostinger Node.js panel:
   - `NODE_ENV=production`
   - `PORT=3000` (or Hostinger's assigned port)
   - `RAZORPAY_KEY_ID=...`
   - `RAZORPAY_KEY_SECRET=...`
   - `RAZORPAY_WEBHOOK_SECRET=...`
   - `GEMINI_API_KEY=...` (optional for AI Help Chat)
4. **Start command:**
   - Node 18 / 20: `npm run start:node` (`node server.js`)
   - Node 22.18+: `npm start` (`node server.ts`)
5. **Firebase Authorized Domains:** Add your Hostinger domain in **Firebase Console → Authentication → Settings → Authorized domains**.
