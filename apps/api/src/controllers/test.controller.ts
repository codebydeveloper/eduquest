import type { Request, Response } from 'express';

import type { ApiResponse } from '@eduquest/shared';

import { AppError } from '../middlewares/errorHandler.middleware.js';
import { createTestSchema } from '../services/test.service.js';
import type { CreatedTestSummary } from '../services/test.service.js';
import * as testService from '../services/test.service.js';
import type { UpcomingTestSummary } from '../services/teacher.service.js';

/**
 * Validates with `createTestSchema` directly (rather than via
 * `validateBody` middleware) — a thrown `ZodError` still reaches
 * `errorHandlerMiddleware` correctly once `asyncHandler` (in
 * `test.routes.ts`) wraps this handler, exactly as it would if
 * `validateBody` had thrown it.
 */
export async function createTestHandler(request: Request, response: Response): Promise<void> {
  if (!request.auth) {
    throw AppError.unauthorized('Authentication is required.');
  }

  const input = createTestSchema.parse(request.body);
  const test = await testService.createTest(request.auth.sub, input);

  const body: ApiResponse<CreatedTestSummary> = { success: true, data: test };
  response.status(201).json(body);
}

/**
 * Lists the authenticated teacher's own not-yet-closed tests — used by the
 * Teacher Dashboard's "Upcoming Tests" section.
 */
export async function listTestsHandler(request: Request, response: Response): Promise<void> {
  if (!request.auth) {
    throw AppError.unauthorized('Authentication is required.');
  }

  const tests = await testService.listTestsForTeacher(request.auth.sub);

  const body: ApiResponse<UpcomingTestSummary[]> = { success: true, data: tests };
  response.status(200).json(body);
}
