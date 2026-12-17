import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useShop } from '../context/ShopContext';
import { formatPrice, shippingFee } from '../data/products';
import { createOrder, saveGuestOrderRef } from '../services/orderService';

const initial = { name: '', phone: '', address: '', note: '' };

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { cart, subtotal, removeFromCart } = useShop();
  const [form, setForm] = useState(initial);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [createdButNotSaved, setCreatedButNotSaved] = useState(false);
  const submitting = useRef(false);
  const shipping = shippingFee(subtotal); // ước tính ở FE; Backend sẽ tính lại.
  const inputClass = 'mt-2 w-full rounded-xl border border-[#dbd0c2] bg-white px-4 py-3 outline-none focus:border-[#997850]';

  async function onSubmit(event) {
    event.preventDefault();
    if (submitting.current || createdButNotSaved) return;
    const customer = {
      name: form.name.trim(),
      phone: form.phone.replace(/\s/g, ''),
      address: form.address.trim(),
      note: form.note.trim(),
    };
    if (customer.name.length < 2 || !/^0\d{9}$/.test(customer.phone) || customer.address.length < 8) {
      setError('Vui lòng nhập họ tên, số điện thoại Việt Nam 10 chữ số và địa chỉ đầy đủ.');
      return;
    }
    submitting.current = true;
    setBusy(true);
    setError('');
    try {
      const result = await createOrder(cart, customer);
      // Lưu mã tra cứu trước khi xoá giỏ, để còn xem được đơn sau khi tải lại.
      const saved = saveGuestOrderRef(result.order.id, result.lookupToken);
      if (!saved) {
        // Đơn đã được tạo; khóa nút đặt hàng để tránh vô tình gửi lần hai.
        setCreatedButNotSaved(true);
        setError(`Đã tạo đơn ${result.order.code} trên MongoDB nhưng không lưu được mã tra cứu trên trình duyệt. Hãy lưu lại mã: ${result.lookupToken}`);
        return;
      }
      cart.forEach((item) => removeFromCart(item.id));
      navigate('/orders', { state: { newOrderId: result.order.id } });
    } catch (err) {
      const message = err?.response?.data?.message;
      setError(message || 'Không gửi được đơn hàng. Vui lòng kiểm tra kết nối Backend trước khi thử lại.');
    } finally {
      submitting.current = false;
      setBusy(false);
    }
  }

  if (cart.length === 0) {
    return (
      <main className="mx-auto min-h-[70vh] max-w-3xl px-5 py-32 text-center">
        <h1 className="font-serif text-4xl">Chưa có sản phẩm để đặt hàng</h1>
        <Link to="/products" className="mt-8 inline-block rounded-full bg-[#1b1816] px-8 py-3 text-white">Tiếp tục mua sắm</Link>
      </main>
    );
  }

  return (
    <main className="min-h-[70vh] bg-[#fbf8f3] px-5 pb-20 pt-28 text-[#1b1816]">
      <div className="mx-auto max-w-6xl">
        <h1 className="font-serif text-5xl">Thông tin đặt hàng</h1>
        <p className="mt-3 text-[#7a6e62]">Đơn sẽ lưu vào MongoDB. Chưa thu tiền; thanh toán QR làm ở Giai đoạn 5.</p>
        <div className="mt-10 grid items-start gap-8 lg:grid-cols-[1fr_360px]">
          <form id="checkout-form" onSubmit={onSubmit} className="space-y-5 rounded-2xl border border-[#e8dfd3] bg-white p-7">
            <h2 className="font-serif text-2xl">Thông tin người nhận</h2>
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
            <div className="rounded-xl bg-[#f5f0e9] p-4 text-sm">
              <strong>Phương thức thanh toán:</strong> COD (thanh toán khi nhận hàng) — thử nghiệm.
            </div>
            {error && <p role="alert" className="whitespace-pre-wrap break-all rounded-xl bg-red-50 p-4 text-sm text-red-700">{error}</p>}
          </form>
          <aside className="rounded-2xl border border-[#e8dfd3] bg-white p-6">
            <h2 className="font-serif text-2xl">Đơn hàng của bạn</h2>
            <div className="mt-6 space-y-4">
              {cart.map((item) => (
                <div key={item.id} className="flex justify-between gap-4 text-sm">
                  <span>{item.name} × {item.quantity}</span><strong className="whitespace-nowrap">{formatPrice(item.price * item.quantity)}</strong>
                </div>
              ))}
            </div>
            <div className="mt-6 space-y-3 border-t border-[#e6dbce] pt-5 text-sm">
              <div className="flex justify-between"><span>Tạm tính (ước tính)</span><span>{formatPrice(subtotal)}</span></div>
              <div className="flex justify-between"><span>Giao hàng</span><span>{shipping === 0 ? 'Miễn phí' : formatPrice(shipping)}</span></div>
              <div className="flex justify-between border-t border-[#e6dbce] pt-4 text-lg font-semibold"><span>Tổng ước tính</span><span>{formatPrice(subtotal + shipping)}</span></div>
            </div>
            <p className="mt-3 text-xs text-[#76695f]">Giá và phí vận chuyển chính thức được tính lại tại Backend.</p>
            <button disabled={busy || createdButNotSaved} type="submit" form="checkout-form" className="mt-7 w-full rounded-full bg-[#1b1816] px-6 py-3 font-medium text-white hover:bg-[#39302b] disabled:cursor-not-allowed disabled:opacity-50">
              {busy ? 'Đang tạo đơn...' : 'Xác nhận đặt hàng'}
            </button>
            <Link to="/cart" className="mt-4 block text-center text-sm underline">Quay lại giỏ hàng</Link>
          </aside>
        </div>
      </div>
    </main>
  );
}
