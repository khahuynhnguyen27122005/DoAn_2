import api from './api';

// api = Axios instance Scentify dùng JWT trong cookie HttpOnly.
// AuthContext.jsx đã đặt api.defaults.withCredentials = true.
export async function getSavedFavorites() {
  const { data } = await api.get('/favorites');
  return data;
}

export async function saveFavorite(productId) {
  const { data } = await api.put(`/favorites/${encodeURIComponent(productId)}`);
  return data;
}

export async function deleteSavedFavorite(productId) {
  const { data } = await api.delete(`/favorites/${encodeURIComponent(productId)}`);
  return data;
}

export async function importSavedFavorites(ids) {
  const { data } = await api.post('/favorites/import', { ids });
  return data;
}

export async function deleteAllSavedFavorites() {
  const { data } = await api.delete('/favorites');
  return data;
}
