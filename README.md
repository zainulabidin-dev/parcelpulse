# ParcelPulse

**Every Parcel. Every Mile. In Sync.**

Premium full-stack MERN logistics, parcel tracking and smart courier management platform built from Zain's Ultimate Master Development Prompt (31 Dec 2026).

## Run locally

```bash
npm install
cp .env.example .env   # optional; defaults run in labelled demo mode
npm run build
npm start              # http://localhost:4100
```

Development: `npm run dev` (API on 4100) and `npm run dev:client` (Vite on 5173, proxies /api).

Tests: `npm test` · Verification: `npm run verify` (server running)

## Demo mode (honest labelling)

Without `MONGODB_URI`, ParcelPulse runs a **clearly labelled in-memory seeded demo store** (24 demo shipments, 4 demo hubs, demo accounts). Demo data may reset on restart. Set `MONGODB_URI` (MongoDB Atlas) and state persists to MongoDB; Mongoose schemas for all 39 prompt models live in `server/src/models/`.

Demo accounts (password `Demo@1234` for all, labelled demo — remove before production):

| Role | Email |
|---|---|
| Super Admin | admin@parcelpulse.demo |
| Branch Manager | manager@parcelpulse.demo |
| Operations | ops@parcelpulse.demo |
| Rider | rider@parcelpulse.demo |
| Support | support@parcelpulse.demo |
| Customer | customer@parcelpulse.demo |
| Merchant | merchant@parcelpulse.demo |

Demo tracking ID: `PP260109PK` (public, no login).

## What works end-to-end

Public privacy-filtered tracking with timeline/ETA/QR/barcode/receipt · cookie auth + backend RBAC for 7 roles · shipment wizard (multi-package, volumetric pricing, invoice, label) · validated lifecycle engine + audit + exceptions · dispatch heuristic + rider assignment · branches/hubs/warehouse scanning/transfers/manifests · rider portal with POD signature/photo/COD · customer portal (addresses, pickup, tickets, reschedule) · merchant bulk CSV import with row errors, API keys, webhooks · finance invoices/COD reconcile/settlement/refunds with duplicate prevention · in-app notifications · SLA/pricing config · rule-based risk alerts + insights (labelled) · reports with CSV export · command palette (Ctrl+K) · light/dark theme · Leaflet/OSM planned-route map (no fake GPS) · lazy Three.js exploded parcel.

## Configuration-required (system ready, credentials later)

Per Zain's instruction (31 Dec 2026): SMS, WhatsApp, SMTP email, AI provider, Cloudinary, Shopify/WooCommerce have complete frontend screens, backend abstraction (`server/src/integrations/providers.js`), env config and documented integration points. Add provider APIs/keys later to switch them on. Nothing is fake-sent; in-app notifications work for real. See `docs/integrations.md`.

## Docs

`docs/IMPLEMENTATION_REPORT.md` (complete/partial/config-required per prompt section), `docs/DESIGN_TOOLS.md`, `docs/architecture.md`, `docs/api-documentation.md`, `docs/database-schema.md`, `docs/rbac.md`, `docs/shipment-lifecycle.md`, `docs/integrations.md`, `docs/deployment.md`, `docs/testing.md`.

Photos: Pexels (remote, credited in footer). Maps: OpenStreetMap contributors. Fonts: Inter via Google Fonts.
