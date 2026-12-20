// A small wrapper around fetch.
// - Sends and receives JSON.
// - Turns the server's error JSON ({ error: { message, details } }) into a thrown ApiError,
//   so pages can simply use try/catch.

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.name = 'ApiError';
    this.status = status; // HTTP status, or 0 if the server could not be reached
    this.details = details || {}; // per-field messages for validation errors
  }
}

export async function apiRequest(path, { method = 'GET', body } = {}) {
  const options = { method, headers: {} };
  if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  let response;
  try {
    response = await fetch(path, options);
  } catch {
    throw new ApiError('Could not reach the server. Is it running?', 0);
  }

  // Some responses might not be JSON (e.g. a proxy error page).
  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    const message = data?.error?.message || `Request failed (${response.status})`;
    throw new ApiError(message, response.status, data?.error?.details);
  }

  return data;
}
