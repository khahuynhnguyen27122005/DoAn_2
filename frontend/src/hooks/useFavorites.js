import { useCallback, useEffect, useMemo, useSyncExternalStore } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  favoritesKey,
  nextFavorites,
  parseFavorites,
  persistFavorites,
  readFavoritesRaw,
  subscribeToFavorites,
} from '../utils/favoritesStorage';
import {
  subscribeRemoteFavorites,
  getRemoteFavoritesSnapshot,
  loadRemoteFavorites,
  resetRemoteFavorites,
  changeRemoteFavorite,
  clearRemoteFavorites,
} from './remoteFavoritesStore';

// GIỮ NGUYÊN favoritesStorage.js của bản cũ.
// Khách vãng lai: lưu localStorage. Người đã đăng nhập: lưu MongoDB.
export default function useFavorites() {
  const { user, loading: authLoading } = useAuth();
  const userId = user ? String(user.id ?? user._id ?? '') : '';
  const guestKey = favoritesKey(null);

  const guestRaw = useSyncExternalStore(
    subscribeToFavorites,
    () => readFavoritesRaw(guestKey),
    () => '[]'
  );
  const remote = useSyncExternalStore(
    subscribeRemoteFavorites,
    () => getRemoteFavoritesSnapshot(userId),
    () => getRemoteFavoritesSnapshot('')
  );

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      // Xóa dữ liệu tài khoản khỏi bộ nhớ FE khi đăng xuất/chuyển tài khoản.
      resetRemoteFavorites();
      return;
    }
    if (userId) void loadRemoteFavorites(user, userId);
  }, [authLoading, userId, Boolean(user)]);

  const isGuest = !user;
  const ids = useMemo(
    () => authLoading ? [] : (isGuest ? parseFavorites(guestRaw) : remote.ids),
    [authLoading, isGuest, guestRaw, remote.ids]
  );
  const loading = authLoading || (!!user && !!userId && remote.status !== 'ready' && remote.status !== 'error');
  const failed = !!user && (!userId || remote.status === 'error');
  const error = user && !userId
    ? 'Tài khoản không có mã ID. Kiểm tra API /auth/me và toPublicUser.'
    : (user ? remote.error : '');

  const isFavorite = useCallback((id) => ids.includes(String(id ?? '')), [ids]);
  const isSaving = useCallback((id) => !!user && remote.pending.includes(String(id ?? '')), [user, remote.pending]);

  const toggleFavorite = useCallback(async (id) => {
    const productId = String(id ?? '');
    if (authLoading) throw new Error('Đang kiểm tra trạng thái đăng nhập.');
    if (!user) {
      const next = nextFavorites(parseFavorites(readFavoritesRaw(guestKey)), productId);
      persistFavorites(guestKey, next);
      return next.includes(productId);
    }
    if (!userId) throw new Error('Không xác định được ID tài khoản.');
    const existing = getRemoteFavoritesSnapshot(userId).ids.includes(productId);
    return changeRemoteFavorite(userId, productId, !existing);
  }, [authLoading, user, userId, guestKey]);

  const removeFavorite = useCallback(async (id) => {
    const productId = String(id ?? '');
    if (authLoading) throw new Error('Đang kiểm tra trạng thái đăng nhập.');
    if (!user) {
      const next = nextFavorites(parseFavorites(readFavoritesRaw(guestKey)), productId, 'remove');
      persistFavorites(guestKey, next);
      return;
    }
    if (!userId) throw new Error('Không xác định được ID tài khoản.');
    await changeRemoteFavorite(userId, productId, false);
  }, [authLoading, user, userId, guestKey]);

  const clearFavorites = useCallback(async () => {
    if (authLoading) throw new Error('Đang kiểm tra trạng thái đăng nhập.');
    if (!user) {
      persistFavorites(guestKey, []);
      return;
    }
    await clearRemoteFavorites(userId);
  }, [authLoading, user, userId, guestKey]);

  const retry = useCallback(() => {
    if (user && userId) void loadRemoteFavorites(user, userId, true);
  }, [user, userId]);

  return {
    ids,
    count: ids.length,
    isFavorite,
    isSaving,
    toggleFavorite,
    removeFavorite,
    clearFavorites,
    isGuest,
    loading,
    failed,
    error,
    retry,
  };
}
