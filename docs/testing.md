# Testing
npm test — node:test suites: unit (pricing/volumetric/lifecycle/ETA), integration
(health, tracking privacy, login, shipment create, invalid/valid transitions, bulk CSV,
dashboard, COD duplicate prevention), security (401 unauth, wrong password, customer finance 403,
own-shipments scoping, rider branch-create 403, no admin self-registration).
Result 31 Dec 2026: 20/20 pass. Production build: passes (Three.js lazy chunk ~752kB).
Preview: scripts/preview.mjs screenshots + tour recording, frames visually inspected.
