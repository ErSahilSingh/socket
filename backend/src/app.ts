import express from 'express';
import cors from 'cors';
import { sessionRoutes } from './routes/sessionRoutes.js';

const corsOrigin = process.env.CORS_ORIGIN;
if (!corsOrigin) {
  throw new Error('CORS_ORIGIN environment variable is required');
}

export const app = express();

app.use(
  cors({
    origin: corsOrigin,
    credentials: true,
  }),
);
app.use(express.json());

app.use('/api/session', sessionRoutes);
app.use('/session', sessionRoutes);
