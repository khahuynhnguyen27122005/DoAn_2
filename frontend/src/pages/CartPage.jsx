import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useShop } from '../context/ShopContext';
import { useAuth } from '../context/AuthContext';
import { formatPrice, shippingFee } from '../data/products';

function CartProductImage({ product }) {
  const [failed, setFailed] = useState(false);
  return (
    <Link to={`/products/${product.id}`} className={`group flex h-48 w-full shrink-0 items-center justify-center overflow-hidden rounded-xl sm:h-40 sm:w-36 ${product.bg || 'bg-[#f3ebe2]'}`}>
      {product.image && !failed ? (
        <img src={product.image} alt={product.name} loading="lazy" onError={() => setFailed(true)} className="h-full w-full object-contain p-3 transition-transform duration-500 group-hover:scale-110" />
      ) : (
        <div className="px-3 text-center"><p className="font-serif text-xl text-[#5f5043]">{product.name}</p><p className="mt-2 text-xs text-[#987b58]">Scentify Boutique</p></div>
      )}
    </Link>
  );
}

export default function CartPage() {
  const { cart, subtotal, updateQuantity, removeFromCart } = useShop();
  const { user, loading: authLoading } = useAuth();
  const shipping = shippingFee(subtotal);
  const customer = user?.role === 'customer' && user?.status !== 'blocked';
  return (
    <main className="min-h-[70vh] bg-[#fbf8f3] px-5 pb-20 pt-28 text-[#1b1816]">
      <div className="mx-auto max-w-6xl">
        <p className="text-xs uppercase tracking-[0.3em] text-[#947042]">Scentify Boutique</p>
        <h1 className="mt-3 font-serif text-5xl">Giỏ hàng của bạn</h1>
        {cart.length === 0 ? (
          <div className="mt-12 rounded-2xl border border-[#e4d8c9] bg-white py-20 text-center">
            <p className="text-xl">Giỏ hàng hiện đang trống.</p>
            <Link to="/products" className="mt-7 inline-block rounded-full bg-[#1b1816] px-8 py-3 text-white">Khám phá nước hoa</Link>
          </div>
        ) : (
          <div className="mt-10 grid items-start gap-8 lg:grid-cols-[1fr_340px]">
            <div className="space-y-4">
              {cart.map((product) => (
                <div key={product.id} className="flex flex-col gap-5 rounded-2xl border border-[#e8dfd3] bg-white p-5 transition-shadow duration-300 hover:shadow-md sm:flex-row">
                  <CartProductImage key={product.image || product.id} product={product} />
                  <div className="flex-1">
                    <Link to={`/products/${product.id}`} className="font-serif text-2xl hover:underline">{product.name}</Link>
                    <p className="mt-1 text-sm text-[#776a60]">{product.brand} · {product.size}</p>
                    <p className="mt-3 font-semibold">{formatPrice(product.price)}</p>
                    <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center rounded-full border border-[#d9cabc]">
                        <button type="button" aria-label={`Giảm số lượng ${product.name}`} onClick={() => updateQuantity(product.id, product.quantity - 1)} className="rounded-l-full px-4 py-2 transition hover:bg-[#f1e9df]">−</button>
                        <span className="w-8 text-center">{product.quantity}</span>
                        <button type="button" aria-label={`Tăng số lượng ${product.name}`} onClick={() => updateQuantity(product.id, Math.min(99, product.quantity + 1))} className="rounded-r-full px-4 py-2 transition hover:bg-[#f1e9df]">+</button>
                      </div>
                      <button type="button" onClick={() => removeFromCart(product.id)} className="text-sm text-[#8c483d] underline transition hover:text-red-700">Xóa sản phẩm</button>
                    </div>
                    <div className="mt-4 border-t border-[#eee5d9] pt-3 text-sm"><span className="text-[#817365]">Thành tiền:</span><strong className="ml-2">{formatPrice(product.price * product.quantity)}</strong></div>
                  </div>
                </div>
              ))}
            </div>
            <aside className="rounded-2xl border border-[#e8dfd3] bg-white p-6 lg:sticky lg:top-28">
              <h2 className="font-serif text-2xl">Tóm tắt đơn hàng</h2>
              <div className="mt-7 space-y-4 text-sm">
                <div className="flex justify-between"><span>Tạm tính</span><strong>{formatPrice(subtotal)}</strong></div>
                <div className="flex justify-between"><span>Phí giao hàng (demo)</span><strong>{shipping === 0 ? 'Miễn phí' : formatPrice(shipping)}</strong></div>
              </div>
              <div className="mt-6 flex justify-between border-t border-[#e6dbce] pt-5 text-lg font-semibold"><span>Tổng cộng</span><span>{formatPrice(subtotal + shipping)}</span></div>
              <p className="mt-4 text-xs leading-5 text-[#817365]">Miễn phí giao hàng cho đơn từ 1.500.000đ (quy tắc demo).</p>
              {!authLoading && !customer && <p className="mt-5 rounded-xl bg-[#f5f0e9] p-3 text-sm text-[#75614a]">{user ? 'Chỉ tài khoản khách hàng được đặt hàng. Vui lòng chuyển tài khoản.' : 'Bạn cần đăng nhập hoặc tạo tài khoản để đặt hàng và theo dõi đơn hàng.'}</p>}
              {authLoading ? <button type="button" disabled className="mt-7 w-full rounded-full bg-[#1b1816] px-6 py-3 text-white opacity-50">Đang kiểm tra tài khoản...</button> : <Link to="/checkout" className="mt-7 block rounded-full bg-[#1b1816] px-6 py-3 text-center text-white transition duration-300 hover:bg-[#413429]">{customer ? 'Tiến hành đặt hàng' : user ? 'Kiểm tra tài khoản' : 'Đăng nhập để đặt hàng'}</Link>}
              <Link to="/products" className="mt-4 block text-center text-sm underline">Tiếp tục mua sắm</Link>
            </aside>
          </div>
        )}
      </div>
    </main>
  );
}
