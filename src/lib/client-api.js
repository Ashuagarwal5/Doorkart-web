export class ClientError extends Error {
  status;
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}
export async function storeRequest(path, options = {}) {
  let response;
  try {
    response = await fetch(`/api/store${path}`, {
      ...options,
      cache: "no-store",
      signal: options.signal || AbortSignal.timeout(30000),
    });
  } catch {
    throw new ClientError(
      "We couldn’t confirm the request. Check your connection and try again.",
      0,
    );
  }
  let data;
  try {
    data = await response.json();
  } catch {
    throw new ClientError(
      options.signal?.aborted
        ? "Request cancelled."
        : "Unexpected response. Please try again.",
      response.status,
    );
  }
  if (!response.ok)
    throw new ClientError(data.error || "Please try again.", response.status);
  return data;
}
