import express from 'express';
import authRouter from './routes/auth.route.js';
import handoffRouter from './routes/handoff.route.js';
import safetyCheckInRouter from './routes/safety-check-in.route.js';
import instructionRouter from './routes/instruction.route.js';
import cookieParser from 'cookie-parser';
import { requestId, notFound, errorHandler } from './middleware/error.middleware.js';
import { globalApiLimiter } from './middleware/rate-limit.middleware.js';
import { env } from './config/env.js';
import docsRouter from './routes/docs.route.js';
import healthRouter from './routes/health.route.js';
import { securityHeaders, cors, requireTrustedOrigin } from './middleware/security.middleware.js';
import observability from './middleware/observability.middleware.js';

const app = express();

app.set('trust proxy', env.trustProxy);

app.use(requestId);
app.use(observability);
app.use(securityHeaders);
app.use(cors);
app.use('/health', healthRouter);
app.use(express.json({ limit: '300kb', strict: true }));
app.use(cookieParser());
app.use(requireTrustedOrigin);
app.use('/api', globalApiLimiter);
app.use('/api/docs', docsRouter);

app.use('/api/v1/auth', authRouter);
app.use('/api/v1/handoffs', handoffRouter);
app.use('/api/v1/safety-check-ins', safetyCheckInRouter);
app.use('/api/v1/instructions', instructionRouter);

app.use(notFound);
app.use(errorHandler);

export default app;
