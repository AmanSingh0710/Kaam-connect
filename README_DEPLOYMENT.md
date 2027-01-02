# KaamConnect Production Deployment & Testing Guide

## 1. Architecture Overview
- **mobile-app/**: React Native (Expo SDK 58, JavaScript) — Customer & Labour dual-role mobile app
- **backend/**: Node.js, Express.js, Mongoose (MongoDB Atlas), Socket.IO, Firebase Cloud Messaging, JWT
- **admin-dashboard/**: Next.js 16 (JavaScript App Router) — Operations, KYC, Commission & Dispute console

## 2. Running Locally
1. **Backend**:
   ```bash
   cd backend
   cp .env.example .env
   npm install
   npm run seed
   npm run dev
   ```
2. **Mobile App (Expo)**:
   ```bash
   cd mobile-app
   cp .env.example .env
   npm install
   npx expo start
   ```
3. **Admin Dashboard (Next.js)**:
   ```bash
   cd admin-dashboard
   cp .env.example .env.local
   npm install
   npm run dev
   ```

## 3. Production Deployment
- **Database**: Create a MongoDB Atlas M10+ replica set cluster (required for atomic multi-document Mongoose transactions) and whitelist Render outbound IPs or configure VPC peering.
- **Backend (Render)**:
  - Root Directory: `backend`
  - Build Command: `npm install`
  - Start Command: `npm start`
  - Node.js: 22 or later (required by the production backend dependencies)
  - Set `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, explicit `CORS_ORIGIN`, `REDIS_URL`, `DOCUMENT_ENCRYPTION_KEY`, Cloudinary, MSG91, Brevo, and Razorpay values from `backend/.env.example`.
  - Configure all three Firebase values together when FCM delivery is enabled. Socket notifications work independently of FCM.
  - Configure Razorpay's webhook URL as `https://<backend-host>/api/payments/webhook`.
- **Admin Dashboard (Vercel)**:
  - Root Directory: `admin-dashboard`
  - Build Command: `npm run build`
  - Env: `NEXT_PUBLIC_API_URL=https://your-render-backend.onrender.com/api`
- **Mobile APK / AAB (Expo EAS)**:
  ```bash
  npm install -g eas-cli
  eas login
  eas build -p android --profile production
  ```
  - The production EAS profile sets the public API and Socket.IO production URLs.

## 4. Commission & OTP Verification Test Suite
Run `cd backend && npm test` to verify:
1. Successful booking deducts ₹10 exactly once.
2. Duplicate accept requests with same `x-idempotency-key` never double-charge.
3. Insufficient wallet balance (< ₹10) returns HTTP 402 `INSUFFICIENT_WALLET_BALANCE` without mutating balance.
4. Rejected bookings never trigger commission deductions.

## 5. Wallet Top-up API
- `POST /api/wallet/topup` requires customer/labour authentication, `{ "amount": 100, "paymentMethod": "upi" }`, and a unique `X-Idempotency-Key` request header.
- The response contains a Razorpay order ID, amount in paise, currency, and public key ID. The client must open Razorpay Checkout and must not credit the wallet itself.
- `POST /api/wallet/topup/verify` accepts Razorpay's `razorpay_order_id`, `razorpay_payment_id`, and `razorpay_signature` response fields. The backend validates the signature and fetches the payment from Razorpay before atomically crediting the wallet and recording a transaction.
- A `payment.captured` or `payment.failed` Razorpay webhook also updates top-up state. Pending or failed payments do not credit the wallet.
- The existing ₹10 booking commission flow is separate and unchanged. Wallet top-ups require a MongoDB replica set because ledger and wallet changes are transactional.

## 6. Account Deletion Processing
- Customers and labourers can submit or cancel their own request at `/api/account/deletion`; a recent login is required to submit.
- Admins can list requests at `GET /api/admin/account-deletions`, mark a pending request under review or reject it, and explicitly process eligible requests.
- Processing anonymizes account fields, removes profile records, profile images, and private identity files, redacts customer booking location/details, and clears customer-authored review text. Bookings, payments, wallet/transaction records, consent records, and deletion audit history are retained.
- Active bookings, pending payments, open disputes, and non-zero wallet balances block processing. No production data was modified by tests.
- Deletion is an auditable, admin-triggered workflow, not an automatic hard-delete job. Confirm retention obligations and support recovery procedures before production operations.

## 7. Identity Document Encryption
- New identity uploads require `DOCUMENT_ENCRYPTION_KEY`, a stable 32-byte hexadecimal key, and are stored using AES-256-GCM with authenticated tags.
- Admin document access remains private and supports existing plaintext records for compatibility.
- Do not replace or rotate the production key. Back up the key securely. Legacy plaintext migration is intentionally not automated: inventory and back up documents, confirm the current key, run a separately reviewed idempotent migration, verify decrypted checksums and admin access, then retain or remove backups per retention policy.
- Never run a migration or key rotation against production without explicit approval and a recovery plan.
