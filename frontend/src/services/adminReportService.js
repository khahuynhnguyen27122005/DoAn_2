import api from './api';

// api.js đã chứa baseURL http://localhost:5000/api
// AuthContext đã bật withCredentials để gửi cookie đăng nhập của Admin.
export async function getAdminReport(filters) {
  const { data } = await api.get('/admin/reports', { params: filters });
  return data;
}
