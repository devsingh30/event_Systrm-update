// src/auth.js
// small auth helpers

export function saveAuth({ token, user }) {
  if (token) localStorage.setItem('token', token);
  if (user) localStorage.setItem('user', JSON.stringify(user));
}

export function clearAuth() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}

export function getAuth() {
  const token = localStorage.getItem('token');
  const user = localStorage.getItem('user');
  return { token, user: user ? JSON.parse(user) : null };
}

export function isTokenExpired(token) {
  if (!token) return true;
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    if (!payload || !payload.exp) return false; // if no exp assume non-expiring (rare)
    return payload.exp * 1000 < Date.now();
  } catch (e) {
    return true; // token malformed -> treat as expired
  }
}

// call on app start to auto-clear bad tokens
export function tidyAuthOnStartup() {
  const token = localStorage.getItem('token');
  if (!token) {
    localStorage.removeItem('user');
    return;
  }
  if (isTokenExpired(token)) {
    clearAuth();
  }
}
