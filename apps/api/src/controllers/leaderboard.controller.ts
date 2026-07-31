import type { Request, Response } from 'express';

import type { ApiResponse } from '@eduquest/shared';

import { AppError } from '../middlewares/errorHandler.middleware.js';
import * as leaderboardService from '../services/leaderboard.service.js';
import type {
  LeaderboardEntryDto,
  LeaderboardPeriod,
  LeaderboardScope,
} from '../services/leaderboard.service.js';

const VALID_SCOPES: LeaderboardScope[] = ['BATCH', 'INSTITUTE'];
const VALID_PERIODS: LeaderboardPeriod[] = ['WEEKLY', 'MONTHLY', 'ALL_TIME'];

/**
 * `GET /api/v1/leaderboard?scope=BATCH|INSTITUTE&period=WEEKLY|MONTHLY|ALL_TIME`
 * Both query params are optional (default `BATCH`/`ALL_TIME`) but validated
 * against a fixed set rather than passed through — an invalid value is a
 * `VALIDATION_ERROR`, not a silently-ignored typo.
 */
export async function getLeaderboardHandler(request: Request, response: Response): Promise<void> {
  if (!request.auth) {
    throw AppError.unauthorized('Authentication is required.');
  }

  const rawScope = typeof request.query.scope === 'string' ? request.query.scope.toUpperCase() : 'BATCH';
  const rawPeriod =
    typeof request.query.period === 'string' ? request.query.period.toUpperCase() : 'ALL_TIME';

  if (!VALID_SCOPES.includes(rawScope as LeaderboardScope)) {
    throw new AppError('VALIDATION_ERROR', 'scope must be one of: BATCH, INSTITUTE.');
  }

  if (!VALID_PERIODS.includes(rawPeriod as LeaderboardPeriod)) {
    throw new AppError('VALIDATION_ERROR', 'period must be one of: WEEKLY, MONTHLY, ALL_TIME.');
  }

  const entries = await leaderboardService.getLeaderboard(
    request.auth.sub,
    rawScope as LeaderboardScope,
    rawPeriod as LeaderboardPeriod,
  );

  const body: ApiResponse<LeaderboardEntryDto[]> = { success: true, data: entries };
  response.status(200).json(body);
}
