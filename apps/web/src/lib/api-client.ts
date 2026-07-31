import type {
  ApiResponse,
  AuthenticatedUser,
  ErrorCode,
  LoginInput,
  StudentRegisterInput,
  TeacherRegisterInput,
} from '@eduquest/shared';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000';
const AUTH_BASE_PATH = '/api/v1/auth';

/**
 * Thrown for every non-success response from the API. Carries the same
 * `ErrorCode` the backend used (architecture §12.7), so callers can branch
 * on error type (`error.code === 'TOKEN_EXPIRED'`) instead of parsing
 * messages or guessing from the HTTP status alone.
 */
export class ApiError extends Error {
  public readonly status: number;
  public readonly code: ErrorCode;
  public readonly fieldErrors?: Record<string, string[]>;

  constructor(status: number, code: ErrorCode, message: string, fieldErrors?: Record<string, string[]>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
  }
}

/**
 * The access token lives in memory only — never in `localStorage` or
 * `sessionStorage` — so it is not readable by an XSS payload the way
 * storage-based tokens are. The refresh token (httpOnly cookie, set by the
 * backend) is what actually survives a page reload; the access token is
 * re-obtained from it on demand via `refreshAccessToken` below.
 */
let currentAccessToken: string | null = null;

export function setAccessToken(token: string | null): void {
  currentAccessToken = token;
}

export function getAccessToken(): string | null {
  return currentAccessToken;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  skipAuthHeader?: boolean;
  isRetryAfterRefresh?: boolean;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, skipAuthHeader = false, isRetryAfterRefresh = false } = options;

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (!skipAuthHeader && currentAccessToken) {
    headers.Authorization = `Bearer ${currentAccessToken}`;
  }

  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      // Required so the browser sends/receives the httpOnly refresh-token
      // cookie set by the backend (architecture §12.1).
      credentials: 'include',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'INTERNAL_ERROR', 'Network error. Please check your connection and try again.');
  }

  let json: ApiResponse<T>;
  try {
    json = (await response.json()) as ApiResponse<T>;
  } catch {
    throw new ApiError(response.status, 'INTERNAL_ERROR', 'The server returned an unexpected response.');
  }

  if (json.success) {
    return json.data;
  }

  if (json.error.code === 'TOKEN_EXPIRED' && !isRetryAfterRefresh) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      return request<T>(path, { ...options, isRetryAfterRefresh: true });
    }
  }

  throw new ApiError(response.status, json.error.code, json.error.message, json.error.fieldErrors);
}

let pendingRefresh: Promise<boolean> | null = null;

/**
 * Silently exchanges the httpOnly refresh cookie for a new access token.
 * Concurrent callers (several components hitting a 401 at the same moment)
 * share one in-flight request instead of each firing its own
 * `/auth/refresh` call.
 */
async function refreshAccessToken(): Promise<boolean> {
  if (!pendingRefresh) {
    pendingRefresh = (async () => {
      try {
        const response = await fetch(`${API_BASE_URL}${AUTH_BASE_PATH}/refresh`, {
          method: 'POST',
          credentials: 'include',
        });
        const json = (await response.json()) as ApiResponse<{ accessToken: string }>;
        if (json.success) {
          setAccessToken(json.data.accessToken);
          return true;
        }
        setAccessToken(null);
        return false;
      } catch {
        setAccessToken(null);
        return false;
      } finally {
        pendingRefresh = null;
      }
    })();
  }
  return pendingRefresh;
}

export const apiClient = {
  get: <T>(path: string): Promise<T> => request<T>(path, { method: 'GET' }),
  post: <T>(path: string, body?: unknown): Promise<T> => request<T>(path, { method: 'POST', body }),
  patch: <T>(path: string, body?: unknown): Promise<T> => request<T>(path, { method: 'PATCH', body }),
  delete: <T>(path: string): Promise<T> => request<T>(path, { method: 'DELETE' }),
};

interface AuthApiResult {
  user: AuthenticatedUser;
  accessToken: string;
}

export async function registerStudentRequest(input: StudentRegisterInput): Promise<AuthApiResult> {
  const result = await apiClient.post<AuthApiResult>(`${AUTH_BASE_PATH}/register/student`, input);
  setAccessToken(result.accessToken);
  return result;
}

export async function registerTeacherRequest(input: TeacherRegisterInput): Promise<AuthApiResult> {
  const result = await apiClient.post<AuthApiResult>(`${AUTH_BASE_PATH}/register/teacher`, input);
  setAccessToken(result.accessToken);
  return result;
}

export async function loginRequest(input: LoginInput): Promise<AuthApiResult> {
  const result = await apiClient.post<AuthApiResult>(`${AUTH_BASE_PATH}/login`, input);
  setAccessToken(result.accessToken);
  return result;
}

export async function logoutRequest(): Promise<void> {
  await apiClient.post<{ loggedOut: true }>(`${AUTH_BASE_PATH}/logout`);
  setAccessToken(null);
}

const USERS_BASE_PATH = '/api/v1/users';

/**
 * Guarantees an access token is available before a protected request is
 * made — critical right after a hard page reload, when `currentAccessToken`
 * has been reset to `null` but the httpOnly refresh cookie may still be
 * valid. Returns `true` immediately if a token is already in memory
 * (skipping an unnecessary network call), otherwise attempts one silent
 * refresh via the existing `refreshAccessToken`.
 */
export async function ensureAccessToken(): Promise<boolean> {
  if (currentAccessToken) {
    return true;
  }
  return refreshAccessToken();
}

export async function getCurrentUserRequest(): Promise<AuthenticatedUser> {
  return apiClient.get<AuthenticatedUser>(`${USERS_BASE_PATH}/me`);
}

const TEACHERS_BASE_PATH = '/api/v1/teachers';

export interface TeacherBatchSummary {
  id: string;
  name: string;
  studentCount: number;
}

export interface UpcomingTestSummary {
  id: string;
  title: string;
  batchName: string;
  scheduledAt: string | null;
  questionCount: number;
}

/**
 * Mirrors `TeacherDashboardSummary` from `apps/api/src/services/teacher.service.ts`.
 * Duplicated here rather than imported (the two apps don't share a type
 * boundary the way `apps/api`/`apps/web` share `@eduquest/shared`) — kept
 * field-for-field identical with that file, which is the source of truth.
 */
export interface TeacherDashboardSummary {
  totalBatches: number;
  totalStudents: number;
  batches: TeacherBatchSummary[];
  upcomingTests: UpcomingTestSummary[];
}

export async function getTeacherDashboardRequest(): Promise<TeacherDashboardSummary> {
  return apiClient.get<TeacherDashboardSummary>(`${TEACHERS_BASE_PATH}/dashboard`);
}

const TESTS_BASE_PATH = '/api/v1/tests';

export interface CreateTestOptionInput {
  text: string;
  isCorrect: boolean;
}

export interface CreateTestQuestionInput {
  text: string;
  imageUrl?: string;
  marks: number;
  difficulty: 'EASY' | 'MEDIUM' | 'HARD';
  options: CreateTestOptionInput[];
}

/**
 * Mirrors `CreateTestInput` from `apps/api/src/services/test.service.ts`.
 * `subject` is a free-text name (not a `subjectId`) and `batchId` is
 * optional — see that file's comments for why.
 */
export interface CreateTestInput {
  title: string;
  subject: string;
  batchId?: string;
  durationMinutes: number;
  xpReward: number;
  questions: CreateTestQuestionInput[];
}

export interface CreatedTestSummary {
  id: string;
  title: string;
  status: string;
  questionCount: number;
}

/**
 * Calls `POST /api/v1/tests` — now a real, mounted, reachable endpoint
 * (`test.routes.ts` + its `app.ts` mount).
 */
export async function createTestRequest(input: CreateTestInput): Promise<CreatedTestSummary> {
  return apiClient.post<CreatedTestSummary>(TESTS_BASE_PATH, input);
}

/**
 * `GET /api/v1/tests` — the authenticated teacher's own not-yet-closed
 * tests. Reuses the `UpcomingTestSummary` type already defined above (it
 * mirrors `apps/api/src/services/teacher.service.ts`'s type of the same
 * name, which the backend's list endpoint also returns) rather than
 * declaring a second, identical interface.
 */
export async function listTestsRequest(): Promise<UpcomingTestSummary[]> {
  return apiClient.get<UpcomingTestSummary[]>(TESTS_BASE_PATH);
}

export interface AttemptOption {
  id: string;
  text: string;
}

export interface AttemptQuestion {
  id: string;
  text: string;
  imageUrl: string | null;
  marks: number;
  options: AttemptOption[];
}

/**
 * Mirrors `StartedAttemptDto` from `apps/api/src/services/testAttempt.service.ts`.
 * `serverNow` is what lets the client compute an accurate countdown even
 * though it never trusts its own clock as the source of truth for the
 * actual deadline (architecture §12: client timer is cosmetic only).
 */
export interface StartedAttempt {
  attemptId: string;
  testId: string;
  title: string;
  durationMinutes: number;
  startedAt: string;
  serverNow: string;
  questions: AttemptQuestion[];
}

/**
 * `POST /api/v1/tests/:testId/attempts` — starts a new attempt, or resumes
 * the student's existing `IN_PROGRESS` one (idempotent on the backend), so
 * calling this again (e.g. on a page reload) is always safe.
 */
export async function startAttemptRequest(testId: string): Promise<StartedAttempt> {
  return apiClient.post<StartedAttempt>(`/api/v1/tests/${testId}/attempts`);
}

export interface SubmitAnswerInput {
  questionId: string;
  selectedOptionId: string;
}

/**
 * `POST /api/v1/attempts/:attemptId/answers` — autosaves (or changes) the
 * selected option for one question. Safe to call repeatedly for the same
 * question; the backend upserts by `[testAttemptId, questionId]`.
 */
export async function submitAnswerRequest(
  attemptId: string,
  input: SubmitAnswerInput,
): Promise<{ saved: true }> {
  return apiClient.post<{ saved: true }>(`/api/v1/attempts/${attemptId}/answers`, input);
}

/**
 * Mirrors `SubmittedAttemptResultDto` from `testAttempt.service.ts`.
 */
export interface SubmittedAttemptResult {
  attemptId: string;
  status: string;
  score: number;
  totalMarks: number;
  accuracyPercent: number;
  timeTakenSeconds: number;
}

/**
 * `POST /api/v1/attempts/:attemptId/submit` — finalizes the attempt.
 * Idempotent on the backend: calling this again on an already-submitted
 * attempt returns the same result rather than re-scoring or erroring,
 * which is exactly what lets the result page (below) reuse this same call
 * to fetch and display the score without a separate "get result" endpoint.
 */
export async function submitAttemptRequest(attemptId: string): Promise<SubmittedAttemptResult> {
  return apiClient.post<SubmittedAttemptResult>(`/api/v1/attempts/${attemptId}/submit`);
}
