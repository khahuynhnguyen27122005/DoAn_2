// Tận dụng Axios instance đang có trong frontend/src/services/api.js.
// api.js cần có baseURL trỏ đến http://localhost:5000/api (hoặc cổng BE thực tế).
import api from './api';

export async function fetchProducts() {
  const { data } = await api.get('/products');
  return data.products;
}

export async function fetchProductById(id) {
  const { data } = await api.get(`/products/${encodeURIComponent(id)}`);
  return data.product;
}
