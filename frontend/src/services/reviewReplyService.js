import api from './api';
export async function getAdminReviews(page = 1) {
  const { data } = await api.get('/reviews/admin', { params: { page }, withCredentials: true });
  return data;
}
export async function saveAdminReply(id, text) {
  const { data } = await api.put(`/reviews/admin/${encodeURIComponent(id)}/reply`, { text }, { withCredentials: true });
  return data;
}
