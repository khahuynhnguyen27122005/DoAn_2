// Dùng cùng địa chỉ API và cơ chế JWT cookie của Scentify.
// VITE_STAFF_API_URL có thể đặt riêng, ví dụ http://localhost:5000/api.
const base = (import.meta.env.VITE_STAFF_API_URL || import.meta.env.VITE_API_URL || '/api').replace(/\/+$/, '');
const api = /\/api$/i.test(base) ? base : `${base}/api`;
async function request(path, { method = 'GET', body, signal } = {}) {
  const response = await fetch(`${api}/staff${path}`, {
    method, credentials: 'include', signal,
    ...(body === undefined ? {} : { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }),
  });
  const data = await response.json().catch(() => null);
  if (!response.ok || !data?.success) {
    const err = new Error(data?.message || `Không gọi được API Staff (${response.status}). Kiểm tra địa chỉ API và Backend.`);
    err.status = response.status;
    throw err;
  }
  return data;
}
export const getStaffProducts = (params, signal) => request(`/products?${new URLSearchParams(params)}`, { signal });
export const updateStaffProduct = (id, body) => request(`/products/${encodeURIComponent(id)}`, { method: 'PATCH', body });
export const updateStaffStock = (id, body) => request(`/products/${encodeURIComponent(id)}/stock`, { method: 'PATCH', body });
export const getStaffCustomers = (params, signal) => request(`/customers?${new URLSearchParams(params)}`, { signal });
