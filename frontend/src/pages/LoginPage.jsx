import { useEffect, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

function getHomeByRole(role) {
  switch (role) {
    case 'admin': return '/admin';
    case 'staff': return '/staff';
    case 'customer': return '/account';
    default: return '/';
  }
}

const CHECKOUT_KEY = 'scentify.checkoutAfterRegister';

function hasCheckoutIntent() {
  try {
    const until = Number(sessionStorage.getItem(CHECKOUT_KEY));
    return Number.isFinite(until) && until > Date.now();
  } catch { return false; }
}
function clearCheckoutIntent() {
  try { sessionStorage.removeItem(CHECKOUT_KEY); } catch { /* storage unavailable */ }
}
function rememberCheckoutIntent() {
  try { sessionStorage.setItem(CHECKOUT_KEY, String(Date.now() + 30 * 60 * 1000)); } catch { /* state remains available */ }
}

function getRedirectPath(role, state, pendingCheckout) {
  if (role === 'admin' || role === 'staff' || state?.switchAccount) {
    return getHomeByRole(role);
  }
  const from = state?.from;
  if (typeof from === 'string' && from.startsWith('/') &&
      !from.startsWith('//') && !from.includes('\\') &&
      !/^\/(admin|staff|login|register)(\/|[?#]|$)/i.test(from)) {
    return from;
  }
  if (role === 'customer' && pendingCheckout) return '/checkout';
  return getHomeByRole(role);
}

export default function LoginPage() {
  const { user, login, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [pendingCheckout] = useState(hasCheckoutIntent);
  const redirect = getRedirectPath(user?.role, location.state, pendingCheckout);
  const fromCheckout = location.state?.from === '/checkout' || (pendingCheckout && !location.state?.switchAccount);

  useEffect(() => {
    if (user) clearCheckoutIntent();
  }, [user]);

  if (user) {
    return <Navigate to={redirect} replace />;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (busy || authLoading) return;
    setError('');
    setBusy(true);
    try {
      const loggedIn = await login(email.trim().toLowerCase(), password);
      clearCheckoutIntent();
      navigate(getRedirectPath(loggedIn.role, location.state, pendingCheckout), { replace: true });
    } catch (err) {
      setError(err?.response?.data?.message || 'Không đăng nhập được. Vui lòng kiểm tra Backend.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-[75vh] bg-[#fbf8f3] px-5 pb-24 pt-32 text-[#1b1816]">
      <div className="mx-auto max-w-md rounded-2xl border border-[#e7ddcf] bg-white px-6 py-9 shadow-sm sm:px-10">
        <p className="text-center text-xs font-semibold uppercase tracking-[0.28em] text-[#977445]">Scentify Boutique</p>
        <h1 className="mt-4 text-center font-serif text-4xl">Đăng nhập</h1>
        <p className="mt-3 text-center text-sm text-[#7a6e62]">{fromCheckout ? 'Vui lòng đăng nhập để tiếp tục đặt hàng. Giỏ hàng sẽ không bị xóa bởi trang này.' : 'Chào mừng bạn quay lại Scentify.'}</p>
        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          <label className="block text-sm font-medium">Email
            <input type="email" autoComplete="email" required value={email}
              onChange={(e) => setEmail(e.target.value)} placeholder="email@example.com"
              className="mt-2 w-full rounded-xl border border-[#dbd0c2] bg-[#fffdfa] px-4 py-3 outline-none focus:border-[#997850]" />
          </label>
          <label className="block text-sm font-medium">Mật khẩu
            <input type="password" autoComplete="current-password" required value={password}
              onChange={(e) => setPassword(e.target.value)} placeholder="Nhập mật khẩu"
              className="mt-2 w-full rounded-xl border border-[#dbd0c2] bg-[#fffdfa] px-4 py-3 outline-none focus:border-[#997850]" />
          </label>
          {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <button disabled={busy || authLoading} type="submit"
            className="w-full rounded-full bg-[#1b1816] py-3.5 font-medium text-white transition hover:bg-[#413429] disabled:opacity-60">
            {busy ? 'Đang đăng nhập...' : 'Đăng nhập'}
          </button>
        </form>
        <p className="mt-7 text-center text-sm text-[#786b60]">
          Chưa có tài khoản? <Link to="/register" state={fromCheckout ? { from: '/checkout' } : undefined} onClick={() => { if (fromCheckout) rememberCheckoutIntent(); else clearCheckoutIntent(); }} className="font-semibold text-[#6e4b25] underline">Đăng ký ngay</Link>
        </p>
      </div>
    </main>
  );
}
