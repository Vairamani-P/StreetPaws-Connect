import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  withCredentials: true,
  headers: { Accept: 'application/json' },
});

function getCsrfCookie() {
  const entry = document.cookie
    .split('; ')
    .find((cookie) => cookie.startsWith('streetpaws_csrf='));
  return entry ? decodeURIComponent(entry.slice('streetpaws_csrf='.length)) : null;
}

let refreshRequest;

api.interceptors.request.use((config) => {
  const method = config.method?.toUpperCase();
  if (['POST', 'PUT', 'PATCH', 'DELETE'].includes(method)) {
    const csrfToken = getCsrfCookie();
    if (csrfToken) config.headers.set('X-CSRF-Token', csrfToken);
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const url = originalRequest?.url || '';
    const shouldRefresh =
      error.response?.status === 401 &&
      originalRequest &&
      !originalRequest._retry &&
      !url.includes('/auth/login') &&
      !url.includes('/auth/register') &&
      !url.includes('/auth/refresh') &&
      !url.includes('/auth/logout');

    if (!shouldRefresh) throw error;

    originalRequest._retry = true;
    refreshRequest ??= api.post('/auth/refresh')
      .finally(() => {
        refreshRequest = null;
      });

    await refreshRequest;
    return api(originalRequest);
  },
);

export async function initializeCsrf() {
  const { data } = await api.get('/auth/csrf');
  return data.data.csrfToken;
}

export default api;
