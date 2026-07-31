import type { Request, Response } from 'express';

import type { ApiResponse } from '@eduquest/shared';

import { AppError } from '../middlewares/errorHandler.middleware.js';
import { submitAnswerSchema } from '../services/testAttempt.service.js';
import type { StartedAttemptDto, SubmittedAttemptResultDto } from '../services/testAttempt.service.js';
import * as testAttemptService from '../services/testAttempt.service.js';

/**
 * `request.params` values are typed `string | undefined` under this
 * project's `noUncheckedIndexedAccess` setting, even though Express always
 * populates a matched route param at runtime — the guards below satisfy
 * the compiler and double as a defensive check.
 */
export async function startAttemptHandler(request: Request, response: Response): Promise<void> {
  if (!request.auth) {
    throw AppError.unauthorized('Authentication is required.');
  }

  const { testId } = request.params;
  if (!testId) {
    throw AppError.notFound('This test could not be found.');
  }

  const attempt = await testAttemptService.startAttempt(request.auth.sub, testId);

  const body: ApiResponse<StartedAttemptDto> = { success: true, data: attempt };
  response.status(200).json(body);
}

export async function submitAnswerHandler(request: Request, response: Response): Promise<void> {
  if (!request.auth) {
    throw AppError.unauthorized('Authentication is required.');
  }

  const { attemptId } = request.params;
  if (!attemptId) {
    throw AppError.notFound('This test attempt could not be found.');
  }

  const input = submitAnswerSchema.parse(request.body);
  const result = await testAttemptService.submitAnswer(request.auth.sub, attemptId, input);

  const body: ApiResponse<{ saved: true }> = { success: true, data: result };
  response.status(200).json(body);
}

export async function submitAttemptHandler(request: Request, response: Response): Promise<void> {
  if (!request.auth) {
    throw AppError.unauthorized('Authentication is required.');
  }

  const { attemptId } = request.params;
  if (!attemptId) {
    throw AppError.notFound('This test attempt could not be found.');
  }

  const result = await testAttemptService.submitAttempt(request.auth.sub, attemptId);

  const body: ApiResponse<SubmittedAttemptResultDto> = { success: true, data: result };
  response.status(200).json(body);
}
