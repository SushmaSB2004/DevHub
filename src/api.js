const API_ROOT = import.meta.env.VITE_API_ROOT ?? "";
const TOKEN_KEY = "devhub.accessToken";

export function getAccessToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function saveAccessToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearAccessToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export async function apiRequest(path, options = {}) {
  const headers = new Headers(options.headers);
  const token = getAccessToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (options.body && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_ROOT}/api${path}`, { ...options, headers });
  if (response.status === 401) clearAccessToken();
  if (response.status === 204) return null;

  const responseText = await response.text();
  let body = null;
  if (responseText) {
    try {
      body = JSON.parse(responseText);
    } catch {
      if (response.status >= 500) {
        throw new Error("The DevHub API is not responding. Start the Spring Boot backend and try again.");
      }
      throw new Error("The DevHub API returned an invalid response.");
    }
  }
  if (!response.ok) {
    if (response.status >= 500 && !body) {
      throw new Error("The Spring Boot API is unavailable. Start the backend and try again.");
    }
    throw new Error(body?.detail ?? body?.message ?? `Request failed (${response.status})`);
  }
  return body;
}

export const authApi = {
  register: (data) => apiRequest("/auth/register", { method: "POST", body: JSON.stringify(data) }),
  login: (data) => apiRequest("/auth/login", { method: "POST", body: JSON.stringify(data) }),
  me: () => apiRequest("/auth/me"),
};

export const workspaceApi = {
  projects: () => apiRequest("/projects"),
  tasks: () => apiRequest("/tasks"),
  bugs: () => apiRequest("/bugs"),
  snippets: () => apiRequest("/snippets"),
  requests: () => apiRequest("/api-requests"),
  analytics: () => apiRequest("/analytics/summary"),
  create: (resource, data) => apiRequest(`/${resource}`, { method: "POST", body: JSON.stringify(data) }),
  update: (resource, id, data) => apiRequest(`/${resource}/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  remove: (resource, id) => apiRequest(`/${resource}/${id}`, { method: "DELETE" }),
};
