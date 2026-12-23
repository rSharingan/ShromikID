import express from 'express';
import cors from 'cors';
import morgan from 'morgan';
import dotenv from 'dotenv';

import authRoutes from './routes/auth.routes.js';
import workerRoutes from './routes/worker.routes.js';
import employerRoutes from './routes/employer.routes.js';
import jobRoutes from './routes/job.routes.js';
import temporaryJobs from './routes/temporary.routes.js';
import applicationRoutes from './routes/application.routes.js';
import adminRoutes from './routes/admin.routes.js';
import experienceRoutes from './routes/experience.routes.js';
import recommendationRoutes from './routes/recommendation.routes.js';
import { validateProductionConfig } from './lib/jwt.js';

dotenv.config();
validateProductionConfig();

const app = express();
const PORT = process.env.PORT || 5000;

// CORS: restrict to CORS_ORIGIN (comma-separated) in production; permissive in local dev
const allowedOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const corsOptions =
  allowedOrigins.length > 0
    ? {
        origin: (origin, callback) => {
          // Allow same-origin / server-to-server requests with no Origin header
          if (!origin || allowedOrigins.includes(origin)) {
            callback(null, true);
            return;
          }
          callback(new Error(`Origin ${origin} is not allowed by CORS`));
        },
        credentials: true,
      }
    : process.env.NODE_ENV === 'production'
    ? { origin: false, credentials: true }
    : { origin: true, credentials: true };

// Middlewares
app.use(cors(corsOptions));
app.use(express.json({ limit: '2mb' }));
app.use(morgan('dev'));

// Health check
app.get('/api/health', (req, res) => {
  res.status(200).json({
    status: 'ok',
    message: 'ShramikID Backend API is running smoothly',
    timestamp: new Date().toISOString(),
    version: '1.0.0',
  });
});

// Mount Routes
app.use('/api/auth', authRoutes);
app.use('/api/workers', workerRoutes);
app.use('/api/employers', employerRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/temporary-jobs', temporaryJobs);
app.use('/api/applications', applicationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/experiences', experienceRoutes);
app.use('/api/recommendations', recommendationRoutes);

// 404 Handler for API routes
app.use('/api/*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `Endpoint ${req.originalUrl} not found.`,
  });
});

// Global Error Handler
app.use((err, req, res, next) => {
  console.error('Unhandled server error:', err);
  res.status(err.status || 500).json({
    success: false,
    message: err.message || 'Internal Server Error',
    error: process.env.NODE_ENV === 'development' ? err.stack : undefined,
  });
});

app.listen(PORT, () => {
  console.log(`\nShramikID API Server is listening on http://localhost:${PORT}`);
  console.log(`Healthcheck: http://localhost:${PORT}/api/health\n`);
});
