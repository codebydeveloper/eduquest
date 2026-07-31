import type { Request, Response } from 'express';

import type { ApiResponse } from '@eduquest/shared';

import { AppError } from '../middlewares/errorHandler.middleware.js';
import * as teacherService from '../services/teacher.service.js';
import type { TeacherDashboardSummary } from '../services/teacher.service.js';

/**
 * Reads `request.auth.sub` — populated by `requireAuth` (mounted ahead of
 * this route in `teacher.routes.ts`) — so a teacher can only ever fetch
 * their own dashboard summary, never another teacher's, through this route.
 */
export async function getDashboardSummaryHandler(request: Request, response: Response): Promise<void> {
  if (!request.auth) {
    throw AppError.unauthorized('Authentication is required.');
  }

  const summary = await teacherService.getTeacherDashboardSummary(request.auth.sub);

  const body: ApiResponse<TeacherDashboardSummary> = { success: true, data: summary };
  response.status(200).json(body);
}
