import api from './api';

// Client chỉ gửi product id và quantity; Backend tự lấy giá thực từ MongoDB.
export async function createOrder(cart, customer) {
  const items = cart.map(({ id, quantity }) => ({ id, quantity }));
  const { data } = await api.post('/orders', { customer, items });
  return data; // { order, lookupToken }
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
    return Array.isArray(stored) ? stored.filter(x => x?.id && x?.lookupToken) : [];
  } catch {
    return [];
  }
}

export function saveGuestOrderRef(id, lookupToken) {
  try {
    const previous = getSavedGuestOrderRefs();
    const next = [{ id, lookupToken }, ...previous.filter((order) => order.id !== id)].slice(0, 50);
    localStorage.setItem(KEY, JSON.stringify(next));
    return true;
  } catch {
    return false;
  }
}
