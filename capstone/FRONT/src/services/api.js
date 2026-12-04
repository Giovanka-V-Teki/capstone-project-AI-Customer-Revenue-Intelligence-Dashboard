const API_BASE_URL = (
  import.meta.env.DEV ? "" : import.meta.env.VITE_API_BASE_URL || ""
).replace(/\/+$/, "");
const API_IS_CONFIGURED = import.meta.env.DEV || Boolean(API_BASE_URL);

const SESSION_STORAGE_KEY = "vteki-auth-session";
const UNAUTHORIZED_EVENT = "vteki:unauthorized";

export function getAuthSession() {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;

    const session = JSON.parse(raw);
    if (
      !Number.isFinite(session?.expiresAt) ||
      session.expiresAt <= Date.now()
    ) {
      clearAuthSession();
      return null;
    }
    return session;
  } catch {
    clearAuthSession();
    return null;
  }
}

export function saveAuthSession(expiresIn) {
  if (!Number.isFinite(expiresIn) || expiresIn <= 0) {
    throw new Error("The authentication server returned an invalid session.");
  }
  const session = { expiresAt: Date.now() + expiresIn * 1000 };
  window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  return session;
}

export function clearAuthSession() {
  if (typeof window !== "undefined") {
    window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
  }
}

export function expireAuthSession() {
  clearAuthSession();
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
  }
}

function apiUnavailableError(message = "API_UNAVAILABLE") {
  const error = new Error(message);
  error.code = "API_UNAVAILABLE";
  return error;
}

async function request(
  path,
  { params = {}, signal, method = "GET", body, authenticated = true } = {},
) {
  if (!API_IS_CONFIGURED) {
    throw apiUnavailableError(
      "VITE_API_BASE_URL is not configured for this deployment.",
    );
  }

  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      query.set(key, String(value));
    }
  });

  const suffix = query.size ? `?${query.toString()}` : "";
  const headers = { Accept: "application/json" };
  if (body !== undefined) headers["Content-Type"] = "application/json";

  let response;
  try {
    response = await fetch(`${API_BASE_URL}${path}${suffix}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: "include",
      signal,
    });
  } catch (error) {
    if (error?.name === "AbortError") throw error;
    throw apiUnavailableError(
      `Cannot reach the V-TEKI API${API_BASE_URL ? ` at ${API_BASE_URL}` : ""}. Check that FastAPI is running and the development proxy is available. This is a connection error, not a password error.`,
    );
  }

  let payload;
  try {
    payload = await response.json();
  } catch {
    throw new Error(`API returned a non-JSON response (HTTP ${response.status}).`);
  }

  if (!response.ok || payload?.success !== true) {
    if (response.status === 401 && authenticated) {
      expireAuthSession();
    }
    throw new Error(
      payload?.message || `API request failed (HTTP ${response.status}).`,
    );
  }

  return payload;
}

export function getApiResponse(path, params = {}, signal) {
  return request(path, { params, signal });
}

export function askDataQuestion(question, signal) {
  return request("/api/data-assistant/ask", {
    method: "POST",
    body: { question },
    signal,
  });
}

export function login(credentials) {
  return request("/api/auth/login", {
    method: "POST",
    body: credentials,
    authenticated: false,
  });
}

export function loginDemo(role) {
  return request("/api/auth/demo-login", {
    method: "POST",
    body: { role },
    authenticated: false,
  });
}

export function getCurrentUser() {
  return request("/api/auth/me");
}

export function logout() {
  return request("/api/auth/logout", { method: "POST" });
}

export function requestRoleSwitch(role) {
  return request("/api/auth/switch-role", {
    method: "POST",
    body: { role },
  });
}
