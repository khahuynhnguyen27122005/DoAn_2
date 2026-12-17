import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

/**
 * Chuyển tài khoản theo cách bắt buộc đăng nhập lại.
 * Không giữ mật khẩu, JWT hay phiên của tài khoản trước.
 * Chỉ điều hướng sau khi Backend xác nhận đăng xuất thành công.
 */
export default function SwitchAccountButton({ className = '' }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function handleSwitchAccount() {
    if (busy) return;
    setBusy(true);
    setError('');

    try {
      await logout(); // POST /api/auth/logout; xóa cookie HttpOnly và user trong AuthContext
      navigate('/login', { replace: true, state: { switchAccount: true } });
    } catch (err) {
      setError(err?.response?.data?.message || 'Chưa đăng xuất được. Vui lòng thử lại.');
    } finally {
      setBusy(false);
    }
  }

  if (!user) return null;

  return (
    <div className="min-w-0">
      <button
        type="button"
        onClick={handleSwitchAccount}
        disabled={busy}
        className={className || 'rounded-full border border-[#b99c78] bg-white px-5 py-2.5 text-sm font-semibold text-[#684a2d] transition hover:bg-[#f5eee6] disabled:cursor-wait disabled:opacity-60'}
      >
        {busy ? 'Đang chuyển tài khoản...' : '⇄ Chuyển tài khoản'}
      </button>
      {error && (
        <p role="alert" className="mt-2 max-w-xs text-xs text-red-700">
          {error}
        </p>
      )}
    </div>
  );
}
