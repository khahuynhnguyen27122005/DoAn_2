import api from './api';

export async function listAdminProducts() {
  const { data } = await api.get('/admin/products');
  return data.products;
}

export async function createAdminProduct(product) {
  const { data } = await api.post('/admin/products', product);
  return data.product;
}

export async function updateAdminProduct(id, changes) {
  const { data } = await api.patch(`/admin/products/${encodeURIComponent(id)}`, changes);
  return data.product;
}
