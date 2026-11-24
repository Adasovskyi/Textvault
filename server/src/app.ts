import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './shared/config/env';
import identityRoutes from './modules/identity/identity.routes';
import storageRoutes from './modules/storage/storage.routes';
import cryptoRoutes from './modules/crypto/crypto.routes';
import auditRoutes from './modules/audit/audit.routes';
import { errorHandler } from './shared/middleware/error.middleware';

const app = express();

app.use(helmet());
app.use(
    cors({
        origin: env.CORS_ORIGIN,
        methods: ['GET', 'POST', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization'],
    })
);
app.use(express.json({ limit: '10mb' }));

app.use('/api/auth', identityRoutes);
app.use('/api/storage', storageRoutes);
app.use('/api/crypto', cryptoRoutes);
app.use('/api/audit', auditRoutes);

app.get('/api/health', (_req, res) => {
    res.status(200).json({
        status: 'OK',
        architecture: 'Modular Monolith',
        modules: ['identity', 'storage', 'crypto', 'audit'],
    });
});

app.use(errorHandler);

export default app;