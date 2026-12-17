import api from './api';

// API đã được bảo vệ bằng protect + authorize('admin') ở Backend.
export async function getAdminDashboardOverview() {
  const { data } = await api.get('/admin/dashboard/overview');
  return data;
}
