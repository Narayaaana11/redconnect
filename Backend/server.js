import express from 'express';
import http from 'http';
import { randomUUID } from 'node:crypto';
import cors from 'cors';
import dotenv from 'dotenv';
import { Server as SocketServer } from 'socket.io';
import connectDB, { disconnectDB } from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import requestRoutes from './routes/requestRoutes.js';
import donorRoutes from './routes/donorRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import { initSocket } from './socket/notificationSocket.js';

dotenv.config();

const app = express();
const server = http.createServer(app);

const PORT = process.env.PORT || 5001;
const CORS_ORIGIN = process.env.CORS_ORIGIN || 'http://localhost:8080';
const CORS_ORIGINS = CORS_ORIGIN.split(',').map((origin) => origin.trim()).filter(Boolean);
const CORS_ORIGIN_OPTION = CORS_ORIGINS.includes('*') ? true : CORS_ORIGINS;
const WEAK_JWT_SECRETS = new Set(['change_me', 'your_jwt_secret', 'jwt_secret', 'secret']);

const validateEnvironment = () => {
  const jwtSecret = String(process.env.JWT_SECRET || '').trim();
  if (!jwtSecret) {
    throw new Error('Missing required environment variable: JWT_SECRET');
  }

  if (WEAK_JWT_SECRETS.has(jwtSecret.toLowerCase())) {
    console.warn('Warning: JWT_SECRET appears weak. Use a long random value before production use.');
  }
};

app.use(
  cors({
    origin: CORS_ORIGIN_OPTION,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'],
    credentials: true,
  }),
);
app.use(express.json());
app.use((req, res, next) => {
  const incomingRequestId = req.headers['x-request-id'];
  const requestId =
    typeof incomingRequestId === 'string' && incomingRequestId.trim()
      ? incomingRequestId.trim()
      : randomUUID();

  req.requestId = requestId;
  res.setHeader('x-request-id', requestId);
  next();
});

app.get('/health', (_, res) => res.json({ status: 'ok' }));

app.use('/api/auth', authRoutes);
app.use('/api/requests', requestRoutes);
app.use('/api/donors', donorRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/notifications', notificationRoutes);

app.use((err, req, res, _next) => {
  const requestId = req.requestId || randomUUID();
  const status = Number.isInteger(err?.status) && err.status >= 400 && err.status <= 599 ? err.status : 500;
  const isInternalError = status >= 500;
  const message = isInternalError ? 'Internal Server Error' : err?.message || 'Request failed';

  console.error(`[${requestId}]`, err);

  const payload = {
    message,
    requestId,
    error: {
      code: err?.code || (isInternalError ? 'INTERNAL_ERROR' : 'REQUEST_ERROR'),
      message,
      requestId,
    },
  };

  if (!isInternalError && err?.details) {
    payload.error.details = err.details;
  }

  res.status(status).json(payload);
});

let shuttingDown = false;
const shutdownServer = (reason, error) => {
  if (shuttingDown) return;
  shuttingDown = true;

  if (error) {
    console.error(`Shutting down due to ${reason}:`, error);
  } else {
    console.log(`Received ${reason}. Shutting down server...`);
  }

  const exitCode = error ? 1 : 0;

  const closeResources = async () => {
    try {
      await disconnectDB();
    } catch (disconnectError) {
      console.error('Error while disconnecting database:', disconnectError);
      process.exitCode = 1;
      return;
    }

    process.exitCode = exitCode;
  };

  if (!server.listening) {
    void closeResources();
    return;
  }

  server.close((closeError) => {
    if (closeError) {
      console.error('Error during server shutdown:', closeError);
      process.exitCode = 1;
      return;
    }

    void closeResources();
  });

  setTimeout(() => {
    if (!server.listening) return;

    console.error('Server shutdown timed out; forcing socket close.');
    server.close();
    process.exitCode = exitCode;
  }, 5000).unref();
};

const start = async () => {
  validateEnvironment();

  await connectDB(process.env.MONGODB_URI);
  initSocket(
    new SocketServer(server, {
      cors: { origin: CORS_ORIGIN_OPTION, methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] },
    }),
  );

  server.listen(PORT, () => {
    console.log(`RedConnect backend running on http://localhost:${PORT}`);
  });
};

process.on('unhandledRejection', (reason) => {
  console.error('Unhandled promise rejection:', reason);
});

process.on('uncaughtException', (error) => {
  shutdownServer('uncaughtException', error);
});

process.on('SIGTERM', () => {
  shutdownServer('SIGTERM');
});

process.on('SIGINT', () => {
  shutdownServer('SIGINT');
});

start().catch((err) => {
  console.error('Failed to start server', err);
  process.exitCode = 1;
});
