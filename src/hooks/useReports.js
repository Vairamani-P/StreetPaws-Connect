import { useQuery } from '@tanstack/react-query';
import api from '../lib/api.js';

export function useReports(params, { mine = false } = {}) {
  return useQuery({
    queryKey: ['reports', mine ? 'mine' : 'public', params],
    queryFn: async () => {
      const { data } = await api.get(mine ? '/reports/mine' : '/reports', { params });
      return data.data;
    },
  });
}

export function useReport(id) {
  return useQuery({
    queryKey: ['reports', 'detail', id],
    enabled: Boolean(id),
    queryFn: async () => {
      const { data } = await api.get(`/reports/${id}`);
      return data.data;
    },
  });
}

export function getApiErrorMessage(error) {
  return error.response?.data?.error?.message || 'Something went wrong. Please try again.';
}
