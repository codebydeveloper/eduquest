import type { Request, Response } from 'express';

import type { ApiResponse } from '@eduquest/shared';

import { AppError } from '../middlewares/errorHandler.middleware.js';
import * as rewardService from '../services/reward.service.js';
import type { ClaimResult, RewardHistoryEntry } from '../services/reward.service.js';

/**
 * `POST /api/v1/rewards/:scratchCardId/claim`. Safe to call more than once
 * for the same card — `reward.service.ts`'s atomic status-guarded update
 * means a repeated request (page refresh, retried network call, or a
 * genuine double-click) returns the same already-claimed result instead of
 * double-awarding anything.
 */
export async function claimRewardHandler(request: Request, response: Response): Promise<void> {
  if (!request.auth) {
    throw AppError.unauthorized('Authentication is required.');
  }

  const { scratchCardId } = request.params;
  if (!scratchCardId) {
    throw AppError.notFound('This reward could not be found.');
  }

  const result = await rewardService.claimScratchCard(request.auth.sub, scratchCardId);

  const body: ApiResponse<ClaimResult> = { success: true, data: result };
  response.status(200).json(body);
}

/**
 * `GET /api/v1/rewards/history` — the authenticated student's full reward
 * history (pending and claimed alike).
 */
export async function listRewardHistoryHandler(request: Request, response: Response): Promise<void> {
  if (!request.auth) {
    throw AppError.unauthorized('Authentication is required.');
  }

  const history = await rewardService.listRewardHistory(request.auth.sub);

  const body: ApiResponse<RewardHistoryEntry[]> = { success: true, data: history };
  response.status(200).json(body);
}
