import api from './api';

// isLoggedIn được lấy từ useAuth() ở CheckoutPage.
// Chỉ Backend (protect) quyết định ID tài khoản từ cookie JWT.
export async function createOrder(cart, customer, isLoggedIn = false, paymentMethod = 'COD') {
  const items = cart.map(({ id, quantity }) => ({ id, quantity }));
  const path = isLoggedIn ? '/orders/account' : '/orders';
  const { data } = await api.post(path, { customer, items, paymentMethod }, { withCredentials: true });
  return data;
}

export async function getMyOrders() {
  const { data } = await api.get('/orders/mine', { withCredentials: true });
  return data.orders;
}

export async function getGuestOrder(id, lookupToken) {
  const { data } = await api.get(`/orders/${encodeURIComponent(id)}`, {
    headers: { 'X-Order-Token': lookupToken },
  });
  return data.order;
}

const KEY = 'scentify_guest_order_refs_v1';

export function getSavedGuestOrderRefs() {
  try {
    const stored = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(stored)
      ? stored.filter((x) => x?.id && x?.lookupToken)
      : [];
  } catch {
    return [];
  }
}

// Đơn tài khoản không có lookupToken, không cần lưu token vào trình duyệt.
// Trả true để giữ tương thích CheckoutPage cũ đang gọi hàm này.
export function saveGuestOrderRef(id, lookupToken) {
  if (!lookupToken) return true;
  if (!id || typeof lookupToken !== 'string') return false;
  try {
    const previous = getSavedGuestOrderRefs();
    const next = [
      { id, lookupToken },
      ...previous.filter((order) => order.id !== id),
    ].slice(0, 50);
    localStorage.setItem(KEY, JSON.stringify(next));
    return true;
  } catch {
    return false;
  }
}


export async function cancelMyOrder(id, reason, notTransferred = false) {
  const { data } = await api.patch(`/orders/${encodeURIComponent(id)}/cancel`,
    { reason, notTransferred }, { withCredentials: true });
  return data;
}
