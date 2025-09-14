// frontend/src/api.js
import axios from 'axios';

// --- Base URL ---
const rawBase = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
const baseURL = rawBase.replace(/\/+$/, '');

// --- Create axios instance ---
const API = axios.create({
  baseURL,
  headers: { 'Content-Type': 'application/json' },
  withCredentials: false,
});

// --- Helpers ---
export function setAuthToken(token) {
  try {
    if (token) {
      localStorage.setItem('token', token);
      API.defaults.headers.common.Authorization = `Bearer ${token}`;
    } else {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      delete API.defaults.headers.common.Authorization;
    }
  } catch (e) {
    // localStorage may throw in some environments; ignore safely
    console.warn('setAuthToken: localStorage error', e);
    if (!token) delete API.defaults.headers.common.Authorization;
  }
}

// Attach token at startup if it exists (defensive)
try {
  const storedToken = localStorage.getItem('token');
  if (storedToken) setAuthToken(storedToken);
} catch (e) {
  // ignore localStorage read errors
  // but ensure no Authorization header remains if storage unavailable
  delete API.defaults.headers.common.Authorization;
}

// --- Interceptors ---

// Request interceptor (defensive)
API.interceptors.request.use(
  (config) => {
    try {
      const token = localStorage.getItem('token');
      if (token) {
        config.headers = config.headers || {};
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (e) {
      // ignore localStorage errors
    }

    const url = `${config.baseURL || ''}${config.url || ''}`;
    console.log(`[API REQUEST] ${config.method?.toUpperCase() || 'GET'} ${url}`);
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor: only logout for token problems
API.interceptors.response.use(
  (res) => {
    console.log(`[API RESPONSE] ${res.status} ${res.config?.url}`);
    return res;
  },
  (error) => {
    const status = error?.response?.status;
    const data = error?.response?.data || {};
    const rawMsg = data.msg || data.message || '';
    const msg = (typeof rawMsg === 'string') ? rawMsg : JSON.stringify(rawMsg);

    console.warn('[API ERROR]', status, msg || error.message);

    if (status === 401) {
      const lower = (msg || '').toString().toLowerCase();
      const isAuthProblem =
        lower.includes('expired') ||
        lower.includes('invalid') ||
        lower.includes('no token');

      if (isAuthProblem) {
        console.warn('[API] token problem -> logging out');
        setAuthToken(null);
        if (window.location.pathname !== '/login') {
          // Use alert as fallback; replace with your toast if available
          try { alert('Session expired — please log in again.'); } catch (e) {}
          window.location.replace('/login');
        }
      } else {
        // Authorization problem (role/permission) — inform user but do not logout
        const userMsg = msg || 'You are not authorized to perform this action.';
        try { alert(userMsg); } catch (e) {}
      }
    }

    return Promise.reject(error);
  }
);

export default API;
