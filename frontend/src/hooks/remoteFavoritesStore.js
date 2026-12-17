// Kho trạng thái chung cho các nút ♡ và trang FavoritesPage.
// Một tài khoản chỉ GET /api/favorites MỘT lần, thay vì mỗi nút gọi API.
import {
  getSavedFavorites,
  saveFavorite,
  deleteSavedFavorite,
  importSavedFavorites,
  deleteAllSavedFavorites,
} from '../services/favoriteService';
import {
  favoritesKey,
  parseFavorites,
  readFavoritesRaw,
} from '../utils/favoritesStorage';

const EMPTY_STATE = Object.freeze({ ids: [], status: 'idle', error: '', pending: [] });
const states = new Map();
const subscribers = new Set();
let generation = 0;

function announce() {
  subscribers.forEach((callback) => callback());
}

export function subscribeRemoteFavorites(callback) {
  subscribers.add(callback);
  return () => subscribers.delete(callback);
}

export function getRemoteFavoritesSnapshot(userId) {
  if (!userId) return EMPTY_STATE;
  if (!states.has(userId)) states.set(userId, EMPTY_STATE);
  return states.get(userId);
}

function patch(userId, update) {
  states.set(userId, { ...getRemoteFavoritesSnapshot(userId), ...update });
  announce();
}

export function resetRemoteFavorites() {
  if (!states.size) return;
  generation += 1;
  states.clear();
  announce();
}

function verifyAccount(data, userId) {
  if (String(data?.userId || '') !== String(userId)) {
    throw new Error('Phiên tài khoản đã thay đổi. Hãy đăng nhập lại và thử lại.');
  }
  return Array.isArray(data.ids) ? data.ids.map(String) : [];
}

function errorText(error) {
  if (error?.response?.status === 401) return 'Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.';
  return error?.response?.data?.message || error?.message || 'Không kết nối được máy chủ. Hãy thử lại.';
}

// Chỉ nhập dữ liệu localStorage của CHÍNH tài khoản này; không nhập dữ liệu guest.
function legacyKeys(user) {
  const keys = [favoritesKey(user)];
  if (user.email) keys.push(favoritesKey({ email: user.email }));
  return [...new Set(keys)];
}

export async function loadRemoteFavorites(user, userId, force = false) {
  if (!userId) return;
  const current = getRemoteFavoritesSnapshot(userId);
  if (current.status === 'loading' || current.pending.length > 0) return;
  if (!force && current.status !== 'idle' && current.status !== 'error') return;

  const runGeneration = generation;
  patch(userId, { status: 'loading', error: '', ids: [] });

  try {
    const response = await getSavedFavorites();
    let ids = verifyAccount(response, userId);
    const keys = legacyKeys(user);
    const oldIds = [...new Set(keys.flatMap((key) => parseFavorites(readFavoritesRaw(key))))];
    let warning = '';

    if (oldIds.length) {
      try {
        const merged = await importSavedFavorites(oldIds);
        ids = verifyAccount(merged, userId);
        // Chỉ xóa bản lưu cũ sau khi Backend đã nhập thành công.
        keys.forEach((key) => window.localStorage.removeItem(key));
      } catch {
        warning = 'Chưa chuyển được danh sách yêu thích cũ lên MongoDB. Bản cũ vẫn được giữ trên trình duyệt này.';
      }
    }

    if (generation !== runGeneration) return;
    patch(userId, { ids, status: 'ready', error: warning, pending: [] });
  } catch (error) {
    if (generation !== runGeneration) return;
    patch(userId, { ids: [], status: 'error', error: errorText(error), pending: [] });
  }
}

export async function changeRemoteFavorite(userId, productId, shouldSave) {
  const id = String(productId ?? '');
  const state = getRemoteFavoritesSnapshot(userId);
  if (state.status !== 'ready') throw new Error('Danh sách yêu thích chưa đồng bộ xong.');
  if (state.pending.includes(id)) throw new Error('Scentify đang cập nhật sản phẩm này.');

  patch(userId, { pending: [...state.pending, id], error: '' });
  const runGeneration = generation;
  try {
    const data = shouldSave ? await saveFavorite(id) : await deleteSavedFavorite(id);
    verifyAccount(data, userId);
    if (runGeneration === generation) {
      // Chỉ thay đổi ID vừa thao tác; không ghi đè kết quả thao tác khác đang chạy.
      const fresh = getRemoteFavoritesSnapshot(userId);
      const ids = shouldSave
        ? [id, ...fresh.ids.filter((item) => item !== id)]
        : fresh.ids.filter((item) => item !== id);
      patch(userId, { ids, pending: fresh.pending.filter((item) => item !== id) });
    }
    return shouldSave;
  } catch (error) {
    if (runGeneration === generation) {
      const fresh = getRemoteFavoritesSnapshot(userId);
      patch(userId, { pending: fresh.pending.filter((item) => item !== id) });
    }
    throw new Error(errorText(error));
  }
}

export async function clearRemoteFavorites(userId) {
  const state = getRemoteFavoritesSnapshot(userId);
  if (state.status !== 'ready') throw new Error('Danh sách yêu thích chưa sẵn sàng.');
  if (state.pending.length) throw new Error('Đang có sản phẩm được cập nhật.');
  const runGeneration = generation;
  const data = await deleteAllSavedFavorites();
  verifyAccount(data, userId);
  if (generation === runGeneration) patch(userId, { ids: [] });
}
