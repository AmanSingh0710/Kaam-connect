# KaamConnect Production Deployment & Testing Guide

## 1. Architecture Overview
- **mobile-app/**: React Native (Expo SDK 58, JavaScript) — Customer & Labour dual-role mobile app
- **backend/**: Node.js, Express.js, Mongoose (MongoDB Atlas), Socket.IO, Firebase Cloud Messaging, JWT
- **admin-dashboard/**: Next.js 14 (JavaScript App Router) — Operations, KYC, Commission & Dispute console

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
  - Set `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `SMS_PROVIDER_API_KEY`, `FIREBASE_*`, `GOOGLE_MAPS_API_KEY`.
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
