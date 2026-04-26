import axios from 'axios';
import { API_ENDPOINTS } from '../shared/contracts';

const TOKEN_KEY = 'cuk_access_token';

// ── Token helpers (sessionStorage — persists per tab) ──
export const setAccessToken = (token) => {
  sessionStorage.setItem(TOKEN_KEY, token);
};
export const getAccessToken = () => sessionStorage.getItem(TOKEN_KEY);
export const clearAccessToken = () => sessionStorage.removeItem(TOKEN_KEY);

// ── Axios instance ──
const apiClient = axios.create({
  baseURL: '',
  withCredentials: true,
  headers: { 'Content-Type': 'application/json' },
});

// ── Request interceptor: attach token + handle FormData ──
apiClient.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  // When sending FormData (file uploads), let the browser set
  // Content-Type with the correct multipart boundary automatically
  if (config.data instanceof FormData) {
    delete config.headers['Content-Type'];
  }

  return config;
}, (error) => Promise.reject(error));

// ── Response interceptor: 401 refresh + unwrap ──
// Per agents.md Surprise #6: refresh cookie is scoped to /api/auth,
// the browser sends it automatically. We must NOT manually attach it.
let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

apiClient.interceptors.response.use(
  // Success: unwrap to return { status, data, message, meta }
  (response) => response.data,

  // Error: attempt silent refresh on 401
  async (error) => {
    const originalRequest = error.config;

    // Only attempt refresh for 401s, and never for the refresh endpoint itself
    if (
      error.response?.status === 401 &&
      !originalRequest._retry &&
      !originalRequest.url?.includes('/auth/refresh') &&
      !originalRequest.url?.includes('/auth/login')
    ) {
      if (isRefreshing) {
        // Queue subsequent requests while refresh is in progress
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then((token) => {
          originalRequest.headers.Authorization = `Bearer ${token}`;
          return apiClient(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        // Call refresh — cookie is sent automatically by the browser
        const res = await axios.post(
          API_ENDPOINTS.REFRESH_TOKEN,
          {},
          { withCredentials: true }
        );

        const newToken = res.data?.data?.accessToken;
        if (newToken) {
          setAccessToken(newToken);
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          processQueue(null, newToken);
          return apiClient(originalRequest);
        }
      } catch (refreshError) {
        processQueue(refreshError, null);
        clearAccessToken();
        // Dispatch a custom event so AuthContext can react
        window.dispatchEvent(new CustomEvent('auth:session-expired'));
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    // Return the backend error body, or the raw error
    return Promise.reject(error.response?.data || error);
  }
);

export default apiClient;
