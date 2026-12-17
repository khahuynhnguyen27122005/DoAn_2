// Dữ liệu chỉ là mã sản phẩm; thông tin/giá luôn lấy mới từ Backend.
// Mỗi tài khoản dùng một kho riêng để không lẫn dữ liệu sau khi Chuyển tài khoản.
export const FAVORITES_EVENT = 'scentify:favorites-changed';
const PREFIX = 'scentify:favorites:v1:';
const MAX_FAVORITES = 200;

function validId(value) {
  const id = String(value ?? '').trim();
  return /^[a-zA-Z0-9_-]{1,100}$/.test(id) ? id : null;
}

export function favoritesKey(user) {
  if (!user) return `${PREFIX}guest`;
  const identifier = String(user.id ?? user._id ?? user.email ?? '').trim();
  // Dùng id tài khoản (hoặc email nếu backend không trả id).
  // Không nhập chung với danh sách khách vãng lai.
  return `${PREFIX}account:${encodeURIComponent(identifier || 'unknown')}`;
}

export function parseFavorites(raw) {
  try {
    const data = JSON.parse(raw || '[]');
    if (!Array.isArray(data)) return [];
    const result = [];
    const seen = new Set();
    for (const item of data) {
      const id = typeof item === 'string' ? validId(item) : null;
      if (!id || seen.has(id)) continue;
      result.push(id);
      seen.add(id);
      if (result.length >= MAX_FAVORITES) break;
    }
    return result;
  } catch {
    return [];
  }
}

export function nextFavorites(current, id, mode = 'toggle') {
  const target = validId(id);
  if (!target) throw new Error('Mã sản phẩm không hợp lệ.');
  const existing = parseFavorites(JSON.stringify(current));
  if (mode === 'remove') return existing.filter((item) => item !== target);
  if (existing.includes(target)) return existing.filter((item) => item !== target);
  return [target, ...existing].slice(0, MAX_FAVORITES);
}

export function readFavoritesRaw(key) {
  try {
    if (typeof window === 'undefined') return '[]';
    return window.localStorage.getItem(key) || '[]';
  } catch {
    return '[]';
  }
}

export function persistFavorites(key, ids) {
  // Không âm thầm coi là thành công khi trình duyệt chặn localStorage.
  window.localStorage.setItem(key, JSON.stringify(ids));
  window.dispatchEvent(new Event(FAVORITES_EVENT));
}

export function subscribeToFavorites(callback) {
  if (typeof window === 'undefined') return () => {};
  window.addEventListener('storage', callback); // cập nhật từ tab khác
  window.addEventListener(FAVORITES_EVENT, callback); // cập nhật cùng tab
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(FAVORITES_EVENT, callback);
  };
}
