
import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  Menu,
  X,
  Search,
  Heart,
  ShoppingBag,
  User,
} from 'lucide-react';

import NotificationBell from '../notifications/NotificationBell';

const links = [
  { to: '/products', label: 'Nước hoa' },
  { to: '/ai-finder', label: 'AI tư vấn' },
  { to: '/about', label: 'Về chúng tôi' },
];

export default function Header() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  // ======================================
  // HIỆU ỨNG HEADER KHI CUỘN
  // ======================================

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
    };

    onScroll();

    window.addEventListener('scroll', onScroll, {
      passive: true,
    });

    return () => {
      window.removeEventListener('scroll', onScroll);
    };
  }, []);

  // ======================================
  // KHÓA CUỘN KHI MỞ MENU MOBILE
  // ======================================

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;

    if (open) {
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  // Đóng menu khi nhấn ESC
  useEffect(() => {
    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };

    window.addEventListener('keydown', handleEscape);

    return () => {
      window.removeEventListener(
        'keydown',
        handleEscape
      );
    };
  }, []);

  // Đóng menu mobile khi chuyển sang màn hình lớn
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 768) {
        setOpen(false);
      }
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener(
        'resize',
        handleResize
      );
    };
  }, []);

  // ======================================
  // STYLE ICON
  // ======================================

  const iconBtn =
    'inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[#2a2623] transition hover:bg-[#ece2d3] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#85652c]';

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all duration-500 ${
        open
          ? 'bg-[#fbf8f3]'
          : scrolled
            ? 'bg-[#fbf8f3]/80 shadow-[0_1px_0_#ece2d3] backdrop-blur-xl'
            : 'bg-transparent'
      }`}
    >

      {/* ======================================
          THANH HEADER CHÍNH
          ====================================== */}

      <div
        className={`relative z-20 mx-auto flex max-w-7xl items-center justify-between px-4 transition-all duration-500 sm:px-6 lg:px-8 ${
          scrolled ? 'h-16' : 'h-20'
        }`}
      >

        {/* LOGO */}

        <Link
          to="/"
          className="font-serif text-2xl font-semibold tracking-wider text-[#1b1816] sm:text-3xl"
          onClick={() => setOpen(false)}
        >
          Scentify
        </Link>

        {/* ======================================
            MENU MÁY TÍNH
            ====================================== */}

        <nav
          aria-label="Menu chính"
          className="hidden items-center gap-5 md:flex lg:gap-10"
        >
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              className={({ isActive }) =>
                `group relative whitespace-nowrap py-2 text-sm transition-colors ${
                  isActive
                    ? 'font-medium text-[#85652c]'
                    : 'text-[#2a2623] hover:text-[#85652c]'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {l.label}

                  <span
                    className={`absolute inset-x-0 -bottom-0.5 h-px origin-left bg-[#85652c] transition-transform duration-300 ${
                      isActive
                        ? 'scale-x-100'
                        : 'scale-x-0 group-hover:scale-x-100'
                    }`}
                  />
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* ======================================
            KHU VỰC ICON
            ====================================== */}

        <div className="flex shrink-0 items-center">

          {/* TÌM KIẾM */}

          <Link
            to="/products"
            className={`${iconBtn} hidden lg:inline-flex`}
            aria-label="Tìm kiếm"
            title="Tìm kiếm"
          >
            <Search
              size={20}
              strokeWidth={1.6}
            />
          </Link>

          {/* YÊU THÍCH */}

          <Link
            to="/favorites"
            className={`${iconBtn} hidden sm:inline-flex`}
            aria-label="Yêu thích"
            title="Yêu thích"
          >
            <Heart
              size={20}
              strokeWidth={1.6}
            />
          </Link>

          {/* ======================================
              CHUÔNG THÔNG BÁO
              ====================================== */}

          {!open && (
            <div className="relative flex items-center justify-center">
              <NotificationBell />
            </div>
          )}

          {/* TÀI KHOẢN */}

          <Link
            to="/login"
            className={`${iconBtn} hidden sm:inline-flex`}
            aria-label="Tài khoản"
            title="Tài khoản"
          >
            <User
              size={20}
              strokeWidth={1.6}
            />
          </Link>

          {/* GIỎ HÀNG */}

          <Link
            to="/cart"
            className={iconBtn}
            aria-label="Giỏ hàng"
            title="Giỏ hàng"
            onClick={() => setOpen(false)}
          >
            <ShoppingBag
              size={20}
              strokeWidth={1.6}
            />
          </Link>

          {/* NÚT MENU MOBILE */}

          <button
            type="button"
            className={`${iconBtn} md:hidden`}
            aria-label={open ? 'Đóng menu' : 'Mở menu'}
            aria-expanded={open}
            aria-controls="mobile-navigation"
            onClick={() => setOpen((v) => !v)}
          >
            {open ? (
              <X size={22} />
            ) : (
              <Menu size={22} />
            )}
          </button>

        </div>
      </div>

      {/* ======================================
          MENU MOBILE TOÀN MÀN HÌNH
          ====================================== */}

      <div
        id="mobile-navigation"
        className={`fixed inset-x-0 top-0 z-10 h-[100dvh] overflow-y-auto bg-[#1b1816] px-6 pb-10 pt-28 transition-all duration-500 md:hidden ${
          open
            ? 'visible opacity-100'
            : 'invisible opacity-0'
        }`}
      >

        <p className="mb-5 text-xs uppercase tracking-[0.3em] text-[#c5a675]">
          Scentify Boutique
        </p>

        <nav
          aria-label="Menu di động"
          className="flex flex-col"
        >
          {[
            ...links,
            {
              to: '/favorites',
              label: 'Yêu thích',
            },
            {
              to: '/login',
              label: 'Tài khoản',
            },
            {
              to: '/cart',
              label: 'Giỏ hàng',
            },
          ].map((l, i) => (
            <Link
              key={l.to}
              to={l.to}
              onClick={() => setOpen(false)}
              style={{
                transitionDelay: open
                  ? `${i * 70 + 150}ms`
                  : '0ms',
              }}
              className={`border-b border-white/10 py-5 font-serif text-3xl text-[#fbf8f3] transition-all duration-700 hover:text-[#c5a675] sm:text-4xl ${
                open
                  ? 'translate-y-0 opacity-100'
                  : 'translate-y-6 opacity-0'
              }`}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="mt-12">
          <p className="font-serif text-xl italic text-[#c5a675]">
            Find your scent. Define your style.
          </p>

          <p className="mt-3 text-xs uppercase tracking-widest text-white/40">
            The Art of Fragrance
          </p>
        </div>

      </div>

    </header>
  );
}
