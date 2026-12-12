# Deploying RentMySpace on Hostinger (`public_html`)

This project builds into ready-to-upload Hostinger files:
- **`hostinger-public_html.zip`** (Recommended — upload directly to Hostinger `public_html` and click **Extract**)
- **`rentmyspace-public_html.zip`** (Identical mirror archive)
- **`dist/`** (Extracted folder containing `index.html`, `.htaccess`, `robots.txt`, `assets/`, and `images/`)

---

## Option A: Direct Upload to Hostinger `public_html` (Shared / Cloud Web Hosting)

1. **Open Hostinger hPanel**:
   - Go to **Websites → Manage → Files → File Manager**.
   - Open the **`public_html`** folder (delete Hostinger's default `default.php` if present).
2. **Upload & Extract**:
   - Click **Upload** → select **`hostinger-public_html.zip`** (or upload all contents from inside **`dist/`** directly).
   - Right-click `hostinger-public_html.zip` → click **Extract** → extract directly into `public_html/` (so `index.html` and `.htaccess` sit directly at `public_html/index.html` and `public_html/.htaccess`, NOT inside a nested folder).
   - Delete the `.zip` file after extracting.
3. **Enable Google Login for Your Hostinger Domain (Important)**:
   - Open **Firebase Console** → Project `gen-lang-client-0229140696` → **Authentication → Settings → Authorized domains**.
   - Click **Add domain** and add your domain (e.g., `yourdomain.com` and `www.yourdomain.com`).
4. **Enable Firebase Storage (for image uploads without Node.js)**:
   - On static `public_html` hosting, property and rental item photo uploads automatically use Firebase Storage (`property-images/...`). Ensure Firebase Storage is enabled in Firebase Console.

> **Note on Razorpay & Server API Routes**: Static `public_html` hosting runs the entire marketplace, Firebase Auth/Firestore, Rental Items, Search History, and Free Listing Plans directly in the browser. For paid Razorpay server signature verification (`RAZORPAY_KEY_SECRET`), deploy with **Option B** (Node.js) below.

---

## Option B: Full-Stack Deployment (Hostinger Node.js Web App / VPS)

Use this option if you also want server-side `/api/uploads/*`, `/api/chat/assistant` (Gemini AI), and `/api/payments/*` (Razorpay):

1. Build the static frontend:
   ```bash
   npm run build
   ```
2. Upload the project files (`dist/`, `server.ts`, `package.json`, `package-lock.json`, `firebase-applet-config.json`) to your Node.js app folder.
3. Install production dependencies and set environment variables:
   ```bash
   npm install --omit=dev
   ```
   Set:
   - `NODE_ENV=production`
   - `PORT=3000` (or assigned Hostinger Node port)
   - `GEMINI_API_KEY=...`
   - `RAZORPAY_KEY_ID=...`
   - `RAZORPAY_KEY_SECRET=...`
   - `RAZORPAY_WEBHOOK_SECRET=...`
4. Start with `npm start` (`node server.ts`) and add your domain to Firebase Console → Authorized domains.
