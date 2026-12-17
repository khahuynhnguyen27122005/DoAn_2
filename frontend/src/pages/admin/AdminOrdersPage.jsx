import { useCallback, useEffect, useState } from 'react';
import {
  listManagementOrders,
  changeManagementOrderStatus,
  confirmCollectedCOD,
  confirmBankTransfer,
} from '../../services/managementOrderService';

const statusNames = {
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  shipping: 'Đang giao',
  completed: 'Hoàn thành',
  cancelled: 'Đã hủy',
};
const statusStyles = {
  pending: 'bg-amber-50 text-amber-800',
  confirmed: 'bg-blue-50 text-blue-700',
  shipping: 'bg-indigo-50 text-indigo-700',
  completed: 'bg-emerald-50 text-emerald-700',
  cancelled: 'bg-red-50 text-red-700',
};

const nextSteps = {
  pending: [
    { to: 'confirmed', label: 'Xác nhận đơn' },
    { to: 'cancelled', label: 'Hủy đơn', danger: true }
  ],

  confirmed: [
    { to: 'shipping', label: 'Xác nhận bắt đầu giao hàng' },
    { to: 'cancelled', label: 'Hủy đơn', danger: true }
  ],

  shipping: [
    { to: 'completed', label: 'Giao thành công' }
  ],

  completed: [],
  cancelled: []
};

const money = (value) => new Intl.NumberFormat('vi-VN', {
  style: 'currency', currency: 'VND', maximumFractionDigits: 0,
}).format(Number(value) || 0);
const dateTime = (value) => value ? new Date(value).toLocaleString('vi-VN') : '—';
const messageOf = (error) => {
  if (error?.response?.status === 401) return 'Phiên đăng nhập không hợp lệ, vui lòng đăng nhập lại.';
  if (error?.response?.status === 403) return 'Tài khoản không được cấp quyền xử lý đơn hàng.';
  return error?.response?.data?.message || 'Không kết nối được API đơn hàng. Hãy kiểm tra Backend và CORS.';
};

function StatusChip({ status }) {
  return (
    <span className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${statusStyles[status] || 'bg-stone-100 text-stone-700'}`}>
      {statusNames[status] || status}
    </span>
  );
}

export default function AdminOrdersPage({ staffMode = false }) {
  const [orders, setOrders] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [searchText, setSearchText] = useState('');
  const [q, setQ] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [expandedId, setExpandedId] = useState(null);
  const [reload, setReload] = useState(0);

  const load = useCallback(() => setReload((x) => x + 1), []);

  useEffect(() => {
    let live = true;
    setLoading(true);
    setError('');
    listManagementOrders({ page, status, q })
      .then((result) => {
        if (!live) return;
        setOrders(result.orders || []);
        setPagination(result.pagination || { page: 1, pages: 1, total: 0 });
      })
      .catch((err) => { if (live) setError(messageOf(err)); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [page, status, q, reload]);

  async function updateStatus(order, target) {
    const warning = target === 'cancelled'
      ? `Bạn chắc chắn muốn HỦY đơn ${order.code}? Tồn kho sẽ được hoàn lại, không thể hoàn tác bằng nút này.`
      : target === 'shipping' && order.paymentMethod === 'BANK_QR'
        ? `Đơn ${order.code} đã được đối soát và ghi nhận thanh toán. XÁC NHẬN BẮT ĐẦU GIAO HÀNG?`
        : `Chuyển đơn ${order.code} sang "${statusNames[target]}"?`;
    if (!window.confirm(warning)) return;
    setBusyId(order.id);
    setError('');
    setNotice('');
    try {
      const result = await changeManagementOrderStatus(order.id, target);
      setNotice(result.message || 'Đã cập nhật đơn hàng.');
      load();
    } catch (err) {
      setError(messageOf(err));
      load();
    } finally {
      setBusyId(null);
    }
  }


async function collectBankTransfer(order) {
  if (
    order.paymentMethod !== 'BANK_QR' ||
    order.paymentStatus !== 'unpaid' ||
    order.status !== 'confirmed'
  ) return;

  const confirmed = window.confirm(
    `Bạn đã kiểm tra tài khoản ngân hàng?\n\n` +
    `Mã đơn: ${order.code}\n` +
    `Số tiền: ${money(order.total)}\n\n` +
    `Chỉ nhấn OK khi đã thực sự nhận đủ tiền.`
  );

  if (!confirmed) return;

  setBusyId(order.id);
  setError('');
  setNotice('');

  try {
    const result = await confirmBankTransfer(order.id, '');

    setNotice(
      result.message || 'Đã xác nhận nhận chuyển khoản thành công.'
    );

    load();
  } catch (err) {
    setError(messageOf(err));
    load();
  } finally {
    setBusyId(null);
  }
}


  async function collectCOD(order) {
    if (!window.confirm(`Xác nhận bạn đã nhận đủ tiền COD của đơn ${order.code} (${money(order.total)})?`)) return;
    setBusyId(order.id);
    setError('');
    setNotice('');
    try {
      const result = await confirmCollectedCOD(order.id);
      setNotice(result.message || 'Đã ghi nhận thu COD.');
      load();
    } catch (err) {
      setError(messageOf(err));
      load();
    } finally {
      setBusyId(null);
    }
  }

  function submitSearch(event) {
    event.preventDefault();
    setPage(1);
    setQ(searchText.trim());
  }

  return (
    <main className="space-y-6 text-[#201b18]">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#9d794a]">Scentify · Quản lý đơn hàng</p>
          <h1 className="mt-2 font-serif text-4xl">{staffMode ? 'Xử lý đơn hàng' : 'Quản lý đơn hàng'}</h1>
          <p className="mt-2 text-sm text-[#827467]">Dữ liệu từ MongoDB Atlas · COD và QR chuyển khoản (đối soát thủ công) · Không xóa đơn hàng.</p>
        </div>
        <button type="button" onClick={load} disabled={loading || Boolean(busyId)}
          className="rounded-full border border-[#d9c7b3] bg-white px-5 py-2.5 text-sm hover:bg-[#f3ebe2] disabled:opacity-50">
          ↻ Làm mới
        </button>
      </div>

      <div className="rounded-2xl border border-[#e7dccc] bg-white p-5 shadow-sm">
        <form onSubmit={submitSearch} className="grid items-end gap-3 sm:grid-cols-[1fr_220px_auto]">
          <label className="text-sm text-[#75685c]">
            Tìm theo mã đơn, tên khách hoặc số điện thoại
            <input value={searchText} maxLength={80} onChange={(e) => setSearchText(e.target.value)} placeholder="Ví dụ: SC2026..."
              className="mt-2 w-full rounded-xl border border-[#d8cbbd] px-4 py-3 text-[#201b18] outline-none focus:border-[#96754d]" />
          </label>
          <label className="text-sm text-[#75685c]">
            Trạng thái
            <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}
              className="mt-2 w-full rounded-xl border border-[#d8cbbd] bg-white px-4 py-3 text-[#201b18]">
              <option value="">Tất cả trạng thái</option>
              {Object.entries(statusNames).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          <button type="submit" className="rounded-xl bg-[#211c19] px-6 py-3 font-semibold text-white hover:bg-[#3b322d]">Tìm kiếm</button>
        </form>
        <p className="mt-4 text-sm text-[#827467]">Tìm thấy <strong>{pagination.total || 0}</strong> đơn hàng</p>
      </div>

      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{error}</p>}
      {notice && <p role="status" className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">{notice}</p>}
      {loading ? <p role="status" className="rounded-xl bg-white p-8 text-center">Đang tải đơn hàng từ Backend...</p> : (
        <div className="overflow-hidden rounded-2xl border border-[#e7dccc] bg-white shadow-sm">
          {orders.length === 0 ? (
            <p className="p-10 text-center text-[#7a6d60]">Chưa có đơn hàng phù hợp bộ lọc.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[920px] text-left text-sm">
                <thead className="bg-[#f5f0e9] text-xs uppercase tracking-wider text-[#8a7a6a]">
                  <tr>
                    <th className="px-5 py-4">Đơn hàng</th><th className="px-4 py-4">Khách hàng</th>
                    <th className="px-4 py-4">Tổng tiền</th><th className="px-4 py-4">Trạng thái</th>
                    <th className="px-4 py-4">Thanh toán</th><th className="px-4 py-4">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eee7df]">
                  {orders.map((order) => (
                    <tr key={order.id} className="align-top">
                      <td className="px-5 py-5">
                        <p className="max-w-[210px] break-all font-semibold">{order.code}</p>
                        <p className="mt-2 text-xs text-[#938579]">{dateTime(order.createdAt)}</p>
                        <button type="button" onClick={() => setExpandedId(expandedId === order.id ? null : order.id)}
                          className="mt-2 text-xs font-semibold text-[#866039] underline underline-offset-4">
                          {expandedId === order.id ? 'Thu gọn' : 'Xem chi tiết'}
                        </button>
                        {expandedId === order.id && (
                          <div className="mt-4 w-[340px] max-w-full space-y-2 rounded-xl bg-[#f8f4ed] p-4 text-xs leading-5 text-[#6b5b4e]">
                            <p><strong>Người nhận:</strong> {order.customer?.name || '—'}</p>
                            <p><strong>Điện thoại:</strong> {order.customer?.phone || '—'}</p>
                            <p><strong>Địa chỉ:</strong> {order.customer?.address || '—'}</p>
                            {order.customer?.note && <p><strong>Ghi chú:</strong> {order.customer.note}</p>}
                            <div className="border-t border-[#e5d9c9] pt-2">
                              {(order.items || []).map((item, index) => (
                                <p key={`${item.productId}-${index}`} className="mt-1">{item.name} {item.size} × {item.quantity} — {money(item.lineTotal)}</p>
                              ))}
                            </div>
                            <p>Tiền hàng: {money(order.subtotal)} · Giao hàng: {money(order.shipping)}</p>
                            <p>{order.userId ? 'Đơn đã gắn tài khoản' : 'Đơn khách vãng lai'}</p>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-5">
                        <p className="font-semibold">{order.customer?.name || '—'}</p>
                        <p className="mt-1 text-xs text-[#817266]">{order.customer?.phone || '—'}</p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-5 font-semibold">{money(order.total)}</td>
                      <td className="px-4 py-5"><StatusChip status={order.status} /></td>
                      <td className="px-4 py-5 text-xs">
                        <p>{order.paymentMethod === 'BANK_QR' ? 'Chuyển khoản QR' : 'COD'}</p>
                        <p className={order.paymentStatus === 'paid' ? 'mt-1 font-semibold text-emerald-700' : 'mt-1 text-amber-700'}>
                          {order.paymentStatus === 'paid' ? 'Đã thu tiền' : 'Chưa thanh toán'}
                        </p>
                      </td>
                      <td className="px-4 py-5">
                        <div className="flex min-w-[155px] flex-col gap-2">
                          {(nextSteps[order.status] || [])
                            .filter((step) => !(step.to === 'shipping' && order.paymentMethod === 'BANK_QR' && order.paymentStatus !== 'paid'))
                            .map((step) => (
                            <button key={step.to} type="button" disabled={Boolean(busyId)}
                              onClick={() => updateStatus(order, step.to)}
                              className={`rounded-lg border px-3 py-2 text-xs font-semibold disabled:opacity-50 ${step.danger ? 'border-red-200 text-red-700 hover:bg-red-50' : 'border-[#d9c7b3] text-[#3f332a] hover:bg-[#f5f0e9]'}`}>
                              {busyId === order.id
                                ? 'Đang xử lý...'
                                : step.to === 'shipping' && order.paymentMethod === 'BANK_QR'
                                  ? 'Xác nhận bắt đầu giao hàng'
                                  : step.label}
                            </button>
                          ))}
                          {order.status === 'completed' && order.paymentMethod === 'COD' && order.paymentStatus === 'unpaid' && (
                            <button type="button" disabled={Boolean(busyId)} onClick={() => collectCOD(order)}
                              className="rounded-lg bg-[#221c18] px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">
                              Xác nhận đã thu COD
                            </button>
                          )}
                          {order.paymentMethod === 'BANK_QR' && order.paymentStatus === 'unpaid' && order.status !== 'cancelled' && (
                            <button type="button" disabled={Boolean(busyId)} onClick={() => collectBankTransfer(order)}
                              className="rounded-lg bg-[#221c18] px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">
                              Xác nhận đã nhận chuyển khoản
                            </button>
                          )}
                          {order.status === 'confirmed' && order.paymentMethod === 'BANK_QR' && order.paymentStatus === 'paid' && (
                            <p className="text-xs font-medium textx-emerald-700">Đã đối soát QR, sẵn sàng giao hàng.</p>
                          )}
                          {order.status === 'confirmed' && order.paymentMethod === 'BANK_QR' && order.paymentStatus === 'unpaid' && (
                            <p className="text-xs text-amber-700">Chỉ giao hàng sau khi xác minh tiền đã về.</p>
                          )}
                          {order.status === 'cancelled' && <span className="text-xs text-[#8a7a6a]">Đã hủy và hoàn kho</span>}
                          {order.status === 'completed' && order.paymentStatus === 'paid' && <span className="text-xs text-emerald-700">Đã hoàn tất</span>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      <div className="flex items-center justify-between gap-4 text-sm">
        <p className="text-[#88786b]">Trang {pagination.page || page} / {pagination.pages || 1}</p>
        <div className="flex gap-2">
          <button type="button" disabled={loading || page <= 1} onClick={() => setPage((x) => Math.max(1, x - 1))}
            className="rounded-lg border border-[#d7c9b9] bg-white px-4 py-2 disabled:opacity-40">Trang trước</button>
          <button type="button" disabled={loading || page >= (pagination.pages || 1)} onClick={() => setPage((x) => x + 1)}
            className="rounded-lg border border-[#d7c9b9] bg-white px-4 py-2 disabled:opacity-40">Trang sau</button>
        </div>
      </div>
      <p className="text-xs text-[#9b8978]">Quy trình an toàn: chỉ hủy đơn chưa giao và chưa thanh toán. Hủy sẽ hoàn tồn kho trong transaction MongoDB. Chỉ đánh dấu COD đã thu sau khi giao thành công.</p>
    </main>
  );
}
