import express from 'express';
import cors from 'cors';
import { config } from './config';
import { createRouter } from './api/routes';
import { pollingScheduler } from './scheduler/polling.scheduler';
import winston from 'winston';

// ─── Logger Setup ─────────────────────────────────────────────
const logger = winston.createLogger({
  level: config.logLevel,
  format: winston.format.combine(
    winston.format.colorize(),
    winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
    winston.format.printf(({ timestamp, level, message }) => {
      return `[${timestamp}] ${level}: ${message}`;
    }),
  ),
  transports: [new winston.transports.Console()],
});

// ─── Express App ──────────────────────────────────────────────
const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request logging middleware
app.use((req, _res, next) => {
  logger.debug(`${req.method} ${req.path}`);
  next();
});

// API routes
app.use('/api', createRouter());

// Global error handler
app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  logger.error(`Unhandled error: ${err.message}`, { stack: err.stack });
  res.status(500).json({
    success: false,
    error: {
      code: 'INTERNAL_ERROR',
      message: config.nodeEnv === 'production'
        ? 'An internal error occurred'
        : err.message,
    },
    timestamp: new Date().toISOString(),
  });
});

// ─── Server Startup ───────────────────────────────────────────
const PORT = config.port;

app.listen(PORT, () => {
  logger.info(`🚀 SILN Backend running on port ${PORT}`);
  logger.info(`   Environment: ${config.nodeEnv}`);
  logger.info(`   Health check: http://localhost:${PORT}/api/health`);

  // Start background schedulers
  pollingScheduler.startEnRouteMonitoringLoop();
  logger.info('   Background schedulers started');
});

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received — shutting down gracefully');
  pollingScheduler.stopAll();
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received — shutting down');
  pollingScheduler.stopAll();
  process.exit(0);
});

export default app;
