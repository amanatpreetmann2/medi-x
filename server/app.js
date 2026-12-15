import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import nodemailer from 'nodemailer';
import path from 'path';
import { fileURLToPath } from 'url';

import { connectDB, isDatabaseConnected } from './config/db.js';
import { protect } from './middleware/authMiddleware.js';
import { seedDemoPatientsIfMissing } from './utils/seedDemoData.js';
import authRoutes from './routes/authRoutes.js';
import patientRoutes from './routes/patientRoutes.js';
import appointmentRoutes from './routes/appointmentRoutes.js';
import medicationRoutes from './routes/medicationRoutes.js';
import healthRecordRoutes from './routes/healthRecordRoutes.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173,http://127.0.0.1:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

const LOCAL_DEV_ORIGIN_RE = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i;

app.use(
  cors((req, callback) => {
    const origin = req.header('Origin');
    const host = req.header('Host');
    const sameOriginHttps = host ? `https://${host}` : null;
    const sameOriginHttp = host ? `http://${host}` : null;

    if (
      !origin ||
      allowedOrigins.includes(origin) ||
      origin === sameOriginHttps ||
      origin === sameOriginHttp ||
      (process.env.VERCEL === '1' && /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin)) ||
      (process.env.NODE_ENV !== 'production' && LOCAL_DEV_ORIGIN_RE.test(origin))
    ) {
      return callback(null, { origin: true, credentials: true });
    }

    return callback(new Error(`CORS origin not allowed: ${origin}`));
  })
);

app.use(express.json({ limit: '1mb' }));

// Health & Status endpoint
app.get('/api/status', (_req, res) => {
  const isSmtpConfigured = Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
  res.json({
    status: 'online',
    databaseConnected: isDatabaseConnected(),
    smtpConfigured: isSmtpConfigured,
    smtpHost: process.env.SMTP_HOST || 'Not Configured (Demo Mode Active)',
    timestamp: new Date().toISOString()
  });
});

// Optional SMTP Email delivery endpoint
app.post('/api/send-email', protect, async (req, res) => {
  const { to, subject, html, text } = req.body;
  if (!to || !subject) {
    return res.status(400).json({ error: 'Recipient address (to) and subject are required.' });
  }

  const host = process.env.SMTP_HOST;
  const port = parseInt(process.env.SMTP_PORT || '587', 10);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !user || !pass) {
    return res.status(200).json({
      success: true,
      mode: 'demo_outbox',
      message: 'Demo mode: no email was sent. The notification will be recorded in the local app log.'
    });
  }

  try {
    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass }
    });

    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM || `"Medix Healthcare" <${user}>`,
      to,
      subject,
      text: text || '',
      html: html || ''
    });

    return res.status(200).json({
      success: true,
      mode: 'live_smtp',
      messageId: info.messageId,
      message: `Email successfully delivered via SMTP to ${to}`
    });
  } catch (error) {
    console.error('[SMTP Error]', error.message);
    return res.status(500).json({
      success: false,
      mode: 'smtp_failed',
      message: 'SMTP delivery failed. No email was sent; check the server email configuration.'
    });
  }
});

// Core REST API Routes
app.use('/api/auth', authRoutes);
app.use('/api/patients', patientRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/medicines', medicationRoutes);
app.use('/api/medications', medicationRoutes);
app.use('/api/health-records', healthRecordRoutes);

// 404 & Global Error Handlers
app.use(notFound);
app.use(errorHandler);

let initPromise = null;
let seededThisRuntime = false;

export async function ensureInitialized() {
  if (isDatabaseConnected() && seededThisRuntime) {
    return true;
  }

  if (!initPromise) {
    initPromise = (async () => {
      const connected = isDatabaseConnected() || (await connectDB());
      if (connected && !seededThisRuntime) {
        try {
          await seedDemoPatientsIfMissing();
          seededThisRuntime = true;
          console.log('[Seed] Evaluation demo patients verified in MongoDB.');
        } catch (seedErr) {
          console.error('[Seed] Error seeding demo patients:', seedErr.message);
        }
      } else if (!connected) {
        console.warn('[Server] Starting API server without an active MongoDB connection. Configure MONGODB_URI.');
      }
      return connected;
    })().finally(() => {
      initPromise = null;
    });
  }

  return initPromise;
}

export default app;
