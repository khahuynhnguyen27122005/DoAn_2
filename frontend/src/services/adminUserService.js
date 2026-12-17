import api from './api';

// Các endpoint đã tồn tại trong backend/src/routes/userRoutes.js.
// AuthContext đã bật withCredentials để gửi cookie đăng nhập HttpOnly.
export async function listAdminUsers({ page = 1, limit = 10, q = '', role = '', status = '' } = {}) {
  const { data } = await api.get('/users', {
    params: {
      page,
      limit,
      ...(q ? { q } : {}),
      ...(role ? { role } : {}),
      ...(status ? { status } : {}),
    },
  });
  return data;
}

export async function getAdminUser(id) {
  const { data } = await api.get(`/users/${encodeURIComponent(id)}`);
  return data.user;
}

export async function updateAdminUserRole(id, role) {
  const { data } = await api.patch(`/users/${encodeURIComponent(id)}/role`, { role });
  return data.user;
}

export async function updateAdminUserStatus(id, status) {
  const { data } = await api.patch(`/users/${encodeURIComponent(id)}/status`, { status });
  return data.user;
}
