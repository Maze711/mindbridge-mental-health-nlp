const TOKEN_KEY = "mh_token";
const COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 7;
const AUTH_EVENT = "mh-auth-change";

function notifyAuthChange() {
  window.dispatchEvent(new Event(AUTH_EVENT));
}

export function setAuthToken(token: string) {
  window.localStorage.setItem(TOKEN_KEY, token);
  document.cookie = `${TOKEN_KEY}=${encodeURIComponent(token)}; path=/; max-age=${COOKIE_MAX_AGE_SECONDS}; SameSite=Lax`;
  notifyAuthChange();
}

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function clearAuthToken() {
  window.localStorage.removeItem(TOKEN_KEY);
  document.cookie = `${TOKEN_KEY}=; path=/; max-age=0; SameSite=Lax`;
  notifyAuthChange();
}

export function subscribeToAuth(callback: () => void) {
  window.addEventListener(AUTH_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(AUTH_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

export function homePathForRole(role: string): string {
  return role === "admin" || role === "psychologist" ? "/admin" : "/dashboard";
}

export function roleFromToken(token: string): string | null {
  try {
    const payload = token.split(".")[1];
    if (!payload) return null;

    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(
      normalized.length + ((4 - (normalized.length % 4)) % 4),
      "="
    );
    const decoded = JSON.parse(atob(padded)) as {
      role?: string;
      exp?: number;
    };

    if (decoded.exp && decoded.exp * 1000 < Date.now()) return null;
    return decoded.role ?? null;
  } catch {
    return null;
  }
}
