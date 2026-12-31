# Deployment (NOT deployed — Zain approves after photo+video preview)
Frontend+API single service: build (npm run build), start (npm start), PORT env.
Vercel: import repo, build command npm run build, output client/dist, add serverless entry or
deploy API to Render/Railway and set CLIENT_ORIGIN + VITE API base. Simplest approved path:
Render/Railway Node service (npm start) + MongoDB Atlas MONGODB_URI + JWT_SECRET (32+ chars,
set by Zain in host dashboard, never in chat). Verify /api/v1/health, login, tracking after deploy.
Remove/rotate demo accounts before production. Set NODE_ENV=production for Secure cookies.
