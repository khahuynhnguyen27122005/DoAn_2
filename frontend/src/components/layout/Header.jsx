import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, X, Search, Heart, ShoppingBag, User } from 'lucide-react';

const links = [
  { to: '/products', label: 'Nước hoa' },
  { to: '/ai-finder', label: 'AI tư vấn' },
  { to: '/about', label: 'Về chúng tôi' },
];

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Khóa cuộn nền khi mở menu mobile
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [open]);

  const iconBtn =
    'inline-flex h-11 w-11 items-center justify-center rounded-full text-[#2a2623] transition hover:bg-[#ece2d3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#85652c]';

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${
        scrolled
          ? 'bg-[#fbf8f3]/80 shadow-[0_1px_0_#ece2d3] backdrop-blur-xl'
          : 'bg-transparent'
      }`}
    >
      <div
        className={`mx-auto flex max-w-7xl items-center justify-between px-4 transition-all duration-500 sm:px-6 lg:px-8 ${
          scrolled ? 'h-16' : 'h-20'
        }`}
      >
        <Link
          to="/"
          className="font-serif text-3xl font-semibold tracking-wider text-[#1b1816]"
          onClick={() => setOpen(false)}
        >
          Scentify
        </Link>

        <nav aria-label="Menu chính" className="hidden items-center gap-10 md:flex">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} className="group relative py-2 text-sm text-[#2a2623]">
              {l.label}
              <span className="absolute inset-x-0 -bottom-0.5 h-px origin-left scale-x-0 bg-[#85652c] transition-transform duration-300 group-hover:scale-x-100" />
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center">
          <Link to="/products" className={`${iconBtn} hidden sm:inline-flex`} aria-label="Tìm kiếm">
            <Search size={20} strokeWidth={1.6} />
          </Link>
          <Link to="/favorites" className={`${iconBtn} hidden sm:inline-flex`} aria-label="Yêu thích">
            <Heart size={20} strokeWidth={1.6} />
          </Link>
          <Link to="/login" className={`${iconBtn} hidden sm:inline-flex`} aria-label="Tài khoản">
            <User size={20} strokeWidth={1.6} />
          </Link>
          <Link to="/cart" className={iconBtn} aria-label="Giỏ hàng">
            <ShoppingBag size={20} strokeWidth={1.6} />
          </Link>
          <button
            type="button"
            className={`${iconBtn} md:hidden`}
            aria-label={open ? 'Đóng menu' : 'Mở menu'}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Menu mobile toàn màn hình */}
      <div
        className={`fixed inset-0 top-0 -z-10 bg-[#1b1816] px-6 pt-28 transition-all duration-500 md:hidden ${
          open ? 'visible opacity-100' : 'invisible opacity-0'
        }`}
      >
        <nav aria-label="Menu di động" className="flex flex-col">
          {[...links, { to: '/favorites', label: 'Yêu thích' }, { to: '/login', label: 'Đăng nhập' }].map((l, i) => (
            <Link
              key={l.to}
              to={l.to}
              onClick={() => setOpen(false)}
              style={{ transitionDelay: open ? `${i * 70 + 150}ms` : '0ms' }}
              className={`border-b border-white/10 py-5 font-serif text-4xl text-[#fbf8f3] transition-all duration-700 ${
                open ? 'translate-y-0 opacity-100' : 'translate-y-6 opacity-0'
              }`}
            >
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </header>
  );
}