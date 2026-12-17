import api from './api';

// AuthContext đã cấu hình Axios withCredentials để gửi cookie JWT HttpOnly.
export async function listManagementOrders({ page = 1, status = '', q = '' } = {}) {
  const { data } = await api.get('/management/orders', {
    params: { page, limit: 10, ...(status ? { status } : {}), ...(q ? { q } : {}) },
  });
  return data;
}

export async function changeManagementOrderStatus(id, status) {
  const { data } = await api.patch(`/management/orders/${encodeURIComponent(id)}/status`, { status });
  return data;
}

export async function confirmCollectedCOD(id) {
  const { data } = await api.patch(`/management/orders/${encodeURIComponent(id)}/collect-cod`);
  return data;
}


// Admin/Staff xác nhận sau khi đối soát giao dịch thật từ ngân hàng.
export async function confirmBankTransfer(id, bankTransferReference) {
  const { data } = await api.patch(`/management/orders/${encodeURIComponent(id)}/confirm-transfer`, {
    verified: true,
    bankTransferReference,
  });
  return data;
}
