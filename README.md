# Meyad | Warranty Tracker

**Meyad** is a minimalist, mobile-first, PWA-ready warranty tracker for gadgets, home appliances, and family purchases. It uses **Firebase Authentication (Email & Password)** and **Cloud Firestore** to keep every warranty privately synced in real time across all your devices.

## Key Features

- **Dashboard Summary Bar:** At-a-glance counts for **Active Warranties** (with healthy vs. expiring breakdown), **Expiring Soon (`≤ 60` days)** highlighted in amber, **Expired**, and **Total Product**.
- **Color-Coded Status & Progress Tracking:**
  - **Green** — Active (`> 60` days remaining)
  - **Amber** — Expiring Soon (`0–60` days remaining)
  - **Red / Gray** — Expired (`< 0` days remaining)
- **Instant Search & Status Filtering:**
  - Search by product name, brand/model, shop name, serial number/IMEI, invoice number, owner, or location (press `/` to focus search).
  - Filter instantly by status tabs (`All`, `Active`, `Expiring Soon`, `Expired`) or by clicking the summary cards.
- **30-Second Manual Entry Form:**
  - Product name, brand/model, serial number/IMEI, category, owner (with inline `+ New member` creation), purchase date, purchase price (`৳ BDT`), warranty type (`Official Brand`, `Shop / Replacement`, `Parts Only`, `Service Warranty`), shop details, invoice/memo number, notes, and timestamped service log entries.
  - Duration quick buttons (`6 Months`, `1 Year`, `2 Years`, `3 Years`, `5 Years`, `Custom`) auto-calculate the exact expiry date with leap-year and month-end clamping.
- **Full-Page Item Detail View & Quick Actions:**
  - Dedicated detail page with browser Back/Forward hash history and a remaining-days progress bar (e.g., *214 of 365 days left — 59% remaining*).
  - One-tap **Copy Serial**, **Call Shop** (`tel:`), **Copy Summary** (formatted for WhatsApp/support tickets), **Edit**, and **Delete** (with confirmation dialog).
  - Add or remove timestamped **Service Log** entries directly inside the detail page.
- **Accounts, Real-Time Sync & Theming:**
  - Email & Password **Sign In / Create Account** flow with password visibility toggle, inline **Forgot password?** reset email, and friendly error messages.
  - Real-time cross-device sync via Firestore `onSnapshot` listeners under each user's private `users/{uid}/warranties` collection.
  - Empty-state **Load 3 Sample Items** option with a one-click **Clear Sample Items** banner.
  - **Light / Dark mode** toggle with system-preference detection and zero-flicker pre-paint theming.

## Tech Stack

- **UI:** React 19 + TypeScript
- **Build Tool:** Vite 6
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`)
- **Icons:** Lucide React
- **Backend / Sync:** Firebase Authentication (Email & Password) & Cloud Firestore (modular Web SDK)
- **Testing:** Vitest

## Quick Start & Firebase Setup

1. **Clone and install dependencies:**
   ```bash
   git clone https://github.com/niloyahsan1/meyad-tracker.git
   cd meyad-tracker
   npm install
   ```

2. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```
   Fill in your Firebase Web App credentials in `.env`:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
   - `VITE_FIREBASE_MEASUREMENT_ID` *(optional)*

3. **Enable Firebase Authentication:**
   - In the Firebase Console, open **Authentication → Sign-in method** and enable **Email/Password**.

4. **Create Cloud Firestore & add security rules:**
   - Create a Firestore database and publish per-user rules so each account can only access its own warranties:
   ```text
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /users/{userId}/warranties/{warrantyId} {
         allow read, write: if request.auth != null && request.auth.uid == userId;
       }
     }
   }
   ```

5. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open the local URL printed by Vite (typically `http://localhost:5173`).

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite local development server |
| `npm run build` | Build the static production bundle into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run test` | Run unit tests with Vitest |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |

## Deployment

Meyad builds to a static `dist/` folder and already uses `base: './'` in `vite.config.ts`, so it deploys cleanly to:

- **Vercel:** Import the GitHub repo (framework preset: *Vite*, build command: `npm run build`, output directory: `dist`) and add the `VITE_FIREBASE_*` environment variables in **Project Settings → Environment Variables**.
- **Netlify:** Build command `npm run build`, publish directory `dist`, and add the `VITE_FIREBASE_*` environment variables in **Site configuration → Environment variables**.
- **GitHub Pages:** Deploy the built `dist/` folder directly (relative asset paths work under any repo subpath).

## Privacy & Data Security

Each signed-in user's warranties and service logs are isolated under `users/{uid}/warranties` in Cloud Firestore and protected by Firebase Authentication and Firestore security rules. Only the UI theme preference (`meyad_theme`) is stored locally in `localStorage`.

## Local Development

See [DEVELOPMENT.md](DEVELOPMENT.md) for additional setup notes, project structure, and the test/Git workflow.
