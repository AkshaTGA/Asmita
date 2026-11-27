import axios from 'axios';

/**
 * Resolves the API Base URL with safety fallbacks and normalization:
 * - Ensures trailing slashes are removed
 * - Ensures /api/v1 is appended if the user configured a base domain without prefix
 */
function resolveApiBaseUrl() {
  const envUrl = import.meta.env.VITE_API_BASE_URL;
  if (!envUrl) {
    return 'http://localhost:5000/api/v1';
  }
  let url = envUrl.trim().replace(/\/+$/, '');
  if (url.endsWith('/api/v1')) {
    return url;
  }
  if (url.endsWith('/api')) {
    return `${url}/v1`;
  }
  return `${url}/api/v1`;
}

const API_BASE_URL = resolveApiBaseUrl();

const api = axios.create({
  // A sleeping Render backend can hang for minutes; give up and let the page
  // show its fallback + retry message instead of spinning forever.
  timeout: 15000,
  baseURL: API_BASE_URL,
  withCredentials: true, // Send HTTP-only cookies
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to attach Bearer token for cross-origin environments (e.g. Vercel <-> Render)
api.interceptors.request.use(
  (config) => {
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('asmita_token') : null;
      if (token && !config.headers.Authorization) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (e) {
      // Storage access may be blocked in strict private browsing mode
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor for clear error extraction while preserving status codes and responses
api.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const message =
      error.response?.data?.message ||
      error.message ||
      'An unexpected network error occurred';
    const customError = new Error(message);
    customError.response = error.response;
    customError.status = error.response?.status;
    return Promise.reject(customError);
  }
);

/**
 * Wake the backend as early as possible (Render free services sleep after
 * ~15 idle minutes). Fired once when the site opens; failures are ignored.
 */
let warmed = false;
export function warmUpBackend() {
  if (warmed) return;
  warmed = true;
  api.get('/health', { timeout: 90000 }).catch(() => {});
}

export default api;
