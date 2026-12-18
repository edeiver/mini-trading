// Base URL, typed errors and one JSON fetch wrapper. Plain fetch, no library.
import Constants from 'expo-constants';

const SERVER_PORT = 3000;

/** The error body every server route answers with. */
type ApiErrorBody = {
  error: { code: string; message: string };
};

/** The server error `{ error: { code, message } }`, kept with its HTTP status. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

/** The request never got an answer (server down, no Wi-Fi, firewall). */
export class NetworkError extends Error {
  constructor(message: string, options?: { cause: unknown }) {
    super(message, options);
    this.name = 'NetworkError';
  }
}

/** The app cannot work out where the server is. */
export class ConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ConfigError';
  }
}

/** `http://<dev machine host>:3000`. Built on every call so the error can reach the screen. */
export function getBaseUrl(): string {
  const hostUri = Constants.expoConfig?.hostUri;
  const host = hostUri?.split(':')[0];
  if (!host) {
    throw new ConfigError(
      'Cannot find the server address: Constants.expoConfig.hostUri is empty. ' +
        'Start the app with "npx expo start" and open it from that dev server.',
    );
  }
  return `http://${host}:${SERVER_PORT}`;
}

function isApiErrorBody(value: unknown): value is ApiErrorBody {
  if (typeof value !== 'object' || value === null || !('error' in value)) return false;
  const { error } = value;
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    'message' in error &&
    typeof error.code === 'string' &&
    typeof error.message === 'string'
  );
}

async function toApiError(response: Response): Promise<ApiError> {
  try {
    const body: unknown = await response.json();
    if (isApiErrorBody(body)) {
      return new ApiError(response.status, body.error.code, body.error.message);
    }
  } catch {
    // The body was not JSON: fall through to the generic error.
  }
  return new ApiError(response.status, 'UNKNOWN_RESPONSE', `Unexpected response (${response.status}).`);
}

// `signal.aborted` does not depend on the shape of the error, which differs between runtimes.
function isAbort(error: unknown, signal?: AbortSignal): boolean {
  if (signal?.aborted) return true;
  return typeof error === 'object' && error !== null && 'name' in error && error.name === 'AbortError';
}

/**
 * GET `path` and parse the JSON. Aborts are rethrown untouched so callers can ignore them.
 * The success body is trusted to match `Payload` (no runtime validation): the server is ours.
 */
export async function getJson<Payload>(path: string, signal?: AbortSignal): Promise<Payload> {
  const url = `${getBaseUrl()}${path}`;
  let response: Response;
  try {
    response = await fetch(url, { signal });
  } catch (error) {
    if (isAbort(error, signal)) throw error;
    throw new NetworkError(`Cannot reach the server at ${url}.`, { cause: error });
  }
  if (!response.ok) throw await toApiError(response);
  try {
    return await response.json();
  } catch (error) {
    if (isAbort(error, signal)) throw error;
    // A 200 that is not JSON, e.g. a captive portal or a proxy page.
    throw new ApiError(response.status, 'INVALID_JSON', 'The server answered with a body that is not JSON.');
  }
}
