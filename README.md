# Meyad — Personal & Family Warranty Tracker

**Meyad** is a minimalist, zero-backend, PWA-ready single-page web app for manually logging and tracking warranties for personal gadgets, home appliances, and family items. Everything stays private inside your browser using `localStorage`—no login, no server, and no image uploads required.

## Key Features

- **Dashboard Summary Bar:** At-a-glance counts for **Active Warranties** (with healthy vs. expiring breakdown), **Expiring Soon (`≤ 60` days)** highlighted in amber, **Expired**, and **Total Value Covered (`৳ BDT`)**.
- **Color-Coded Status & Progress Tracking:**
  - **Green** — Active (`> 60` days remaining)
  - **Amber** — Expiring Soon (`0–60` days remaining)
  - **Red / Gray** — Expired (`< 0` days remaining)
- **Instant Search, Filter & Sort:**
  - Search by product name, brand/model, shop name, serial number/IMEI, invoice number, owner, or location (press `/` to focus search).
  - Filter by **Status** tabs, **Category** (`Electronics`, `Home Appliances`, `Accessories`, `Furniture`, `Other`), and **Owner** chips (`Me`, `Home / Shared`, `Family`, plus custom family member names).
  - Sort by **Expiring Soonest** (default), **Newest Purchase**, **Highest Price**, or **Alphabetical**.
- **30-Second Manual Entry Form:**
  - Product name, brand/model, serial number/IMEI, category, owner (with inline `+ New member` creation), purchase date, purchase price (`৳ BDT`), warranty type (`Official Brand`, `Shop / Replacement`, `Parts Only`, `Service Warranty`), shop details, invoice/memo number, notes, and timestamped service log entries.
  - Duration quick buttons (`6 Months`, `1 Year`, `2 Years`, `3 Years`, `5 Years`, `Custom`) auto-calculate the exact expiry date with leap-year and month-end clamping.
- **Item Detail Slide-Over & Quick Actions:**
  - Remaining-days progress bar (e.g., *214 of 365 days left — 59% remaining*).
  - One-tap **Copy Serial**, **Call Shop** (`tel:`), **Copy Summary** (formatted for WhatsApp/support tickets), **Add Calendar Alert (`.ics`)** set 14 days before expiry, **Edit**, and **Delete** (with confirmation dialog).
  - Add or remove timestamped **Service Log** entries directly inside the detail panel.
- **Data Safety & First-Load Demo:**
  - One-click **Export JSON Backup** and **Import JSON Backup** (with strict validation and overwrite confirmation).
  - First-load empty state offers a **Load 3 Sample Items** button and a one-click **Clear Sample Items** banner.
  - **Light / Dark mode** toggle with system-preference detection and zero-flicker pre-paint theming.

## Tech Stack

- **UI:** React 19 + TypeScript
- **Build Tool:** Vite 6
- **Styling:** Tailwind CSS v4 (`@tailwindcss/vite`)
- **Icons:** Lucide React
- **Testing:** Vitest

## Quick Start

```bash
git clone https://github.com/niloyahsan1/meyad-tracker.git
cd meyad-tracker
npm install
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

Meyad builds to a completely static `dist/` folder and already uses `base: './'` in `vite.config.ts`, so it deploys cleanly to:

- **Vercel:** Import the GitHub repo (framework preset: *Vite*, build command: `npm run build`, output directory: `dist`).
- **Netlify:** Build command `npm run build`, publish directory `dist`.
- **GitHub Pages:** Deploy the built `dist/` folder directly (relative asset paths work under any repo subpath).

## Privacy & Data Safety

All warranties, custom family member names, service logs, and theme preferences are stored exclusively in your browser's `localStorage`. There is no backend, no user account, and no analytics/telemetry. Use the **Export** button regularly to save a JSON backup file so you can restore your data if you switch devices or clear browser storage.

## Local Development

See [DEVELOPMENT.md](DEVELOPMENT.md) for instructions on setting up this repository on another PC, project structure, architecture conventions, customization recipes, and the test/Git workflow.
