// The only module that knows about HTTP.

export async function request(path, { token, body, method = "GET" } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body) headers["Content-Type"] = "application/json";

  const response = await fetch(`/api${path}`, { method, headers, body: body && JSON.stringify(body) });
  if (response.status === 204) return null;

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.detail || "Something went wrong. Is the API running?");
    error.status = response.status;
    throw error;
  }
  return data;
}
