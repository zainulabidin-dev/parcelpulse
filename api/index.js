// Vercel serverless entry point. The same Express app used by the local
// server (server/src/server.js) runs here as a single function; the React
// client build is served as static files from the same deployment, so the
// browser talks to /api on the same origin. Socket.IO is not used on
// serverless — the REST API is the working path (polling fallback).
//
// Without MONGODB_URI the app uses the labelled in-memory seeded demo
// store: demo data re-seeds on cold start and changes may reset between
// invocations. Set MONGODB_URI and JWT_SECRET in Vercel project settings
// for persistent production data. Never commit real secrets.
import { createApp } from '../server/src/app.js';
import { initDb } from '../server/src/services/store.js';

let appPromise;
function getApp() {
  if (!appPromise) {
    appPromise = (async () => {
      await initDb();
      return createApp();
    })();
  }
  return appPromise;
}

export default async function handler(req, res) {
  const app = await getApp();
  return app(req, res);
}
