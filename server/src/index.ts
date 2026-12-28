import 'dotenv/config';
import express, { Request, Response } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';
import fs from 'fs';
import { bootstrapDatabase } from './db/bootstrap';
import { prisma } from './db/prisma';
import authRoutes from './routes/auth';
import interceptorRoutes from './routes/interceptor';
import dashboardRoutes from './routes/dashboard';
import toolsRoutes from './routes/tools';
import policiesRoutes from './routes/policies';
import auditLogsRoutes from './routes/auditLogs';

// ShadowGuard AI — Enterprise AI Governance Platform API Server (Entry ID: SA-FYVGX)

const app = express();
const PORT = Number(process.env.PORT || 4000);

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginEmbedderPolicy: false,
  })
);

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim())
  .filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin) || process.env.NODE_ENV === 'production') {
        callback(null, true);
      } else {
        callback(null, true);
      }
    },
    credentials: true,
  })
);

app.use(express.json({ limit: '2mb' }));
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// Health Check Endpoint
app.get('/api/health', async (_req: Request, res: Response) => {
  try {
    const toolCount = await prisma.aiTool.count();
    const policyCount = await prisma.governancePolicy.count();
    res.json({
      status: 'ok',
      service: 'ShadowGuard AI',
      entryId: 'SA-FYVGX',
      database: 'connected',
      stats: { tools: toolCount, policies: policyCount },
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('[Health Check Error]', err);
    res.status(503).json({ status: 'degraded', database: 'disconnected' });
  }
});

// Core Platform API Routes
app.use('/api/auth', authRoutes);
app.use('/api/interceptor', interceptorRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/tools', toolsRoutes);
app.use('/api/policies', policiesRoutes);
app.use('/api/audit-logs', auditLogsRoutes);

// Serve compiled React SPA in single-service production deployment
const clientDistPath = path.resolve(__dirname, '../../client/dist');
if (fs.existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));
  app.get('*', (req: Request, res: Response) => {
    if (req.path.startsWith('/api')) {
      res.status(404).json({ error: 'API endpoint not found.' });
      return;
    }
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

async function startServer() {
  try {
    await bootstrapDatabase();
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`[ShadowGuard AI | SA-FYVGX] Server listening on http://0.0.0.0:${PORT}`);
    });
  } catch (err) {
    console.error('[ShadowGuard AI] Fatal startup error:', err);
    process.exit(1);
  }
}

startServer();
