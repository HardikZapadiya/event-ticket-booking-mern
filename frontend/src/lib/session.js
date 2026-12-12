// Remembers the login across reloads. Storage can be unavailable, so never crash on it.
const KEY = "stubhouse.session";

export function loadSession() {
  try {
    return JSON.parse(localStorage.getItem(KEY));
  } catch {
    return null;
  }
}

export function saveSession(session) {
  try {
    if (session) localStorage.setItem(KEY, JSON.stringify(session));
    else localStorage.removeItem(KEY);
  } catch {
    /* the session simply lasts until reload */
  }
}
