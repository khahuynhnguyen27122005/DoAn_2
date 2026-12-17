import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { formatPrice } from '../data/products';
import { getGuestOrder, getSavedGuestOrderRefs } from '../services/orderService';

const statusLabel = {
  pending: 'Chờ xác nhận',
  confirmed: 'Đã xác nhận',
  shipping: 'Đang giao hàng',
  completed: 'Hoàn thành',
  cancelled: 'Đã hủy',
};

export default function OrderHistoryPage() {
  const location = useLocation();
  const newOrderId = location.state?.newOrderId;
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const refs = getSavedGuestOrderRefs();
    if (refs.length === 0) {
      setLoading(false);
      return () => { active = false; };
    }
    Promise.allSettled(refs.map(({ id, lookupToken }) => getGuestOrder(id, lookupToken)))
      .then((results) => {
        if (!active) return;
        const valid = results.filter((r) => r.status === 'fulfilled').map((r) => r.value);
        valid.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        setOrders(valid);
        if (valid.length !== refs.length) {
          setError('Một số đơn chưa tải được. Hãy kiểm tra Backend hoặc mã tra cứu được lưu.');
        }
      })
      .catch(() => { if (active) setError('Không tải được đơn hàng từ Backend.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  return (
    <main className="min-h-[70vh] bg-[#fbf8f3] px-5 pb-20 pt-28 text-[#1b1816]">
      <div className="mx-auto max-w-5xl">
        <p className="text-xs uppercase tracking-[0.3em] text-[#947042]">Scentify Boutique</p>
        <h1 className="mt-3 font-serif text-5xl">Lịch sử đơn hàng</h1>
        <p className="mt-3 text-sm text-[#76695f]">Dữ liệu đơn được tải từ MongoDB. Đây là đơn khách vãng lai trên trình duyệt này, chưa gắn tài khoản.</p>
        {newOrderId && <div role="status" className="mt-8 rounded-xl border border-green-200 bg-green-50 p-5 text-green-900">Đã gửi đơn hàng lên hệ thống. Trạng thái hiện tại: chờ xác nhận, chưa thanh toán.</div>}
        {loading && <p className="mt-8" role="status">Đang tải đơn hàng...</p>}
        {error && <p className="mt-7 rounded-xl bg-red-50 p-4 text-red-700" role="alert">{error}</p>}
        {!loading && orders.length === 0 ? (
          <div className="mt-10 rounded-xl border border-[#e8dfd3] bg-white py-20 text-center">
            <p>Chưa có đơn hàng nào tra cứu được trên trình duyệt này.</p>
            <Link to="/products" className="mt-6 inline-block rounded-full bg-[#1b1816] px-8 py-3 text-white">Mua sắm ngay</Link>
          </div>
        ) : (
          <div className="mt-9 space-y-6">
            {orders.map((order) => (
              <article key={order.id} className="overflow-hidden rounded-2xl border border-[#e8dfd3] bg-white">
                <div className="flex flex-wrap justify-between gap-3 bg-[#f2ede6] p-5">
                  <div><h2 className="font-semibold">Đơn #{order.code}</h2><p className="mt-1 text-sm text-[#74675b]">{new Date(order.createdAt).toLocaleString('vi-VN')}</p></div>
                  <span className="text-sm text-[#876438]">{statusLabel[order.status] || order.status}</span>
                </div>
                <div className="space-y-3 p-5">
                  {order.items.map((item) => (
                    <div key={item.productId} className="flex justify-between gap-3 text-sm">
                      <span>{item.name} · {item.size} × {item.quantity}</span>
                      <strong>{formatPrice(item.lineTotal)}</strong>
                    </div>
                  ))}
                  <p className="border-t border-[#eee5d8] pt-4 text-sm text-[#786b60]">Người nhận: {order.customer.name} · {order.customer.phone}</p>
                  <p className="text-sm text-[#786b60]">Địa chỉ: {order.customer.address}</p>
                  <p className="text-sm text-[#786b60]">Thanh toán: COD — {order.paymentStatus === 'paid' ? 'Đã thanh toán' : 'Chưa thanh toán'}</p>
                  <div className="flex justify-between border-t border-[#eee5d8] pt-4 text-lg font-semibold"><span>Tổng đơn</span><span>{formatPrice(order.total)}</span></div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
