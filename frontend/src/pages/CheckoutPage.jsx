import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useShop } from '../context/ShopContext';
import { useAuth } from '../context/AuthContext';
import { formatPrice, shippingFee } from '../data/products';
import { createOrder } from '../services/orderService';

const initial = { name: '', phone: '', address: '', note: '' };
const inputClass = 'mt-2 w-full rounded-xl border border-[#dbd0c2] bg-white px-4 py-3 outline-none focus:border-[#997850]';
const checkoutState = { from: '/checkout' };

function rememberRegistration() {
  try { sessionStorage.setItem('scentify.checkoutAfterRegister', String(Date.now() + 30 * 60 * 1000)); } catch { /* route state still available */ }
}

function CheckoutGate({ user, loading }) {
  return (
    <main className="min-h-[70vh] bg-[#fbf8f3] px-5 pb-20 pt-32 text-[#1b1816]">
      <section className="mx-auto max-w-md rounded-2xl border border-[#e4d8c9] bg-white p-8 text-center shadow-sm">
        <p className="text-xs uppercase tracking-[0.28em] text-[#947042]">Scentify Boutique</p>
        <h1 className="mt-4 font-serif text-3xl">{loading ? 'Đang kiểm tra tài khoản' : user ? 'Cần tài khoản khách hàng' : 'Đăng nhập để tiếp tục'}</h1>
        <p className="mt-4 text-sm leading-6 text-[#7a6e62]">{loading ? 'Đang xác thực phiên đăng nhập.' : user ? 'Tài khoản hiện tại không có quyền đặt hàng. Vui lòng chuyển sang tài khoản khách hàng đang hoạt động.' : 'Vui lòng đăng nhập hoặc tạo tài khoản để đặt hàng, theo dõi trạng thái đơn hàng và nhận thông báo. Bạn vẫn có thể tiếp tục mua sắm.'}</p>
        {!loading && !user && <>
          <Link to="/login" state={checkoutState} className="mt-7 block rounded-full bg-[#1b1816] px-6 py-3 text-white hover:bg-[#413429]">Đăng nhập</Link>
          <Link to="/register" state={checkoutState} onClick={rememberRegistration} className="mt-3 block rounded-full border border-[#d9cabc] px-6 py-3 text-[#6e4b25] hover:bg-[#f5f0e9]">Tạo tài khoản mới</Link>
        </>}
        {!loading && user && <Link to={user.role === 'admin' ? '/admin' : user.role === 'staff' ? '/staff' : '/account'} className="mt-7 block rounded-full bg-[#1b1816] px-6 py-3 text-white">Về khu vực tài khoản</Link>}
        <Link to="/cart" className="mt-5 block text-sm underline">Quay lại giỏ hàng</Link>
      </section>
    </main>
  );
}

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const { cart, subtotal, removeFromCart } = useShop();
  const [form, setForm] = useState(initial);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('COD');
  const submitting = useRef(false);
  const completed = useRef(false);
  const customerAllowed = Boolean(user && user.role === 'customer' && user.status !== 'blocked');
  const shipping = shippingFee(subtotal);

  // Reset dữ liệu người nhận khi đổi tài khoản, tránh dùng thông tin của người trước.
  const accountKey = user?.id || user?._id || user?.email || '';
  const accountDetails = useRef(user);
  accountDetails.current = user;
  useEffect(() => {
    const current = accountDetails.current;
    setForm({ name: current?.name || '', phone: current?.phone || '', address: current?.address || '', note: '' });
    setError('');
    setPaymentMethod('COD');
    if (current?.role === 'customer') {
      try { sessionStorage.removeItem('scentify.checkoutAfterRegister'); } catch { /* storage unavailable */ }
    }
  }, [accountKey]);

  async function onSubmit(event) {
    event.preventDefault();
    if (submitting.current || completed.current || authLoading) return;
    if (!customerAllowed) { setError('Vui lòng đăng nhập bằng tài khoản khách hàng.'); return; }
    if (!cart.length) { setError('Giỏ hàng đang trống.'); return; }
    const customer = { name: form.name.trim(), phone: form.phone.replace(/\s/g, ''), address: form.address.trim(), note: form.note.trim() };
    if (customer.name.length < 2 || !/^0\d{9}$/.test(customer.phone) || customer.address.length < 8) {
      setError('Vui lòng nhập họ tên, số điện thoại Việt Nam 10 chữ số và địa chỉ đầy đủ.');
      return;
    }
    submitting.current = true;
    setBusy(true);
    setError('');
    try {
      // Luôn dùng API đặt hàng tài khoản; không lưu mã tra cứu vãng lai cho đơn mới.
      const result = await createOrder(cart, customer, true, paymentMethod);
      completed.current = true;
      const id = result?.order?.id;
      if (!id) {
        setError('API đã trả về thành công nhưng thiếu mã đơn. Vui lòng kiểm tra lịch sử đơn hàng trước khi thử lại.');
        return;
      }
      cart.forEach((item) => removeFromCart(item.id));
      navigate(paymentMethod === 'BANK_QR' ? `/payment/${id}` : '/orders', { state: { newOrderId: id }, replace: true });
    } catch (err) {
      if (err?.response?.status === 401) {
        setError('Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại rồi kiểm tra giỏ hàng.');
      } else {
        setError(err?.response?.data?.message || 'Không xác định được kết quả đặt hàng. Hãy kiểm tra lịch sử đơn hàng trước khi thử lại.');
      }
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  if (authLoading || !customerAllowed) return <CheckoutGate user={user} loading={authLoading} />;
  if (cart.length === 0) return (
    <main className="mx-auto min-h-[70vh] max-w-3xl px-5 py-32 text-center">
      <h1 className="font-serif text-4xl">Chưa có sản phẩm để đặt hàng</h1>
      <Link to="/products" className="mt-8 inline-block rounded-full bg-[#1b1816] px-8 py-3 text-white">Tiếp tục mua sắm</Link>
    </main>
  );
  return (
    <main className="min-h-[70vh] bg-[#fbf8f3] px-5 pb-20 pt-28 text-[#1b1816]">
      <div className="mx-auto max-w-6xl">
        <h1 className="font-serif text-5xl">Thông tin đặt hàng</h1>
        <p className="mt-3 text-[#7a6e62]">Đơn hàng được lưu vào tài khoản của bạn. Có thể chọn COD hoặc chuyển khoản QR.</p>
        <div className="mt-10 grid items-start gap-8 lg:grid-cols-[1fr_360px]">
          <form id="checkout-form" onSubmit={onSubmit} className="space-y-5 rounded-2xl border border-[#e8dfd3] bg-white p-7">
            <h2 className="font-serif text-2xl">Thông tin người nhận</h2>
            <p className="rounded-xl bg-[#f5f0e9] p-3 text-sm text-[#75614a]">Tài khoản đặt hàng: <strong>{user.email || user.name}</strong></p>
            <label className="block text-sm font-medium">Họ và tên *
              <input required maxLength={100} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={inputClass} placeholder="Nguyễn Văn A" />
            </label>
            <label className="block text-sm font-medium">Số điện thoại *
              <input required inputMode="tel" maxLength={15} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputClass} placeholder="09xxxxxxxx" />
            </label>
            <label className="block text-sm font-medium">Địa chỉ giao hàng *
              <textarea required rows={3} maxLength={300} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className={inputClass} placeholder="Số nhà, đường, phường/xã, tỉnh/thành phố" />
            </label>
            <label className="block text-sm font-medium">Ghi chú
              <textarea rows={3} maxLength={500} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} className={inputClass} placeholder="Ghi chú thêm (không bắt buộc)" />
            </label>
            <fieldset disabled={busy} className="rounded-xl bg-[#f5f0e9] p-4 text-sm">
              <legend className="px-1 font-semibold">Phương thức thanh toán</legend>
              <div className="space-y-3">
                <label className="flex cursor-pointer items-start gap-3"><input type="radio" name="paymentMethod" value="COD" checked={paymentMethod === 'COD'} onChange={() => setPaymentMethod('COD')} className="mt-1" /><span><strong>COD – Thanh toán khi nhận hàng</strong><span className="block text-[#776a5e]">Giao hàng rồi thu tiền.</span></span></label>
                <label className="flex cursor-pointer items-start gap-3"><input type="radio" name="paymentMethod" value="BANK_QR" checked={paymentMethod === 'BANK_QR'} onChange={() => setPaymentMethod('BANK_QR')} className="mt-1" /><span><strong>Chuyển khoản ngân hàng – Quét QR</strong><span className="block text-[#776a5e]">Tạo đơn xong sẽ thấy QR, số tiền và nội dung chuyển khoản.</span></span></label>
              </div>
            </fieldset>
            {error && <p role="alert" className="whitespace-pre-wrap break-all rounded-xl bg-red-50 p-4 text-sm text-red-700">{error} <Link to="/orders" className="underline">Kiểm tra đơn hàng</Link></p>}
          </form>
          <aside className="rounded-2xl border border-[#e8dfd3] bg-white p-6">
            <h2 className="font-serif text-2xl">Đơn hàng của bạn</h2>
            <div className="mt-6 space-y-4">{cart.map((item) => <div key={item.id} className="flex justify-between gap-4 text-sm"><span>{item.name} × {item.quantity}</span><strong className="whitespace-nowrap">{formatPrice(item.price * item.quantity)}</strong></div>)}</div>
            <div className="mt-6 space-y-3 border-t border-[#e6dbce] pt-5 text-sm">
              <div className="flex justify-between"><span>Tạm tính (ước tính)</span><span>{formatPrice(subtotal)}</span></div>
              <div className="flex justify-between"><span>Giao hàng</span><span>{shipping === 0 ? 'Miễn phí' : formatPrice(shipping)}</span></div>
              <div className="flex justify-between border-t border-[#e6dbce] pt-4 text-lg font-semibold"><span>Tổng ước tính</span><span>{formatPrice(subtotal + shipping)}</span></div>
            </div>
            <p className="mt-3 text-xs text-[#76695f]">Giá và phí vận chuyển chính thức được tính lại tại Backend.</p>
            <button disabled={busy || completed.current || authLoading || !customerAllowed} type="submit" form="checkout-form" className="mt-7 w-full rounded-full bg-[#1b1816] px-6 py-3 font-medium text-white hover:bg-[#39302b] disabled:cursor-not-allowed disabled:opacity-50">{busy ? 'Đang tạo đơn...' : paymentMethod === 'BANK_QR' ? 'Tạo đơn & xem mã QR' : 'Xác nhận đặt hàng'}</button>
            <Link to="/cart" className="mt-4 block text-center text-sm underline">Quay lại giỏ hàng</Link>
          </aside>
        </div>
      </div>
    </main>
  );
}
