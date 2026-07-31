import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import type { Express } from 'express';
import helmet from 'helmet';

import type { ApiResponse } from '@eduquest/shared';

import { env } from './config/env.js';
import { errorHandlerMiddleware } from './middlewares/errorHandler.middleware.js';
import authRoutes from './routes/auth.routes.js';
import leaderboardRoutes from './routes/leaderboard.routes.js';
import rewardRoutes from './routes/reward.routes.js';
import teacherRoutes from './routes/teacher.routes.js';
import testRoutes from './routes/test.routes.js';
import testAttemptRoutes from './routes/testAttempt.routes.js';
import userRoutes from './routes/user.routes.js';

/**
 * Builds the Express application without starting it — kept separate from
 * `server.ts` so integration tests can import `createApp()` and exercise
 * routes with `supertest` without binding a real port.
 */
export function createApp(): Express {
  const app = express();

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(
    cors({
      origin: env.CORS_ORIGIN,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());

  app.get('/health', (_request, response) => {
    const body: ApiResponse<{ status: 'ok' }> = { success: true, data: { status: 'ok' } };
    response.status(200).json(body);
  });

  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/users', userRoutes);
  app.use('/api/v1/teachers', teacherRoutes);
  app.use('/api/v1/tests', testRoutes);
  app.use('/api/v1', testAttemptRoutes);
  app.use('/api/v1/leaderboard', leaderboardRoutes);
  app.use('/api/v1/rewards', rewardRoutes);

  // Must be registered last: Express only routes to an error-handling
  // middleware (arity 4) when something upstream calls next(error) or
  // throws inside an async handler wrapped with asyncHandler.
  app.use(errorHandlerMiddleware);

  return app;
}
