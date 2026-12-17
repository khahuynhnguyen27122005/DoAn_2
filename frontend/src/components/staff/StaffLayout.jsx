import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import SwitchAccountButton from '../auth/SwitchAccountButton';

// Danh sách menu nhân viên
const menu = [
  { label: 'Tổng quan', symbol: '▦', ready: true, to: '/staff' },
  { label: 'Sản phẩm', symbol: '◇', ready: true, to: '/staff/products' },
  { label: 'Đơn hàng', symbol: '▤', ready: true, to: '/staff/orders' },
  { label: 'Tồn kho', symbol: '▧', ready: true, to: '/staff/inventory' },
  { label: 'Thanh toán', symbol: '₫', ready: true, to: '/staff/payments' },
  { label: 'Khách hàng', symbol: '♙', ready: true, to: '/staff/customers' },
];

export default function StaffLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Xác định trang nhân viên đang mở
  const inProducts = location.pathname.startsWith('/staff/products');
  const inOrders = location.pathname.startsWith('/staff/orders');
  const inCustomers = location.pathname.startsWith('/staff/customers');
  const inInventory = location.pathname.startsWith('/staff/inventory');
  const inPayments = location.pathname.startsWith('/staff/payments');

  function isActive(path) {
    if (path === '/staff') {
      return ['/staff', '/staff/', '/staff/dashboard'].includes(location.pathname);
    }
    return location.pathname === path || location.pathname.startsWith(`${path}/`);
  }

  // Trạng thái giao diện
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoutBusy, setLogoutBusy] = useState(false);
  const [logoutError, setLogoutError] = useState('');

  // Đăng xuất tài khoản nhân viên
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

      {/* SIDEBAR STAFF */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-[272px] max-w-[90vw] flex-col border-r border-[#e6ddd1] bg-[#fffdfa] shadow-lg transition-transform lg:translate-x-0 lg:shadow-none ${
          menuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >

        {/* Logo Scentify */}
        <div className="border-b border-[#ebe2d6] px-7 py-7">
          <div className="flex items-center justify-between gap-3">
            <Link
              to="/staff"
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
            Staff console
          </p>
        </div>

        {/* MENU NHÂN VIÊN */}
        <nav
          className="min-h-0 flex-1 space-y-1 overflow-y-auto px-4 py-6"
          aria-label="Menu nhân viên"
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
                  isActive(item.to)
                    ? 'page'
                    : undefined
                }
                onClick={() => setMenuOpen(false)}
                className={`flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold ${
                  isActive(item.to)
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
            {user?.name || 'Nhân viên'}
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

          {user?.role === 'admin' && (
            <Link to="/admin" className="block rounded-lg border border-[#e1d4c4] px-3 py-2 text-center hover:bg-[#f7f1e9]">
              ← Về quản trị
            </Link>
          )}

          {/* Nút chuyển tài khoản */}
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

        {/* HEADER STAFF */}
        <header className="sticky top-0 z-20 flex h-20 items-center justify-between border-b border-[#e9e0d5] bg-[#f8f5f0]/95 px-5 backdrop-blur sm:px-8 lg:px-10">

          <div className="flex items-center gap-3">

            {/* Mở menu trên điện thoại */}
            <button
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-label="Mở menu nhân viên"
              aria-expanded={menuOpen}
              className="rounded-lg border border-[#dfd3c4] px-3 py-2 text-lg lg:hidden"
            >
              ☰
            </button>

            <div>
              <p className="text-xs uppercase tracking-widest text-[#9b7b55]">
                Khu vực nhân viên
              </p>

              <p className="font-serif text-2xl">
                {inProducts
                  ? 'Quản lý sản phẩm'
                  : inOrders
                    ? 'Quản lý đơn hàng'
                    : inCustomers
                      ? 'Thông tin khách hàng'
                      : inInventory
                        ? 'Quản lý tồn kho'
                        : inPayments
                          ? 'Quản lý thanh toán'
                          : 'Tổng quan hệ thống'}
              </p>
            </div>
          </div>

          <span className="hidden rounded-full border border-[#dfd3c4] px-4 py-2 text-xs font-medium text-[#695a4d] sm:inline">
            {user?.role === 'admin' ? 'Admin' : 'Staff'}
          </span>
        </header>

        {/* Nội dung từng trang Staff */}
        <div className="mx-auto max-w-[1480px] px-5 py-8 sm:px-8 lg:px-10">
          {children}
        </div>
      </div>
    </div>
  );
}
