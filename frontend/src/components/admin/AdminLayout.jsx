import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import SwitchAccountButton from '../auth/SwitchAccountButton';

// Danh sách menu quản trị Admin
const menu = [
  { label: 'Tổng quan', symbol: '▦', ready: true, to: '/admin' },
  { label: 'Sản phẩm', symbol: '◇', ready: true, to: '/admin/products' },
  { label: 'Đơn hàng', symbol: '▤', ready: true, to: '/admin/orders' },
  { label: 'Khách hàng', symbol: '♙', ready: true, to: '/admin/customers' },
  { label: 'Nhân viên', symbol: '♧', ready: true, to: '/admin/staff' },
  { label: 'Đánh giá', symbol: '☆', ready: true, to: '/admin/reviews' },
  { label: 'Thống kê', symbol: '▥', ready: true, to: '/admin/reports' },
];

export default function AdminLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Xác định trang Admin đang mở
  const inProducts = location.pathname.startsWith('/admin/products');
  const inOrders = location.pathname.startsWith('/admin/orders');
  const inCustomers = location.pathname.startsWith('/admin/customers');
  const inStaff = location.pathname.startsWith('/admin/staff');
  const inReviews = location.pathname.startsWith('/admin/reviews');
  const inReports = location.pathname.startsWith('/admin/reports');

  // Trạng thái giao diện
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoutBusy, setLogoutBusy] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  // Đăng xuất tài khoản Admin
  async function handleLogout() {
    if (logoutBusy) return;

    setLogoutBusy(true);
    setLogoutError('');

    try {
      await logout();
      navigate('/login', { replace: true });
    } catch {
      setLogoutError(
        'Đăng xuất chưa thành công. Vui lòng thử lại.'
      );
    } finally {
      setLogoutBusy(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f8f5f0] text-[#211b17]">

      {/* Lớp phủ menu trên điện thoại */}
      {menuOpen && (
        <button
          type="button"
          aria-label="Đóng menu"
          onClick={() => setMenuOpen(false)}
          className="fixed inset-0 z-30 bg-black/40 lg:hidden"
        />
      )}

      {/* SIDEBAR ADMIN */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[272px] flex-col border-r border-[#e6ddd1] bg-[#fffdfa] shadow-lg transition-transform lg:translate-x-0 lg:shadow-none ${
          menuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >

        {/* Logo Scentify */}
        <div className="border-b border-[#ebe2d6] px-7 py-7">
          <div className="flex items-center justify-between gap-3">
            <Link
              to="/admin"
              onClick={() => setMenuOpen(false)}
              className="font-serif text-3xl tracking-wide"
            >
              Scentify
            </Link>

            <button
              type="button"
              onClick={() => setMenuOpen(false)}
              className="rounded-lg p-2 text-[#6b5c50] lg:hidden"
              aria-label="Đóng menu"
            >
              ✕
            </button>
          </div>

          <p className="mt-2 text-[10px] font-semibold uppercase tracking-[0.28em] text-[#aa8757]">
            Admin console
          </p>
        </div>

        {/* MENU QUẢN TRỊ */}
        <nav
          className="flex-1 space-y-1 overflow-y-auto px-4 py-6"
          aria-label="Menu quản trị"
        >
          <p className="px-3 pb-3 text-xs font-semibold uppercase tracking-widest text-[#a59a8d]">
            Quản lý
          </p>

          {menu.map((item) =>
            item.ready ? (
              <Link
                key={item.label}
                to={item.to}
                aria-current={
                  location.pathname === item.to
                    ? 'page'
                    : undefined
                }
                onClick={() => setMenuOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold ${
                  location.pathname === item.to
                    ? 'bg-[#201b18] text-white'
                    : 'text-[#706155] hover:bg-[#f1e9df]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className="w-6 text-center text-lg"
                >
                  {item.symbol}
                </span>

                {item.label}
              </Link>
            ) : (
              <div
                key={item.label}
                aria-disabled="true"
                title="Sẽ triển khai ở bước tiếp theo"
                className="flex cursor-not-allowed items-center gap-3 rounded-xl px-4 py-3 text-sm text-[#998e82]"
              >
                <span
                  aria-hidden="true"
                  className="w-6 text-center text-lg"
                >
                  {item.symbol}
                </span>

                <span className="flex-1">
                  {item.label}
                </span>

                <span className="text-[10px]">
                  Sắp làm
                </span>
              </div>
            )
          )}
        </nav>

        {/* THÔNG TIN TÀI KHOẢN VÀ CÁC NÚT */}
        <div className="space-y-3 border-t border-[#ebe2d6] px-6 py-5 text-sm">

          {/* Tài khoản đang đăng nhập */}
          <p className="truncate font-semibold">
            {user?.name || 'Quản trị viên'}
          </p>

          <p className="truncate text-xs text-[#817366]">
            {user?.email || ''}
          </p>

          {/* Nút về cửa hàng */}
          <Link
            to="/"
            className="block rounded-lg border border-[#e1d4c4] px-3 py-2 text-center hover:bg-[#f7f1e9]"
          >
            ← Về cửa hàng
          </Link>

          {/* MỚI: Nút chuyển tài khoản */}
          <SwitchAccountButton
            className="w-full rounded-lg border border-[#b99c78] bg-white px-3 py-2 font-medium text-[#684a2d] transition hover:bg-[#f7f1e9] disabled:opacity-60"
          />

          {/* Nút đăng xuất hiện tại */}
          <button
            type="button"
            disabled={logoutBusy}
            onClick={handleLogout}
            className="w-full rounded-lg bg-[#f0e7dc] px-3 py-2 font-medium hover:bg-[#e9ddce] disabled:opacity-60"
          >
            {logoutBusy
              ? 'Đang đăng xuất...'
              : 'Đăng xuất'}
          </button>

          {/* Thông báo lỗi đăng xuất */}
          {logoutError && (
            <p
              role="alert"
              className="text-xs text-red-700"
            >
              {logoutError}
            </p>
          )}
        </div>
      </aside>

      {/* NỘI DUNG CHÍNH */}
      <div className="min-h-screen lg:pl-[272px]">

        {/* HEADER ADMIN */}
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-[#e9e0d5] bg-[#f8f5f0]/95 px-5 backdrop-blur sm:px-8 lg:px-10">

          <div className="flex items-center gap-3">

            {/* Mở menu trên điện thoại */}
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Mở menu quản trị"
              className="rounded-lg border border-[#dfd3c4] px-3 py-2 text-lg lg:hidden"
            >
              ☰
            </button>

            <div>
              <p className="text-xs uppercase tracking-widest text-[#9b7b55]">
                Khu vực quản trị
              </p>

              <p className="font-serif text-2xl">
                {inProducts
                  ? 'Quản lý sản phẩm'
                  : inOrders
                    ? 'Quản lý đơn hàng'
                    : inCustomers
                      ? 'Quản lý khách hàng'
                      : inStaff
                        ? 'Quản lý nhân viên'
                        : inReviews
                          ? 'Quản lý đánh giá'
                          : inReports
                          ? 'Thống kê kinh doanh'
                          : 'Tổng quan hệ thống'}
              </p>
            </div>
          </div>

          <span className="hidden rounded-full border border-[#dfd3c4] px-4 py-2 text-xs font-medium text-[#695a4d] sm:inline">
            Admin
          </span>
        </header>

        {/* Nội dung từng trang Admin */}
        <div className="mx-auto max-w-[1480px] px-5 py-8 sm:px-8 lg:px-10">
          {children}
        </div>
      </div>
    </div>
  );
}
