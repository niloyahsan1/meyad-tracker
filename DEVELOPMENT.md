# Development Guide — Meyad

This guide covers setting up **Meyad** on another PC, understanding its architecture and conventions, making common customizations safely, and pushing updates back to GitHub.

## Prerequisites

- **Node.js** v20+ recommended (this project was built and verified with Node `v23.6.1` and npm `10.9.2`)
- **Git**
- A code editor such as VS Code

## Setting Up on a New PC

```bash
git clone https://github.com/niloyahsan1/meyad-tracker.git
cd meyad-tracker
npm install
npm run dev
```

Vite will start the dev server at `http://localhost:5173`.

*(Optional)* Configure your Git identity locally if you haven't set it globally on the new machine:

```bash
git config user.name "Your Name"
git config user.email "you@example.com"
```

## Project Structure

```text
meyad-tracker/
├── index.html                  # App entry HTML, Google Fonts, pre-paint dark-mode script
├── package.json                # Dependencies and npm scripts
├── tsconfig.json               # Strict TypeScript config
├── vite.config.ts              # Vite config (base: './', React + Tailwind v4 plugins)
├── public/
│   ├── icon.svg                # Minimalist shield app icon
│   ├── manifest.webmanifest    # PWA manifest
│   └── sw.js                   # Service worker (registered in production builds only)
└── src/
    ├── main.tsx                # React root & production service worker registration
    ├── index.css               # Tailwind v4 import, class-based dark variant, animations
    ├── App.tsx                 # Top-level state orchestration, modals, keyboard shortcuts
    ├── vite-env.d.ts           # Vite client type declarations
    ├── types/
    │   └── warranty.ts         # Core TypeScript types, enums, and threshold constants
    ├── utils/
    │   ├── dates.ts            # Timezone-safe YYYY-MM-DD math & status/progress metrics
    │   ├── dates.test.ts       # Unit tests for leap years, month-end clamping, thresholds
    │   ├── format.ts           # BDT currency formatting, tel: sanitizer, summary builder
    │   ├── ics.ts              # RFC 5545 .ics calendar alert generator & downloader
    │   ├── ics.test.ts         # Unit tests for alert lead-time and .ics escaping
    │   ├── storage.ts          # localStorage helpers & strict JSON backup import/export
    │   ├── storage.test.ts     # Unit tests for backup round-trip and validation errors
    │   ├── filterSort.ts       # Search, filter, sort, and dashboard count aggregations
    │   ├── filterSort.test.ts  # Unit tests for filters, search, sorting, and totals
    │   └── sampleData.ts       # 3 dynamic sample warranties relative to today's date
    ├── hooks/
    │   ├── useTheme.ts         # Light/dark toggle synced with localStorage & <html>.dark
    │   ├── useToast.ts         # Auto-dismissing toast notification queue
    │   └── useWarranties.ts    # CRUD, service logs, custom owners, sample & backup state
    └── components/
        ├── Header.tsx              # Sticky top bar (Export, Import, Theme, Add Warranty)
        ├── DashboardSummary.tsx    # 4 clickable summary KPI cards
        ├── FilterBar.tsx           # Search input, Category/Sort selects, Status & Owner chips
        ├── WarrantyCard.tsx        # Warranty list card with progress bar & quick actions
        ├── WarrantyDetailModal.tsx # Slide-over detail drawer & inline Service Log CRUD
        ├── WarrantyFormModal.tsx   # 30-second Add/Edit modal with duration preset buttons
        ├── ConfirmDialog.tsx       # Confirmation modal for deletes and JSON imports
        ├── EmptyState.tsx          # First-load empty state & filtered-empty state
        └── ToastContainer.tsx      # Toast notifications overlay
```

## Architecture & Key Conventions

Keep these four rules in mind when modifying the codebase:

### 1. Tailwind CSS v4 Class-Based Dark Mode
Tailwind v4 defaults to `prefers-color-scheme` unless told otherwise. Class-based toggling relies on:
- `@custom-variant dark (&:where(.dark, .dark *));` in `src/index.css`
- The inline pre-paint script in `index.html` that reads `localStorage.getItem('meyad_theme')` before React mounts (prevents light/dark flicker)
- `src/hooks/useTheme.ts`, which toggles `.dark` on `document.documentElement`

Do **not** remove the `@custom-variant dark` rule from `src/index.css`, or the Light/Dark toggle button will stop applying `dark:` styles.

### 2. Timezone-Safe Date Math
Never pass `'YYYY-MM-DD'` strings directly into `new Date('YYYY-MM-DD')` or call `.toISOString().slice(0, 10)` for local dates—those shift dates by UTC offset in timezones like `UTC+6`.

Always use the integer-based helpers in `src/utils/dates.ts`:
- `getTodayDateString()` — local `YYYY-MM-DD`
- `parseDateParts()` / `isValidDateString()` — strict calendar validation
- `addMonthsClamped()` — handles leap years and month-end dates (`2024-02-29 + 1y -> 2025-02-28`, `2026-08-31 + 6m -> 2027-02-28`)
- `addDays()` / `diffDays()` — UTC-normalized integer day arithmetic
- `getWarrantyMetrics()` — returns `daysRemaining`, `totalDays`, `percentRemaining`, `status`, and display labels

### 3. `localStorage` Keys & Backup Compatibility
The app persists data under three keys (defined in `src/utils/storage.ts`):

| Key | Purpose |
| --- | --- |
| `meyad_items_v1` | JSON array of `WarrantyItem` objects |
| `meyad_owners_v1` | JSON array of custom family member names |
| `meyad_theme` | `'light'` or `'dark'` |

The JSON backup format (`MeyadBackupData`) is:

```json
{
  "version": 1,
  "exportedAt": "2026-12-30T00:00:00.000Z",
  "owners": ["Mom"],
  "items": []
}
```

If you add new optional fields to `WarrantyItem`, give them safe defaults inside `normalizeItem()` in `src/utils/storage.ts` so older JSON backups continue to import cleanly.

### 4. PWA & Service Worker Caching
- `public/sw.js` only registers when `import.meta.env.PROD` is `true`, so it will not interfere with `npm run dev`.
- It uses **network-first** for navigation requests and **cache-first** for static assets.
- If you modify `public/icon.svg`, `public/manifest.webmanifest`, or want to invalidate cached assets for returning PWA users, bump `CACHE_NAME` in `public/sw.js` (e.g., `'meyad-cache-v2'`).

## Common Customization Recipes

- **Change categories, warranty types, default owners, or thresholds:**
  Edit `src/types/warranty.ts`:
  - `WARRANTY_CATEGORIES`
  - `WARRANTY_TYPES`
  - `DEFAULT_OWNERS`
  - `DURATION_PRESETS`
  - `EXPIRING_SOON_DAYS` (default: `60`)
  - `ALERT_LEAD_DAYS` (default: `14`)
- **Change currency symbol or grouping:**
  Update `bdtFormatter` and `formatBDT()` in `src/utils/format.ts`.
- **Customize the 3 sample warranties:**
  Edit `createSampleItems()` in `src/utils/sampleData.ts`. Dates are computed dynamically relative to today, so samples always demonstrate one Active, one Expiring Soon, and one Expired item.
- **Adjust `.ics` reminder time or event content:**
  Edit `generateWarrantyIcs()` in `src/utils/ics.ts` (currently scheduled at `09:00–09:30` local floating time with a `PT0M` display alarm).

## Testing & Verification Workflow

Before committing and pushing changes, run all three checks:

```bash
npm run test
npm run typecheck
npm run build
```

You can also inspect the production bundle (including service worker registration) with:

```bash
npm run preview
```

## Git Workflow Across PCs

1. **Pull latest changes before editing:**
   ```bash
   git pull origin main
   ```
2. **Make your edits** and run `npm run test`, `npm run typecheck`, and `npm run build`.
3. **Commit and push:**
   ```bash
   git status
   git add .
   git commit -m "describe your change"
   git push origin main
   ```
4. **If `package.json` or `package-lock.json` changed** when pulling on another PC, run `npm install` before starting `npm run dev`.
