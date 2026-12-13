import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api.js';

export function useAdminSummary() {
  return useQuery({
    queryKey: ['admin', 'summary'],
    queryFn: async () => {
      const { data } = await api.get('/admin/summary');
      return data.data;
    },
  });
}

export function useAdminReports(params) {
  return useQuery({
    queryKey: ['admin', 'reports', params],
    queryFn: async () => {
      const { data } = await api.get('/reports', { params });
      return data.data;
    },
  });
}

export function useAvailableVolunteers() {
  return useQuery({
    queryKey: ['admin', 'available-volunteers'],
    queryFn: async () => {
      const { data } = await api.get('/admin/volunteers/available', {
        params: { page: 1, limit: 100 },
      });
      return data.data.items;
    },
  });
}

export function useAdminUsers(params) {
  return useQuery({
    queryKey: ['admin', 'users', params],
    queryFn: async () => {
      const { data } = await api.get('/admin/users', { params });
      return data.data;
    },
  });
}

export function useAdminAudit(params) {
  return useQuery({
    queryKey: ['admin', 'audit', params],
    queryFn: async () => {
      const { data } = await api.get('/admin/audit', { params });
      return data.data;
    },
  });
}

function useAdminMutation(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['admin'] });
      await queryClient.invalidateQueries({ queryKey: ['reports'] });
    },
  });
}

export function useSetAdminReportStatus() {
  return useAdminMutation(async ({ reportId, status }) => {
    const { data } = await api.patch(`/reports/${reportId}/status`, {
      status,
      note: 'Status updated by an administrator',
    });
    return data.data.report;
  });
}

export function useAdminReportAssignment() {
  return useAdminMutation(async ({ reportId, volunteerId }) => {
    const { data } = volunteerId
      ? await api.post(`/admin/reports/${reportId}/assignment`, { volunteerId })
      : await api.delete(`/admin/reports/${reportId}/assignment`);
    return data.data.report;
  });
}

export function useUpdateAdminUser() {
  return useAdminMutation(async ({ userId, isActive, role }) => {
    const { data } = await api.patch(`/admin/users/${userId}/status`, { isActive, role });
    return data.data.user;
  });
}
