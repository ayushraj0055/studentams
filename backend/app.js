import path from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { testConnection } from './config/db.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import academicRoutes from './routes/academicRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import attendanceRoutes from './routes/attendanceRoutes.js';
import authRoutes from './routes/authRoutes.js';
import facultyRoutes from './routes/facultyRoutes.js';
import marksRoutes from './routes/marksRoutes.js';
import studentRoutes from './routes/studentRoutes.js';
import timetableRoutes from './routes/timetableRoutes.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export function createApp() {
  const app = express();

  app.use(helmet({ contentSecurityPolicy: false }));
  app.use(
    cors({
      origin: env.clientOrigin === '*' ? true : env.clientOrigin,
      credentials: true,
    })
  );
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', async (_req, res) => {
    let mysqlConnected = false;
    let dbError = null;
    try {
      await Promise.race([
        testConnection(),
        new Promise((_, reject) => setTimeout(() => reject(new Error('MySQL health check timeout')), 1500)),
      ]);
      mysqlConnected = true;
    } catch (err) {
      dbError = err.message;
    }
    res.json({
      status: 'ok',
      service: 'student-ams-api',
      mysqlConnected,
      dbError,
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/students', studentRoutes);
  app.use('/api/faculty', facultyRoutes);
  app.use('/api/academic', academicRoutes);
  app.use('/api/attendance', attendanceRoutes);
  app.use('/api/marks', marksRoutes);
  app.use('/api/timetable', timetableRoutes);
  app.use('/api/admin', adminRoutes);

  if (process.env.SERVE_FRONTEND === 'true') {
    const distDir = path.resolve(__dirname, '../frontend/dist');
    app.use(express.static(distDir));
    app.get(/^\/(?!api(?:\/|$)).*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
