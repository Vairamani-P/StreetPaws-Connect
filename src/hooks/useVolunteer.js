import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import api from '../lib/api.js';

export function useAssignedReports(page = 1) {
  return useQuery({
    queryKey: ['volunteer', 'assigned-reports', page],
    queryFn: async () => {
      const { data } = await api.get('/volunteers/me/reports', {
        params: { page, limit: 9 },
      });
      return data.data;
    },
  });
}

export function useUpdateAssignedReportStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ reportId, status }) => {
      const { data } = await api.patch(`/volunteers/reports/${reportId}/status`, {
        status,
        note: status === 'in_progress' ? 'Volunteer started work' : 'Volunteer marked this report resolved',
      });
      return data.data.report;
    },
    onSuccess: async (report) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['volunteer', 'assigned-reports'] }),
        queryClient.invalidateQueries({ queryKey: ['reports'] }),
        queryClient.invalidateQueries({ queryKey: ['reports', 'detail', report._id] }),
      ]);
    },
  });
}
