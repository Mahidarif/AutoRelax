import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import connectDB from './config/db.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';
import userRoutes from './routes/userRoutes.js';
import productRoutes from './routes/productRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import contactRoutes from './routes/contactRoutes.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const app = express();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Trust Render / Vercel / reverse proxy headers for accurate client IP & rate limiting
app.set('trust proxy', 1);

// Security HTTP headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: false, // Keep false to allow embedded Google Maps iframe & Unsplash images cleanly
  })
);

// Multi-origin CORS (comma-separated CLIENT_URL; automatically allows both www and apex variants)
const allowedOrigins = Array.from(
  new Set(
    (process.env.CLIENT_URL || 'http://localhost:5173')
      .split(',')
      .map((o) => o.trim().replace(/\/+$/, ''))
      .filter(Boolean)
      .flatMap((origin) => {
        try {
          const parsed = new URL(origin);
          if (parsed.hostname === 'localhost' || /^\d+\.\d+\.\d+\.\d+$/.test(parsed.hostname)) {
            return [origin];
          }
          const altHost = parsed.hostname.startsWith('www.')
            ? parsed.hostname.slice(4)
            : `www.${parsed.hostname}`;
          const altOrigin = `${parsed.protocol}//${altHost}${parsed.port ? `:${parsed.port}` : ''}`;
          return [origin, altOrigin];
        } catch {
          return [origin];
        }
      })
  )
);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);

// Rate limiting
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many authentication attempts. Please try again in 15 minutes.' },
});

const orderLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Too many requests. Please slow down and try again shortly.' },
});

// Ensure MongoDB connection is established (serverless-safe for Vercel)
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    next(err);
  }
});

// Scoped larger JSON payload ONLY for product upload routes (base64 images up to 2 MB)
app.use(
  '/api/products',
  express.json({ limit: '3mb' }),
  express.urlencoded({ limit: '3mb', extended: true }),
  productRoutes
);

// Strict default body size limit for all other API routes
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ limit: '100kb', extended: true }));

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', message: 'MERN E-Commerce API is running' });
});

app.use('/api/users/login', authLimiter);
app.use('/api/users/register', authLimiter);
app.use('/api/admin/change-password', authLimiter);
app.use('/api/orders', orderLimiter);
app.use('/api/payments/jazzcash/initiate', orderLimiter);
app.use('/api/contact', orderLimiter);

app.use('/api/users', userRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/contact', contactRoutes);

// Serve frontend files only when a local frontend build exists (monolith mode)
const frontendPath = path.join(__dirname, '../frontend/dist');
const frontendIndexPath = path.join(frontendPath, 'index.html');

if (process.env.NODE_ENV === 'production' && !process.env.VERCEL && fs.existsSync(frontendIndexPath)) {
  app.use(express.static(frontendPath));

  app.get(/(.*)/, (req, res) => {
    res.sendFile(frontendIndexPath);
  });
} else {
  app.get('/', (req, res) => {
    res.json({ status: 'ok', message: 'MERN E-Commerce API is running' });
  });
}

app.use(notFound);
app.use(errorHandler);

if (!process.env.VERCEL) {
  connectDB();
  const PORT = process.env.PORT || 5000;
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

export default app;
