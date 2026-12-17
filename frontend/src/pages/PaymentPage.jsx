import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { formatPrice } from '../data/products';
import { getGuestOrder, getMyOrders, getSavedGuestOrderRefs } from '../services/orderService';

function paymentError(err) {
  if (err?.response?.status === 403) return 'Không có quyền tra cứu đơn này. Hãy dùng trình duyệt đã đặt hàng hoặc đăng nhập đúng tài khoản.';
  return err?.response?.data?.message || 'Không tải được thông tin thanh toán. Kiểm tra Backend và kết nối mạng.';
}

export default function PaymentPage() {
const params = useParams();
const id = params.orderId || params.id;
  const { user, loading: authLoading } = useAuth();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [qrFailed, setQrFailed] = useState(false);
  const [version, setVersion] = useState(0);

  const refresh = useCallback(() => setVersion((v) => v + 1), []);


useEffect(() => {
  if (authLoading) return;

  let active = true;

  async function loadOrder() {
    setLoading(true);
    setError('');
    setOrder(null);

    try {
      if (!id) {
        throw new Error('Không nhận được ID đơn hàng từ đường dẫn.');
      }

      const orderId = String(id);
      let found = null;

      // 1. Ưu tiên đơn thuộc tài khoản đang đăng nhập
      if (user) {
        const orders = await getMyOrders();

        found = orders.find(
          (item) =>
            String(item.id ?? item._id) === orderId
        );
      }

      // 2. Nếu chưa tìm thấy, kiểm tra đơn khách vãng lai
      if (!found) {
        const ref = getSavedGuestOrderRefs().find(
          (item) => String(item.id) === orderId
        );

        if (ref) {
          found = await getGuestOrder(
            orderId,
            ref.lookupToken
          );
        }
      }

      // 3. Kiểm tra kết quả
      if (!found) {
        throw new Error(
          'Không tìm thấy đơn hàng trong tài khoản hoặc trên trình duyệt này.'
        );
      }

      if (active) {
        setOrder(found);
      }

    } catch (err) {
      if (active) {
        setError(
          err?.response
            ? paymentError(err)
            : err.message || 'Không tải được đơn hàng.'
        );
      }
    } finally {
      if (active) {
        setLoading(false);
      }
    }
  }

  loadOrder();

  return () => {
    active = false;
  };
}, [id, user, authLoading, version]);


  async function copyValue(value, label) {
    try {
      await navigator.clipboard.writeText(String(value));
      setNotice(`Đã sao chép ${label}.`);
    } catch {
      setNotice(`Không thể tự sao chép. Bạn hãy chọn và copy ${label} thủ công.`);
    }
  }

  if (loading || authLoading) {
    return <main className="mx-auto min-h-[65vh] max-w-4xl px-5 py-32 text-center" role="status">Đang tải thông tin thanh toán...</main>;
  }

  if (error || !order) {
    return (
      <main className="mx-auto min-h-[65vh] max-w-3xl px-5 py-32 text-center">
        <h1 className="font-serif text-4xl">Không xem được thông tin thanh toán</h1>
        <p className="mt-5 text-red-700" role="alert">{error}</p>
        <Link to="/orders" className="mt-8 inline-block rounded-full bg-[#211c19] px-7 py-3 text-white">Về lịch sử đơn hàng</Link>
      </main>
    );
  }

  const isQr = order.paymentMethod === 'BANK_QR';
  const paid = order.paymentStatus === 'paid';
  const cancelled = order.status === 'cancelled';

  return (
    <main className="min-h-[70vh] bg-[#fbf8f3] px-5 pb-20 pt-28 text-[#211c19]">
      <div className="mx-auto max-w-5xl space-y-7">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#98754c]">Scentify · Thanh toán</p>
          <h1 className="mt-3 font-serif text-4xl sm:text-5xl">Thanh toán chuyển khoản QR</h1>
          <p className="mt-3 text-[#796d61]">Đơn #{order.code}</p>
        </div>
        {!isQr ? (
          <div className="rounded-2xl border border-[#e4d8c8] bg-white p-7">
            Đây là đơn COD. <Link to="/orders" className="font-semibold underline">Xem lịch sử đơn hàng</Link>.
          </div>
        ) : cancelled ? (
          <div className="rounded-2xl bg-red-50 p-7 text-red-800">Đơn đã hủy. Không thực hiện chuyển khoản cho đơn này.</div>
        ) : paid ? (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-7 text-emerald-900">
            <h2 className="font-semibold">Đã xác nhận thanh toán</h2>
            <p className="mt-2 text-sm">Admin/Staff đã đối soát và ghi nhận chuyển khoản. Bạn có thể theo dõi tiến độ giao hàng ở lịch sử đơn hàng.</p>
          </div>
        ) : (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
            <section className="rounded-2xl border border-[#e6dbce] bg-white p-7 shadow-sm">
              <h2 className="font-serif text-2xl">Quét mã ngân hàng</h2>
              <p className="mt-2 text-sm text-[#7c6e62]">Dùng ứng dụng ngân hàng để quét mã VietQR dưới đây.</p>
              <div className="mx-auto mt-6 max-w-[360px] overflow-hidden rounded-xl bg-[#f6f2e6] p-3">
                {qrFailed ? (
                  <p className="p-12 text-center text-sm text-red-700" role="alert">Không tìm thấy ảnh. Kiểm tra file frontend/public/payment/qr-ngan-hang.png</p>
                ) : (
                  <img src="/payment/qr-ngan-hang.png" alt="Mã QR ngân hàng do chủ cửa hàng Scentify cung cấp"
                    className="w-full object-contain" onError={() => setQrFailed(true)} />
                )}
              </div>
              <p className="mt-5 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
                <strong>QR tĩnh:</strong> Ngân hàng có thể không tự điền số tiền và nội dung. Hãy kiểm tra đúng <strong>tên người nhận</strong> trong app ngân hàng trước khi chuyển, sau đó tự nhập các thông tin bên cạnh.
              </p>
            </section>
            <section className="rounded-2xl border border-[#e6dbce] bg-white p-7 shadow-sm">
              <h2 className="font-serif text-2xl">Thông tin chuyển khoản</h2>
              <p className="mt-2 text-sm text-[#7c6e62]">Số tiền chính thức lấy từ đơn hàng trong MongoDB.</p>
              <div className="mt-6 space-y-5">
                <div className="rounded-xl bg-[#f6f1ea] p-5">
                  <p className="text-sm text-[#76695d]">Số tiền cần chuyển</p>
                  <p className="mt-2 text-3xl font-semibold">{formatPrice(order.total)}</p>
                  <button type="button" onClick={() => copyValue(order.total, 'số tiền')} className="mt-3 rounded-full border border-[#aa8b68] px-4 py-2 text-sm">Sao chép số tiền</button>
                </div>
                <div className="rounded-xl bg-[#f6f1ea] p-5">
                  <p className="text-sm text-[#76695d]">Nội dung chuyển khoản (nhập đúng)</p>
                  <p className="mt-2 break-all font-mono text-lg font-semibold">{order.code}</p>
                  <button type="button" onClick={() => copyValue(order.code, 'nội dung chuyển khoản')} className="mt-3 rounded-full border border-[#aa8b68] px-4 py-2 text-sm">Sao chép nội dung</button>
                </div>
                <div className="rounded-xl border border-[#ead9c4] p-4 text-sm text-[#725943]">
                  Trạng thái: <strong>Chờ đối soát thanh toán</strong>. Hãy chỉ chuyển khoản một lần. Không có xác nhận tự động; Admin/Staff sẽ xác nhận sau khi kiểm tra sao kê ngân hàng.
                </div>
              </div>
              {notice && <p role="status" className="mt-4 text-sm text-emerald-700">{notice}</p>}
              <div className="mt-7 flex flex-wrap gap-3">
                <button type="button" onClick={refresh} className="rounded-full bg-[#211c19] px-6 py-3 text-sm font-semibold text-white">Kiểm tra trạng thái</button>
                <Link to="/orders" className="rounded-full border border-[#cdb99d] px-6 py-3 text-sm">Lịch sử đơn hàng</Link>
              </div>
            </section>
          </div>
        )}
        {isQr && <p className="text-sm text-[#78695d]">Lưu ý: tạo đơn QR không đồng nghĩa đã thanh toán. Nếu phát hiện chuyển nhầm hoặc chuyển nhiều lần, hãy liên hệ người quản lý cửa hàng để được đối chiếu.</p>}
      </div>
    </main>
  );
}
