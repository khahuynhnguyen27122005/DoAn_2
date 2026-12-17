import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

// Chặn truy cập giao diện. Backend vẫn phải kiểm tra quyền trên mỗi API.
export default function AdminRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#fbf8f3] px-5 text-[#75685c]" role="status">
        Đang xác minh quyền quản trị...
      </main>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (user.role !== 'admin') {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center bg-[#fbf8f3] px-6 text-center text-[#1b1816]">
        <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#987746]">Scentify · 403</p>
        <h1 className="mt-4 font-serif text-4xl">Không có quyền truy cập</h1>
        <p className="mt-4 max-w-md text-[#776a5e]">Khu vực này chỉ dành cho quản trị viên. Tài khoản của bạn không có quyền Admin.</p>
        <Link to="/" className="mt-8 rounded-full bg-[#1b1816] px-7 py-3 text-sm text-white">Về cửa hàng</Link>
      </main>
    );
  }

  return children;
}
