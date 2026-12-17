import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const UPLOADS_ROOT = path.resolve(process.cwd(), 'uploads');
const PROPERTY_UPLOADS_DIR = path.join(UPLOADS_ROOT, 'properties');

// Ensure upload directories exist
fs.mkdirSync(PROPERTY_UPLOADS_DIR, { recursive: true });

// Simple sliding-window rate limiter for sensitive endpoints
const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function rateLimit(maxRequests: number, windowMs: number) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = `${req.ip || 'unknown'}:${req.path}`;
    const now = Date.now();
    const record = rateLimitMap.get(key);
    if (!record || record.resetAt < now) {
      rateLimitMap.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    if (record.count >= maxRequests) {
      return res.status(429).json({
        error: 'Too many requests. Please wait a moment and try again.',
      });
    }
    record.count += 1;
    return next();
  };
}

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
}

const MIME_EXT_MAP: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

const ASSISTANT_SYSTEM_INSTRUCTION = `You are the official bilingual (English & Hindi/Hinglish) Support Guide for RentMySpace — Madhya Pradesh's complete rental marketplace (Gwalior, Bhopal, Indore, Jabalpur, Ujjain, Sagar, Rewa, Morena, Shivpuri & all MP districts).
You ONLY answer questions related to using the RentMySpace website, listing properties, booking properties, subscription plans, Top-of-Website Featured Boost, Paid Owner Contact Unlock, Available/Rented occupancy status, Assisted/On-Behalf Listing service, Video Manual, and Privacy Policy.

Accurate Platform Facts:
1. Supported Property Categories: Rooms, Shops, Houses, Flats, Offices, Commercial Spaces, PG / Hostels, Warehouses, Godowns, and Others across Madhya Pradesh.
2. How an Owner Lists a Property:
   - Sign in with Google and select "Property Owner" account type.
   - Open Owner Dashboard -> "Add New Property" and complete the 5 steps: Basic Info -> MP Location (State, District, City, Locality, Address, 6-digit PIN) -> Property Details (Rent, Deposit, Area Sq.Ft., Beds/Baths, Furnishing, Parking, Facilities) -> Upload up to 15 Photos -> Review & Select Plan & Submit for Admin Approval.
3. Listing Subscription Plans (5 Plans):
   - Free Basic: ₹0 / 15 Days (up to 5 photos)
   - Starter: ₹49 / 7 Days (up to 8 photos)
   - Standard: ₹149 / 30 Days (up to 15 photos)
   - Premium: ₹349 / 90 Days (up to 15 photos)
   - Enterprise Pro: ₹899 / 365 Days (up to 15 photos)
4. Top-of-Website Featured Boost Add-On:
   - Owners can tick "Show at Top of Website" while choosing any plan (even the ₹0 Free Basic plan). An extra fee (default ₹99, configurable in Admin Settings) is added to the plan total so the property appears pinned at the top of Featured Rentals and Browse Properties.
5. Available vs Currently Rented Status Toggle:
   - Once a property is approved, owners can mark it as "Currently Rented" (किराए पर है) from Owner Dashboard -> My Properties when occupied, and switch it back to "Available" (किराए के लिए खाली है) whenever the room/space becomes vacant again. Tenants clearly see Available vs Currently Rented badges.
6. How a Tenant Books or Contacts an Owner:
   - Search & filter by MP district, category, rent range, furnishing, and availability on Browse Properties.
   - Open a property -> Send a Booking Request (choose Move-In Date and Duration in months), send a Quick Enquiry, Chat directly in-app, OR click "Pay & Unlock Owner Contact" (default ₹49 via Razorpay UPI/Card/NetBanking) to immediately view the owner's direct mobile number and WhatsApp button.
7. Assisted / Third-Party Listing (When owner cannot list themselves):
   - Owners who need help listing can submit an Assisted Listing Request from the website or Owner Dashboard. Our team/Admin lists the property on their behalf and records the assisted listing service charge (default ₹299, configurable by Admin).
8. Video Manual & Privacy:
   - Both Owners and Tenants can watch the step-by-step Video Manual on the Home page / For Owners / For Tenants pages.
   - Personal phone numbers are protected in isolated database collections and never exposed publicly without owner consent or verified tenant Contact Unlock payment.

Respond concisely, clearly, and politely in the user's language (Hindi, Hinglish, or English). Use bullet points or numbered steps when explaining how to list or book.`;

function buildDeterministicHelpReply(message: string, lang: string): string {
  const q = message.toLowerCase();
  const isHi = lang === 'hi' || /kaise|kese|kya|kitna|kiraya|malik|kamra|dukan|hindi|mein|hai|batao/.test(q);

  if (q.includes('list') || q.includes('post') || q.includes('add') || q.includes('daal') || q.includes('dal') || q.includes('बेच') || q.includes('लिस्ट')) {
    return isHi
      ? 'अपनी प्रॉपर्टी (रूम, दुकान, घर, ऑफिस) किराए पर लिस्ट करने के आसान स्टेप्स:\n1. Sign In पर क्लिक करें और "Property Owner" चुनें।\n2. Owner Dashboard -> "Add New Property" खोलें।\n3. 5 स्टेप्स भरें: बेसिक जानकारी -> MP लोकेशन -> किराया व सुविधाएं -> फोटो अपलोड -> प्लान चुनकर Submit करें।\n4. अगर आप खुद लिस्ट नहीं कर सकते, तो "Assisted Listing" फॉर्म भरें — हमारी टीम आपकी तरफ से प्रॉपर्टी लिस्ट कर देगी!'
      : 'How to list a property on RentMySpace:\n1. Sign in with Google and select "Property Owner".\n2. Go to Owner Dashboard -> "Add New Property".\n3. Complete the 5 steps: Basic Info, MP Location, Rent & Facilities, Photos, and Plan Selection.\n4. Choose Free Basic (₹0 / 15 days) or any paid plan, optionally add Top Featured Boost, and submit for approval. You can also request Assisted Listing if you want our team to list for you.';
  }

  if (q.includes('book') || q.includes('rent') || q.includes('बुक') || q.includes('किराए पर लेना')) {
    return isHi
      ? 'कमरा या प्रॉपर्टी बुक करने के तरीके:\n1. Browse Properties में शहर, श्रेणी और किराया फ़िल्टर चुनें।\n2. प्रॉपर्टी खोलें — पहले जांच लें कि स्टेटस "Available" (खाली) है या "Currently Rented"।\n3. दाहिनी ओर "Request Booking" में Move-In Date और महीने भरकर अनुरोध भेजें, या "Unlock Owner Contact" से मालिक का सीधा मोबाइल/WhatsApp नंबर अनलॉक करें।'
      : 'How to book a space on RentMySpace:\n1. Browse Properties and filter by MP district, category, rent budget, and Availability ("Available Only").\n2. Open the property page and check that status shows "Available".\n3. Submit a Booking Request with your move-in date & duration, chat directly, or pay the Contact Unlock fee to call/WhatsApp the owner directly.';
  }

  if (q.includes('plan') || q.includes('free') || q.includes('price') || q.includes('top') || q.includes('boost') || q.includes('प्लान') || q.includes('फ्री')) {
    return isHi
      ? 'RentMySpace पर 5 लिस्टिंग प्लान उपलब्ध हैं:\n• Free Basic: ₹0 / 15 दिन (5 फोटो)\n• Starter: ₹49 / 7 दिन\n• Standard: ₹149 / 30 दिन\n• Premium: ₹349 / 90 दिन\n• Enterprise Pro: ₹899 / 365 दिन\nइसके साथ मालिक "Top of Website Featured Boost" (अतिरिक्त शुल्क जुड़ता है) भी चुन सकते हैं ताकि उनकी प्रॉपर्टी वेबसाइट में सबसे ऊपर दिखे!'
      : 'We offer 5 plans: Free Basic (₹0 / 15 days), Starter (₹49 / 7 days), Standard (₹149 / 30 days), Premium (₹349 / 90 days), and Enterprise Pro (₹899 / 365 days). Owners can also check "Show at Top of Website" (+extra charge) to add Top Featured placement onto any plan.';
  }

  if (q.includes('contact') || q.includes('number') || q.includes('phone') || q.includes('unlock') || q.includes('नंबर') || q.includes('संपर्क')) {
    return isHi
      ? 'सुरक्षा और प्राइवेसी के लिए मालिक का नंबर छुपा रहता है। किरायेदार प्रॉपर्टी पेज पर "Unlock Owner Contact" बटन से छोटा सा शुल्क Razorpay (UPI/Card) द्वारा पे करके मालिक का सीधा मोबाइल और WhatsApp नंबर तुरंत देख सकते हैं, या मुफ्त इन-ऐप चैट व इन्क्वायरी भेज सकते हैं।'
      : 'For owner privacy, phone numbers are masked publicly. Tenants can chat or send enquiries for free, or click "Unlock Owner Contact" on a property page and pay the unlock fee via Razorpay to reveal the owner\'s verified phone & WhatsApp number immediately.';
  }

  return isHi
    ? 'नमस्ते! मैं RentMySpace सहायता असिस्टेंट हूँ। आप मुझसे पूछ सकते हैं:\n• रूम या दुकान किराए पर लिस्ट कैसे करें?\n• कमरा बुक कैसे करें या मालिक का नंबर कैसे अनलॉक करें?\n• Free Plan, Paid Plans और Top Featured Boost क्या है?\n• रूम किराए पर जाने के बाद "Rented / Available" स्टेटस कैसे बदलें?\n• Assisted Listing या Privacy पॉलिसी की जानकारी।'
    : 'Hello! I am the RentMySpace Help Assistant. You can ask me about:\n• How to list a room, shop, home, or office in MP\n• How to book a rental & unlock direct owner contact\n• Free Basic, Starter, Standard, Premium & Enterprise plans + Top Featured boost\n• Toggling Available vs Currently Rented status\n• Requesting Assisted Listing or viewing Privacy & Video Manual guides.';
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Required for Google Sign-In popup communication behind reverse proxies (Hostinger, Cloud Run)
  app.use((_req, res, next) => {
    res.setHeader('Cross-Origin-Opener-Policy', 'same-origin-allow-popups');
    next();
  });

  // Capture raw body for Razorpay webhook signature verification
  app.use(
    express.json({
      limit: '15mb',
      verify: (req: Request & { rawBody?: Buffer }, _res, buf) => {
        req.rawBody = buf;
      },
    })
  );

  // Serve uploaded property images securely
  app.use('/uploads', express.static(UPLOADS_ROOT, {
    maxAge: '7d',
    dotfiles: 'deny',
  }));

  // Health endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', timestamp: new Date().toISOString() });
  });

  // -------------------------------------------------------------------------
  // Bilingual Website Q&A Help Chat Endpoint (@google/genai)
  // -------------------------------------------------------------------------
  app.post('/api/chat/assistant', rateLimit(30, 60_000), async (req: Request, res: Response) => {
    try {
      const { message, history = [], lang = 'en' } = req.body ?? {};
      const cleanMessage = typeof message === 'string' ? message.trim().slice(0, 1000) : '';
      if (!cleanMessage) {
        return res.status(400).json({ error: 'Please enter a question.' });
      }

      const apiKey = process.env.GEMINI_API_KEY || '';
      if (!apiKey) {
        return res.json({
          reply: buildDeterministicHelpReply(cleanMessage, String(lang)),
          mode: 'guide',
        });
      }

      const ai = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          },
        },
      });

      const conversationContext = Array.isArray(history)
        ? history
            .slice(-6)
            .map((m: { role?: string; text?: string }) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${String(m.text || '').slice(0, 400)}`)
            .join('\n')
        : '';

      const prompt = [
        conversationContext ? `Recent conversation:\n${conversationContext}\n` : '',
        `Preferred UI language: ${lang === 'hi' ? 'Hindi' : 'English'} (match the user's language if they write in Hinglish/Hindi).`,
        `User Question: ${cleanMessage}`,
      ]
        .filter(Boolean)
        .join('\n');

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          systemInstruction: ASSISTANT_SYSTEM_INSTRUCTION,
          maxOutputTokens: 500,
        },
      });

      const replyText = response.text?.trim() || buildDeterministicHelpReply(cleanMessage, String(lang));
      return res.json({ reply: replyText, mode: 'gemini' });
    } catch (err) {
      console.error('Help assistant error:', err);
      const { message = '', lang = 'en' } = req.body ?? {};
      return res.json({
        reply: buildDeterministicHelpReply(String(message), String(lang)),
        mode: 'guide',
      });
    }
  });

  // -------------------------------------------------------------------------
  // Property Image Upload API (validated JPG/JPEG/PNG/WebP <= 5 MB)
  // -------------------------------------------------------------------------
  app.post('/api/uploads/property-image', rateLimit(40, 60_000), (req: Request, res: Response) => {
    try {
      const { propertyId, imageId, fileName, mimeType, base64Data } = req.body ?? {};
      const cleanPropertyId = sanitizeId(String(propertyId || ''));
      const cleanImageId = sanitizeId(String(imageId || crypto.randomUUID()));

      if (!cleanPropertyId || !cleanImageId) {
        return res.status(400).json({ error: 'Invalid propertyId or imageId.' });
      }
      const ext = MIME_EXT_MAP[String(mimeType || '').toLowerCase()];
      if (!ext) {
        return res.status(400).json({ error: 'Only JPG, JPEG, PNG, and WebP images are allowed.' });
      }
      if (typeof base64Data !== 'string' || !base64Data.length) {
        return res.status(400).json({ error: 'Missing image payload.' });
      }

      const stripped = base64Data.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, '');
      const buffer = Buffer.from(stripped, 'base64');

      if (!buffer.length || buffer.length > 5 * 1024 * 1024) {
        return res.status(400).json({ error: 'Image size must be between 1 byte and 5 MB.' });
      }

      const targetDir = path.join(PROPERTY_UPLOADS_DIR, cleanPropertyId);
      fs.mkdirSync(targetDir, { recursive: true });

      const diskFileName = `${cleanImageId}.${ext}`;
      const diskPath = path.join(targetDir, diskFileName);
      fs.writeFileSync(diskPath, buffer);

      const storagePath = `properties/${cleanPropertyId}/${diskFileName}`;
      const url = `/uploads/${storagePath}`;

      return res.status(201).json({
        imageId: cleanImageId,
        propertyId: cleanPropertyId,
        fileName: String(fileName || diskFileName).slice(0, 160),
        mimeType: String(mimeType).toLowerCase(),
        sizeBytes: buffer.length,
        storagePath,
        url,
      });
    } catch (err) {
      console.error('Upload error:', err);
      return res.status(500).json({ error: 'Failed to store uploaded image.' });
    }
  });

  app.delete('/api/uploads/property-image', rateLimit(30, 60_000), (req: Request, res: Response) => {
    try {
      const { storagePath } = req.body ?? {};
      if (typeof storagePath !== 'string' || !storagePath.startsWith('properties/')) {
        return res.status(400).json({ error: 'Invalid storagePath.' });
      }
      const resolved = path.resolve(UPLOADS_ROOT, storagePath);
      if (!resolved.startsWith(PROPERTY_UPLOADS_DIR)) {
        return res.status(403).json({ error: 'Forbidden path.' });
      }
      if (fs.existsSync(resolved)) {
        fs.unlinkSync(resolved);
      }
      return res.json({ deleted: true });
    } catch (err) {
      console.error('Delete image error:', err);
      return res.status(500).json({ error: 'Failed to delete image.' });
    }
  });

  // -------------------------------------------------------------------------
  // Razorpay Payment Configuration & Order APIs (Server-side Secret Protected)
  // -------------------------------------------------------------------------
  app.get('/api/payments/config', (_req: Request, res: Response) => {
    const keyId = process.env.RAZORPAY_KEY_ID || '';
    const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
    const configured = Boolean(keyId && keySecret);
    return res.json({
      configured,
      mode: configured ? (keyId.startsWith('rzp_live_') ? 'live' : 'test') : 'unconfigured',
      keyId: configured ? keyId : null,
      supportedMethods: ['upi', 'card', 'netbanking', 'wallet'],
    });
  });

  app.post('/api/payments/create-order', rateLimit(20, 60_000), async (req: Request, res: Response) => {
    try {
      const keyId = process.env.RAZORPAY_KEY_ID || '';
      const keySecret = process.env.RAZORPAY_KEY_SECRET || '';

      if (!keyId || !keySecret) {
        return res.status(503).json({
          configured: false,
          error: 'Razorpay credentials are not configured on the server. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in environment secrets to create live or test payment orders.',
        });
      }

      const { amountInr, planId, propertyId, ownerId, receiptNumber, purpose = 'subscription' } = req.body ?? {};
      const parsedAmount = Number(amountInr);
      if (!Number.isFinite(parsedAmount) || parsedAmount < 1 || parsedAmount > 100000) {
        return res.status(400).json({ error: 'Invalid payment amount.' });
      }

      const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const rzpResponse = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${authHeader}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          amount: Math.round(parsedAmount * 100), // paise
          currency: 'INR',
          receipt: String(receiptNumber || `rms_${Date.now()}`).slice(0, 40),
          notes: {
            purpose: String(purpose || 'subscription'),
            planId: String(planId || ''),
            propertyId: String(propertyId || ''),
            ownerId: String(ownerId || ''),
          },
        }),
      });

      const rzpData = await rzpResponse.json();
      if (!rzpResponse.ok) {
        return res.status(rzpResponse.status).json({
          configured: true,
          error: rzpData?.error?.description || 'Failed to create Razorpay order.',
        });
      }

      return res.json({
        configured: true,
        keyId,
        orderId: rzpData.id,
        amount: rzpData.amount,
        currency: rzpData.currency,
        receipt: rzpData.receipt,
      });
    } catch (err) {
      console.error('Create order error:', err);
      return res.status(500).json({ error: 'Server error creating Razorpay order.' });
    }
  });

  app.post('/api/payments/verify', rateLimit(30, 60_000), (req: Request, res: Response) => {
    try {
      const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
      if (!keySecret) {
        return res.status(503).json({
          verified: false,
          error: 'Razorpay secret key is not configured on the server.',
        });
      }

      const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body ?? {};
      if (
        typeof razorpay_order_id !== 'string' ||
        typeof razorpay_payment_id !== 'string' ||
        typeof razorpay_signature !== 'string'
      ) {
        return res.status(400).json({ verified: false, error: 'Missing payment verification fields.' });
      }

      const expectedSignature = crypto
        .createHmac('sha256', keySecret)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest('hex');

      const sigBuffer = Buffer.from(razorpay_signature, 'utf8');
      const expectedBuffer = Buffer.from(expectedSignature, 'utf8');

      const verified =
        sigBuffer.length === expectedBuffer.length &&
        crypto.timingSafeEqual(sigBuffer, expectedBuffer);

      if (!verified) {
        return res.status(400).json({
          verified: false,
          error: 'Invalid Razorpay payment signature.',
        });
      }

      return res.json({
        verified: true,
        orderId: razorpay_order_id,
        paymentId: razorpay_payment_id,
      });
    } catch (err) {
      console.error('Verify payment error:', err);
      return res.status(500).json({ verified: false, error: 'Payment verification failed.' });
    }
  });

  app.post('/api/payments/webhook', (req: Request & { rawBody?: Buffer }, res: Response) => {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || '';
    const signature = req.headers['x-razorpay-signature'];

    if (!webhookSecret || typeof signature !== 'string' || !req.rawBody) {
      return res.status(400).json({ received: false, error: 'Webhook secret or signature missing.' });
    }

    const expected = crypto
      .createHmac('sha256', webhookSecret)
      .update(req.rawBody)
      .digest('hex');

    const sigBuf = Buffer.from(signature, 'utf8');
    const expBuf = Buffer.from(expected, 'utf8');
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      return res.status(401).json({ received: false, error: 'Invalid webhook signature.' });
    }

    return res.json({ received: true, event: req.body?.event || 'unknown' });
  });

  // Ensure unknown /api/* routes return JSON 404 instead of SPA index.html
  app.use('/api', (_req, res) => {
    return res.status(404).json({ error: 'API endpoint not found.' });
  });

  // -------------------------------------------------------------------------
  // Vite Middleware (Dev) / Static Assets (Production)
  // -------------------------------------------------------------------------
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath, { index: 'index.html' }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`RentMySpace server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
