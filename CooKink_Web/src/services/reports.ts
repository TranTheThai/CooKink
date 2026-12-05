import api from '../api/client';

export type ReportTargetType = 'post' | 'recipe' | 'comment' | 'rating';

export type CreateReportPayload = {
  reportTargetType: ReportTargetType;
  reportTargetId: string;
  reportReason: string;
  note?: string;
};

export type AdminReportListParams = {
  status?: string;
  targetType?: string;
  reason?: string;
  page?: number;
  limit?: number;
};

export type ResolveReportPayload = {
  adminAction: 'reject' | 'hide' | 'delete';
  adminNote?: string;
};

export const createReport = async (payload: CreateReportPayload, token?: string | null) => {
  const headers: Record<string, string> = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }
  
  const response = await api.post('/reports', payload, { headers });
  return response.data;
};

export const getAdminReports = async (
  params: AdminReportListParams,
  token?: string | null
) => {
  const headers: Record<string, string> = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await api.get('/admin/reports', { params, headers });
  return response.data;
};

export const resolveReport = async (
  reportId: string,
  payload: ResolveReportPayload,
  token?: string | null
) => {
  const headers: Record<string, string> = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await api.patch(`/admin/reports/${reportId}/resolve`, payload, {
    headers,
  });
  return response.data;
};
