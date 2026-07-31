import type { Request, Response } from 'express';

import type { ApiResponse, AuthenticatedUser } from '@eduquest/shared';

import { AppError } from '../middlewares/errorHandler.middleware.js';
import * as userService from '../services/user.service.js';

/**
 * Reads `request.auth.sub` — populated by `requireAuth` (mounted ahead of
 * this route in `user.routes.ts`) — rather than trusting any client-supplied
 * ID, so a person can only ever fetch their own profile through this route.
 */
export async function getMeHandler(request: Request, response: Response): Promise<void> {
  if (!request.auth) {
    throw AppError.unauthorized('Authentication is required.');
  }

  const user = await userService.getUserById(request.auth.sub);

  const body: ApiResponse<AuthenticatedUser> = { success: true, data: user };
  response.status(200).json(body);
}
