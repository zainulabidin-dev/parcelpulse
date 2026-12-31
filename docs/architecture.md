# Architecture
React+Vite SPA (client/) + Express REST API (server/) + shared constants (shared/).
Single-service production: Express serves client/dist and /api/v1 (Vercel/Render friendly).
State: in-memory seeded demo store without MONGODB_URI (labelled demo); with MONGODB_URI,
state loads/mirrors to MongoDB and Mongoose schemas (server/src/models) define all 39 models.
Realtime: Socket.IO authenticated branch/role rooms; REST polling fallback.
Business logic: services/ (lifecycle, pricing, eta, insights, store). Validation: Zod. Auth: JWT in HttpOnly cookie + bcrypt + RBAC middleware.
