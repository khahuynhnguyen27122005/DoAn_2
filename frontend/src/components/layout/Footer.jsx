import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="border-t border-[#d9c9b0] bg-[#f5efe6]">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-3 lg:px-8">
        <div>
          <p className="font-serif text-3xl font-semibold tracking-wider text-[#1b1816]">Scentify</p>
          <p className="mt-2 text-sm text-[#5d554e]">Find your scent. Define your style.</p>
        </div>
        <nav aria-label="Khám phá">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#5d554e]">Khám phá</p>
          <ul className="mt-4 space-y-1 text-sm">
            <li><Link className="inline-block py-2 hover:text-[#85652c]" to="/products">Nước hoa</Link></li>
            <li><Link className="inline-block py-2 hover:text-[#85652c]" to="/ai-finder">AI tư vấn</Link></li>
            <li><Link className="inline-block py-2 hover:text-[#85652c]" to="/about">Về chúng tôi</Link></li>
          </ul>
        </nav>
        <nav aria-label="Tài khoản">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#5d554e]">Tài khoản</p>
          <ul className="mt-4 space-y-1 text-sm">
            <li><Link className="inline-block py-2 hover:text-[#85652c]" to="/login">Đăng nhập</Link></li>
            <li><Link className="inline-block py-2 hover:text-[#85652c]" to="/favorites">Yêu thích</Link></li>
            <li><Link className="inline-block py-2 hover:text-[#85652c]" to="/cart">Giỏ hàng</Link></li>
          </ul>
        </nav>
      </div>
      <p className="border-t border-[#d9c9b0] py-5 text-center text-xs text-[#5d554e]">
        © 2026 Scentify. Đồ án học phần.
      </p>
    </footer>
  );
}