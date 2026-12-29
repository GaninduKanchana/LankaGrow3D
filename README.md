# LankaGrow 3D — Sri Lanka Agricultural Information System

**Data source: Department of Agriculture, Sri Lanka** (`apiweb.doa.gov.lk` / `data.doa.gov.lk`)

An interactive 3D Agricultural Information System that retrieves live public agricultural data from the **Department of Agriculture, Sri Lanka (CROPIX API Gateway)** and presents it through an animated 3D Sri Lanka island atlas, interactive cultivation charts, and a searchable crop & district explorer.

## Features

- **Interactive 3D Sri Lanka Agricultural Atlas**: Built with Three.js & React Three Fiber featuring all 9 extruded Sri Lankan provinces, animated Indian Ocean water, drifting monsoon clouds, harvest particles, Yala/Maha seasonal lighting modes, and rising 3D cultivation towers driven directly by live DOA province totals.
- **7 Live Public DOA Endpoints**:
  1. `/cropix/api/v1/crop-details/crops?page=0&size=100` — Crop catalog & agronomic specifications
  2. `/cropix/api/v1/crop-details/crop-categories` — Official DOA crop categories
  3. `/cropix/api/v1/crop-details/crop-varieties/all-crop-varieties` — 700+ certified crop varieties
  4. `/cropix/api/v1/admin-divisions/provinces` — Official 9 provinces
  5. `/cropix/api/v1/geo-data/agriculture-seasons/all-seasons` — Official Yala & Maha seasons
  6. `/cropix/api/v1/historical-district-crop-cultivations/province-crop-summary/{cropId}` — Province-wise cultivation totals
  7. `/cropix/api/v1/historical-district-crop-cultivations/district-comparison-cultivation-per-year/cropId/{cropId}/year/{year}` & `/cropix/api/v1/historical/crop-cultivations/cropId/{cropId}` — 24-district Yala vs. Maha comparisons & 16-year monthly history
- **Search, Filter & Sort**: Full crop explorer (card + table views) with instant search, category & crop type filters, sorting, and an agronomic detail modal, plus searchable/sortable district breakdown.
- **Interactive Charts**: 16-year Yala vs. Maha cultivation area chart, 12-month seasonal cultivation calendar, and top-district comparison chart.
- **Trilingual Interface**: Instant switching between **English**, **සිංහල (Sinhala)**, and **தமிழ் (Tamil)**.
- **Two-Layer Response Caching**: 15-minute server-side TTL cache and browser `localStorage` cache to minimize API calls and protect DOA rate limits, plus manual refresh, loading states, and friendly error recovery.
- **Responsive Layout**: Works smoothly across desktop and mobile viewports.

## Environment Variables (No Public API Keys)

Public DOA endpoints require no credentials. If you later connect registered DOA endpoints, set server-only environment variables (never commit `.env` or put keys in client code):

```env
DOA_API_BASE_URL=http://data.doa.gov.lk
DOA_API_KEY=your_optional_registered_key
```

## Running Locally

```bash
npm install
npm run dev
```

Run unit tests:

```bash
npm test
```

## Tech Stack

- **TanStack Start** (React 19 + TypeScript + Server Functions)
- **Three.js** + **React Three Fiber** + **Drei** (3D interactive Sri Lanka atlas)
- **Recharts** (interactive cultivation & seasonal charts)
- **Tailwind CSS v4**
