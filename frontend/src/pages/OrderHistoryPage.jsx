import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import ReviewReply from '../components/reviews/ReviewReply';
import OrderReviewForm from '../components/reviews/OrderReviewForm';
import { getMyReviews } from '../services/reviewService';
import { useAuth } from '../context/AuthContext';
import { formatPrice } from '../data/products';
import {
  getMyOrders,
  getGuestOrder,
  getSavedGuestOrderRefs,
  cancelMyOrder,
} from '../services/orderService';

const statusLabel = {
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  shipping: 'Đang giao hàng',
  completed: 'Hoàn thành',
  cancelled: 'Đã hủy',
};

// Danh sách orders đã được sắp xếp mới nhất trước.
// Chỉ chọn một đơn thuộc tài khoản, đã hoàn thành, cho mỗi sản phẩm.
function selectReviewOrders(orders) {
  const selected = new Map();
  for (const order of orders) {
    if (order.source !== 'account' || order.status !== 'completed') continue;
    for (const item of order.items || []) {
      if (!item.productId) continue;
      const productId = String(item.productId);
      if (!selected.has(productId)) selected.set(productId, String(order.id));
    }
  }
  return selected;
}

// Remount khi đổi tài khoản để không hiển thị đơn của phiên trước.
export default function OrderHistoryPage() {
  const { user, loading: authLoading } = useAuth();
  if (authLoading) {
    return <main className="min-h-[70vh] bg-[#fbf8f3] px-5 pt-28 text-center" role="status">Đang kiểm tra tài khoản...</main>;
  }
  const sessionKey = user ? `${user.role}:${user.id || user._id || user.email || ''}` : 'guest';
  return <OrderHistoryContent key={sessionKey} user={user} authLoading={authLoading} />;
}

function OrderHistoryContent({ user, authLoading }) {
  const location = useLocation();
  const newOrderId = location.state?.newOrderId;

  const [orders, setOrders] = useState([]);
  const reviewOrderByProduct = useMemo(() => selectReviewOrders(orders), [orders]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reload, setReload] = useState(0);
  const [cancelId, setCancelId] = useState(null);
  const [reason, setReason] = useState('Thay đổi ý định mua hàng');
  const [notTransferred, setNotTransferred] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [actionMessage, setActionMessage] = useState('');
  const [actionError, setActionError] = useState('');
  const [syncWarning, setSyncWarning] = useState('');
  const cancelling = useRef(false);
  const mutationVersion = useRef(0);

  const accountKey = user?.role === 'customer' ? String(user.id || user._id || user.email || '') : '';
  const [reviewState, setReviewState] = useState({ key: '', items: {}, ready: false, error: '' });
  const [reviewReload, setReviewReload] = useState(0);
  useEffect(() => {
    let active = true;
    setReviewState({ key: accountKey, items: {}, ready: false, error: '' });
    if (!accountKey || authLoading) return;
    getMyReviews().then(rows => {
      if (active) setReviewState({ key: accountKey, items: Object.fromEntries(rows.map(row => [row.productId, row])), ready: true, error: '' });
    }).catch(() => { if (active) setReviewState({ key: accountKey, items: {}, ready: false, error: 'Không tải được trạng thái đánh giá.' }); });
    return () => { active = false; };
  }, [accountKey, authLoading, reviewReload, reload]);
  function saveReview(review) {
    setReviewState(prev => prev.key === accountKey ? { ...prev, items: { ...prev.items, [review.productId]: review } } : prev);
  }
  function refreshReviews() { setReviewReload(n => n + 1); }

  function canCancel(order) {
    return user?.role === 'customer' && order.source === 'account' &&
      order.status === 'pending' && order.paymentStatus === 'unpaid';
  }

  function openCancel(order) {
    setCancelId(order.id);
    setReason('Thay đổi ý định mua hàng');
    setNotTransferred(false);
    setActionMessage('');
    setActionError('');
  }

  async function handleCancel(order) {
    if (cancelling.current || loading || authLoading || !canCancel(order) || !reason.trim()) return;
    if (order.paymentMethod === 'BANK_QR' && !notTransferred) return;
    cancelling.current = true;
    mutationVersion.current += 1;
    setBusyId(order.id);
    setActionError('');
    setActionMessage('');
    try {
      // Đọc lại từ server ngay trước khi hủy, không tin trạng thái đang hiển thị.
      const latest = await getMyOrders();
      if (!Array.isArray(latest)) throw new Error('Dữ liệu đơn hàng không hợp lệ.');
      const current = latest.find(item => String(item.id) === String(order.id));
      if (!current || current.status !== 'pending' || current.paymentStatus !== 'unpaid') {
        setOrders(prev => prev.map(item => item.id === order.id && current
          ? { ...item, ...current, source: 'account' } : item));
        setCancelId(null);
        setActionError('Đơn không còn đủ điều kiện hủy. Vui lòng kiểm tra trạng thái mới nhất.');
        setReload(value => value + 1);
        return;
      }
      const result = await cancelMyOrder(order.id, reason.trim(), notTransferred);
      if (result?.order?.status !== 'cancelled' || String(result?.order?.id) !== String(order.id)) {
        throw new Error('Phản hồi hủy đơn không hợp lệ.');
      }
      // Hiển thị trạng thái đã được Backend xác nhận, không tự đổi trước khi API thành công.
      setOrders((prev) => prev.map((item) => item.id === order.id
        ? { ...item, ...result.order, source: 'account' } : item));
      setActionMessage(result.message || 'Đã hủy đơn hàng.');
      setCancelId(null);
    } catch (err) {
      setActionError(err?.response?.data?.message || 'Không xác nhận được kết quả hủy. Vui lòng xem lại trạng thái đơn.');
      setCancelId(null);
      setReload((value) => value + 1);
    } finally {
      mutationVersion.current += 1;
      cancelling.current = false;
      setBusyId(null);
    }
  }

  useEffect(() => {
    if (authLoading) return;
    let active = true;
    let initialReady = false;
    let refreshing = false;

    async function loadOrders() {
      setLoading(true);
      setError('');

      const guestRefs = getSavedGuestOrderRefs();
      // Đơn tài khoản chỉ có thể đọc khi cookie JWT hợp lệ.
      const accountRequest = accountKey ? getMyOrders() : Promise.resolve([]);
      // Đơn khách cũ vẫn được tra cứu bằng token lưu trên trình duyệt.
      const guestRequest = Promise.allSettled(
        guestRefs.map(({ id, lookupToken }) => getGuestOrder(id, lookupToken))
      );

      const [accountResult, guestResult] = await Promise.allSettled([
        accountRequest,
        guestRequest,
      ]);
      if (!active) return;

      const messages = [];
      const accountOrders = accountResult.status === 'fulfilled'
        ? accountResult.value
        : [];
      if (accountResult.status === 'rejected') {
        messages.push('Không tải được đơn của tài khoản. Hãy kiểm tra phiên đăng nhập và Backend.');
      }

      const settledGuest = guestResult.status === 'fulfilled'
        ? guestResult.value
        : [];
      const guestOrders = settledGuest
        .filter((result) => result.status === 'fulfilled')
        .map((result) => result.value);
      if (guestResult.status === 'rejected' || guestOrders.length !== guestRefs.length) {
        messages.push('Một số đơn khách lưu trên trình duyệt không tra cứu được.');
      }

      // Tránh lặp một đơn xuất hiện ở cả hai danh sách.
      const orderById = new Map();
      for (const order of guestOrders) {
        orderById.set(order.id, { ...order, source: 'guest' });
      }
      for (const order of accountOrders) {
        orderById.set(order.id, { ...order, source: 'account' });
      }
      const combined = [...orderById.values()]
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      setOrders(combined);
      setError(messages.join(' '));
      setLoading(false);
      initialReady = true;
    }

    // Chỉ làm mới đơn tài khoản. Không gọi lặp API tra cứu khách cũ
    // (API đó có giới hạn tần suất). Không thay đổi UI đang nhập lý do hủy.
    async function refreshAccountOrders() {
      if (!active || !initialReady || !accountKey || refreshing ||
          cancelling.current || document.visibilityState !== 'visible') return;
      refreshing = true;
      const version = mutationVersion.current;
      try {
        const rows = await getMyOrders();
        if (!Array.isArray(rows)) throw new Error('Dữ liệu đơn hàng không hợp lệ.');
        if (!active || cancelling.current || version !== mutationVersion.current) return;
        setOrders(prev => {
          const merged = new Map(prev.filter(order => order.source === 'guest')
            .map(order => [order.id, order]));
          for (const order of rows) merged.set(order.id, { ...order, source: 'account' });
          return [...merged.values()].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        });
        setCancelId(id => {
          if (!id) return null;
          const current = rows.find(order => order.id === id);
          return current?.status === 'pending' && current.paymentStatus === 'unpaid' ? id : null;
        });
        setSyncWarning('');
      } catch {
        if (active && version === mutationVersion.current) {
          setSyncWarning('Chưa cập nhật được trạng thái mới nhất. Hãy làm mới hoặc kiểm tra kết nối.');
        }
      } finally {
        refreshing = false;
      }
    }

    loadOrders().catch(() => {
      if (active) {
        setError('Không tải được lịch sử đơn hàng.');
        setLoading(false);
      }
    });

    const timer = accountKey ? window.setInterval(refreshAccountOrders, 10000) : null;
    if (accountKey) {
      window.addEventListener('focus', refreshAccountOrders);
      document.addEventListener('visibilitychange', refreshAccountOrders);
    }
    return () => {
      active = false;
      if (timer !== null) window.clearInterval(timer);
      window.removeEventListener('focus', refreshAccountOrders);
      document.removeEventListener('visibilitychange', refreshAccountOrders);
    };
  }, [accountKey, authLoading, reload]);

  return (
    <main className="min-h-[70vh] bg-[#fbf8f3] px-5 pb-20 pt-28 text-[#1b1816]">
      <div className="mx-auto max-w-5xl">
        <p className="text-xs uppercase tracking-[0.3em] text-[#947042]">Scentify Boutique</p>
        <h1 className="mt-3 font-serif text-5xl">Lịch sử đơn hàng</h1>
        <p className="mt-3 text-sm text-[#76695f]">
          {user
            ? 'Đơn gắn tài khoản được tải từ MongoDB, kể cả khi đăng nhập trên thiết bị khác. Đơn khách cũ có mã tra cứu trên trình duyệt này cũng được hiển thị riêng.'
            : 'Bạn đang xem đơn khách vãng lai có mã tra cứu trên trình duyệt này. Đăng nhập để xem các đơn gắn với tài khoản.'}
        </p>

        {newOrderId && (
          <p role="status" className="mt-8 rounded-xl border border-green-200 bg-green-50 p-5 text-green-900">
            Đã gửi đơn hàng lên hệ thống. Bạn có thể theo dõi trạng thái mới nhất bên dưới.
          </p>
        )}

        {(loading || authLoading) && <p className="mt-8" role="status">Đang tải đơn hàng...</p>}
        {error && <p className="mt-7 rounded-xl bg-red-50 p-4 text-red-700" role="alert">{error}</p>}
        {actionMessage && <p role="status" className="mt-5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">{actionMessage}</p>}
        {actionError && <p role="alert" className="mt-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">{actionError}</p>}
        <button type="button" onClick={() => setReload((value) => value + 1)} disabled={loading || authLoading || Boolean(busyId)} className="mt-5 rounded-full border border-[#d9cabc] bg-white px-5 py-2 text-sm hover:bg-[#f2ede6] disabled:opacity-50">↻ Làm mới đơn hàng</button>

        {accountKey && <p className="mt-3 text-xs text-[#76695f]">Trạng thái đơn thuộc tài khoản tự cập nhật mỗi 10 giây khi trang đang mở.</p>}
        {syncWarning && <p role="status" className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">{syncWarning}</p>}

        {!loading && !authLoading && orders.length === 0 ? (
          <div className="mt-10 rounded-xl border border-[#e8dfd3] bg-white py-20 text-center">
            <p>Chưa có đơn hàng nào tra cứu được.</p>
            <Link to="/products" className="mt-6 inline-block rounded-full bg-[#1b1816] px-8 py-3 text-white">
              Mua sắm ngay
            </Link>
          </div>
        ) : (
          <div className="mt-9 space-y-6">
            {orders.map((order) => (
              <article key={order.id} className="overflow-hidden rounded-2xl border border-[#e8dfd3] bg-white">
                <div className="flex flex-wrap justify-between gap-3 bg-[#f2ede6] p-5">
                  <div>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-[#876438]">
                      {order.source === 'account' ? 'Đơn thuộc tài khoản' : 'Đơn khách lưu trên trình duyệt'}
                    </p>
                    <h2 className="font-semibold">Đơn #{order.code}</h2>
                    <p className="mt-1 text-sm text-[#74675b]">
                      {new Date(order.createdAt).toLocaleString('vi-VN')}
                    </p>
                  </div>
                  <span className="text-sm text-[#876438]">
                    {statusLabel[order.status] || order.status}
                  </span>
                </div>
                <div className="space-y-3 p-5">
                  {order.items.map((item) => (
                    <div key={item.productId} className="sr-order-item">
                      <div className="sr-order-row text-sm">
                        {item.image && <img src={item.image} alt={item.name} loading="lazy" onError={e => { e.currentTarget.hidden = true; }} />}
                        <div><Link to={`/products/${item.productId}`} className="font-serif text-lg hover:underline">{item.name}</Link><p className="mt-1 text-[#786b60]">{item.size} · Số lượng: {item.quantity}</p></div>
                        <strong>{formatPrice(item.lineTotal)}</strong>
                      </div>
                      {!loading && !authLoading && accountKey && order.source === 'account' && order.status === 'completed' && reviewOrderByProduct.get(String(item.productId)) === String(order.id) && reviewState.key === accountKey && (
                        reviewState.ready ? <><OrderReviewForm key={`${accountKey}-${order.id}-${item.productId}`} orderId={order.id} item={item} existing={reviewState.items[item.productId]} onSaved={saveReview} onRefresh={refreshReviews} /><ReviewReply reply={reviewState.items[item.productId]?.adminReply} /></> : reviewState.error ? <div className="sr-error" role="alert">{reviewState.error} <button type="button" className="sr-outline" onClick={refreshReviews}>Thử lại</button></div> : <p className="sr-muted">Đang kiểm tra đánh giá…</p>
                      )}
                    </div>
                  ))}
                  <p className="border-t border-[#eee5d8] pt-4 text-sm text-[#786b60]">
                    Người nhận: {order.customer.name} · {order.customer.phone}
                  </p>
                  <p className="text-sm text-[#786b60]">Địa chỉ: {order.customer.address}</p>
                  <p className="text-sm text-[#786b60]">
                    Thanh toán: {order.paymentMethod === 'BANK_QR' ? 'Chuyển khoản QR' : 'COD'} — {order.paymentStatus === 'paid' ? 'Đã thanh toán' : 'Chưa thanh toán'}
                  </p>
                  {order.paymentMethod === 'BANK_QR' && order.paymentStatus === 'unpaid' && order.status !== 'cancelled' && (
                    <Link to={`/payment/${order.id}`} className="inline-block rounded-full border border-[#9a7854] px-5 py-2 text-sm font-semibold text-[#674b2e] hover:bg-[#f6eee4]">
                      Xem hướng dẫn chuyển khoản QR
                    </Link>
                  )}
                  {order.status === 'cancelled' && (
                    <div className="rounded-xl border border-red-100 bg-red-50 p-4 text-sm text-red-800">
                      <p className="font-semibold">Đơn hàng đã hủy.</p>
                      {order.cancellationReason && <p className="mt-1 break-words">Lý do: {order.cancellationReason}</p>}
                      {order.paymentMethod === 'BANK_QR' && <p className="mt-2">Không chuyển khoản cho đơn này. Nếu đã chuyển tiền, hãy liên hệ cửa hàng để đối soát và xử lý hoàn tiền.</p>}
                    </div>
                  )}
                  {canCancel(order) && (
                    cancelId === order.id ? (
                      <div className="space-y-4 rounded-xl border border-[#e8d5ca] bg-[#fffaf6] p-4">
                        <p className="font-semibold text-[#674b2e]">Xác nhận hủy đơn hàng</p>
                        <p className="text-xs leading-5 text-[#786b60]">Sau khi hủy, đơn không thể khôi phục. Số lượng sản phẩm sẽ được trả về kho.</p>
                        <label className="block text-sm">Lý do hủy
                          <select value={reason} onChange={(e) => setReason(e.target.value)} disabled={Boolean(busyId)} className="mt-2 w-full rounded-lg border border-[#d9cabc] bg-white p-3">
                            <option>Thay đổi ý định mua hàng</option>
                            <option>Muốn đặt sản phẩm khác</option>
                            <option>Nhập sai thông tin nhận hàng</option>
                            <option>Lý do khác</option>
                          </select>
                        </label>
                        {order.paymentMethod === 'BANK_QR' && (
                          <div className="space-y-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
                            <p>QR tĩnh chưa tự đối soát. Nếu bạn đã chuyển khoản hoặc chưa chắc chắn, không hủy tại đây; hãy liên hệ cửa hàng.</p>
                            <label className="flex items-start gap-2"><input type="checkbox" checked={notTransferred} disabled={Boolean(busyId)} onChange={(e) => setNotTransferred(e.target.checked)} className="mt-1" /> Tôi xác nhận chưa chuyển khoản cho đơn này.</label>
                          </div>
                        )}
                        <div className="flex flex-wrap gap-3">
                          <button type="button" disabled={Boolean(busyId)} onClick={() => setCancelId(null)} className="rounded-full border border-[#d9cabc] px-5 py-2 text-sm disabled:opacity-50">Quay lại</button>
                          <button type="button" disabled={Boolean(busyId) || loading || authLoading || (order.paymentMethod === 'BANK_QR' && !notTransferred)} onClick={() => handleCancel(order)} className="rounded-full bg-[#a34438] px-5 py-2 text-sm font-semibold text-white hover:bg-[#84362c] disabled:cursor-not-allowed disabled:opacity-50">{busyId === order.id ? 'Đang hủy...' : 'Xác nhận hủy'}</button>
                        </div>
                      </div>
                    ) : (
                      <div><button type="button" disabled={Boolean(busyId) || loading} onClick={() => openCancel(order)} className="rounded-full border border-[#a34438] px-5 py-2 text-sm font-semibold text-[#a34438] hover:bg-red-50 disabled:opacity-50">Hủy đơn hàng</button></div>
                    )
                  )}
                  <div className="flex justify-between border-t border-[#eee5d8] pt-4 text-lg font-semibold">
                    <span>Tổng đơn</span>
                    <span>{formatPrice(order.total)}</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
