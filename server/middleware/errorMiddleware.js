import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { connectDB, isDatabaseConnected } from '../config/db.js';
import { seedDemoPatientsIfMissing } from '../utils/seedDemoData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = path.resolve(__dirname, '../.env');

let pendingReconnect = null;

/**
 * Guard endpoints that require an active MongoDB Atlas connection.
 * If disconnected, reloads server/.env and attempts a reconnect once so edits to .env take effect seamlessly.
 */
export async function requireDatabase(_req, res, next) {
  if (isDatabaseConnected()) {
    return next();
  }

  try {
    if (!pendingReconnect) {
      pendingReconnect = (async () => {
        dotenv.config({ path: envPath, override: true });
        const ok = await connectDB();
        if (ok) {
          await seedDemoPatientsIfMissing();
          console.log('[Seed] Evaluation demo patients verified in MongoDB.');
        }
        return ok;
      })().finally(() => {
        pendingReconnect = null;
      });
    }

    const connected = await pendingReconnect;
    if (connected && isDatabaseConnected()) {
      return next();
    }
  } catch (err) {
    console.error('[MongoDB] Reconnect attempt failed:', err.message);
  }

  return res.status(503).json({
    success: false,
    message:
      'MongoDB Atlas is not connected yet. Paste your real MONGODB_URI into server/.env and try again.'
  });
}

export function notFound(req, res, _next) {
  res.status(404).json({
    success: false,
    message: `API route not found: ${req.method} ${req.originalUrl}`
  });
}

export function errorHandler(err, _req, res, _next) {
  let statusCode = res.statusCode && res.statusCode !== 200 ? res.statusCode : 500;
  let message = err.message || 'Internal Server Error';

  if (err.name === 'CastError') {
    statusCode = 400;
    message = 'Invalid record identifier format.';
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    message = Object.values(err.errors)
      .map((e) => e.message)
      .join(', ');
  } else if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    message = `An account with this ${field} already exists.`;
  }

  res.status(statusCode).json({
    success: false,
    message
  });
}
