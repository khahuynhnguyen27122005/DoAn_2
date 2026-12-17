import { Link, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function StaffRoute({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <main role="status" className="grid min-h-screen place-content-center bg-[#faf7f2]">Đang kiểm tra quyền nhân viên...</main>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (!['staff', 'admin'].includes(user.role)) {
    return (
      <main className="grid min-h-screen place-content-center bg-[#faf7f2] px-6 text-center">
        <h1 className="font-serif text-4xl">Không có quyền truy cập</h1>
        <p className="mt-4">Khu vực này dành cho Staff hoặc Admin.</p>
        <Link to="/" className="mt-7 underline">Quay về cửa hàng</Link>
      </main>
    );
  }
  return children;
}
