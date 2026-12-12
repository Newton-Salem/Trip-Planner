// Small wrapper around fetch. Requests are intercepted by MSW (see src/mocks).
export class ApiError extends Error {
  constructor(status, data) {
    super(`Request failed with status ${status}`);
    this.status = status;
    this.data = data;
  }
}

// request = { method, url, body }
export async function sendRequest({ method, url, body }) {
  const response = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(response.status, data);
  }
  return data;
}
