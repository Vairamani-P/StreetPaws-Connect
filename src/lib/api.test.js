import { afterEach, describe, expect, it, vi } from 'vitest';
import api from './api.js';

const defaultAdapter = api.defaults.adapter;

function response(config, data = {}, status = 200) {
  return { config, data, status, statusText: 'OK', headers: {} };
}

describe('API client', () => {
  afterEach(() => {
    document.cookie = 'streetpaws_csrf=; Max-Age=0; path=/';
    api.defaults.adapter = defaultAdapter;
  });

  it('copies the CSRF cookie to unsafe requests only', async () => {
    document.cookie = 'streetpaws_csrf=csrf-test-token; path=/';
    const adapter = vi.fn(async (config) => response(config));
    api.defaults.adapter = adapter;

    await api.get('/reports');
    await api.post('/reports', { title: 'Found dog' });

    expect(adapter.mock.calls[0][0].headers.get('X-CSRF-Token')).toBeUndefined();
    expect(adapter.mock.calls[1][0].headers.get('X-CSRF-Token')).toBe('csrf-test-token');
  });

  it('refreshes an eligible 401 once and retries the original request', async () => {
    let reportAttempts = 0;
    let refreshAttempts = 0;
    api.defaults.adapter = async (config) => {
      if (config.url === '/auth/refresh') {
        refreshAttempts += 1;
        return response(config);
      }
      if (config.url === '/reports/42' && reportAttempts++ === 0) {
        return Promise.reject({
          config,
          isAxiosError: true,
          response: { status: 401, config, data: {} },
        });
      }
      return response(config, { success: true });
    };

    const result = await api.get('/reports/42');

    expect(result.data).toEqual({ success: true });
    expect(reportAttempts).toBe(2);
    expect(refreshAttempts).toBe(1);
  });

  it('does not try to refresh login failures', async () => {
    let refreshAttempts = 0;
    api.defaults.adapter = async (config) => {
      if (config.url === '/auth/refresh') refreshAttempts += 1;
      return Promise.reject({
        config,
        isAxiosError: true,
        response: { status: 401, config, data: {} },
      });
    };

    await expect(api.post('/auth/login', { email: 'user@example.com' })).rejects.toMatchObject({
      response: { status: 401 },
    });
    expect(refreshAttempts).toBe(0);
  });
});
