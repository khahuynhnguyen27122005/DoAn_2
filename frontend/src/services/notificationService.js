import api from './api';
export async function getNotifications() {
  return (await api.get('/notifications', { withCredentials: true })).data;
}
export async function markNotificationRead(id) {
  await api.patch(`/notifications/${encodeURIComponent(id)}/read`, {}, { withCredentials: true });
}
export async function markAllNotificationsRead() {
  await api.patch('/notifications/read-all', {}, { withCredentials: true });
}
