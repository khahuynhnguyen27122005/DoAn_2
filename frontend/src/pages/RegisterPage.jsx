import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function RegisterPage() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/account" replace />;

  function update(field, value) {
    setForm((old) => ({ ...old, [field]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    if (form.name.trim().length < 2) {
      setError('Họ tên cần ít nhất 2 ký tự.');
      return;
    }
    if (form.password.length < 8) {
      setError('Mật khẩu cần ít nhất 8 ký tự.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Mật khẩu nhập lại không khớp.');
      return;
    }
    setBusy(true);
    try {
      await register(form.name.trim(), form.email.trim().toLowerCase(), form.password);
      navigate('/account', { replace: true });
    } catch (err) {
      setError(err?.response?.data?.message || 'Không đăng ký được. Vui lòng kiểm tra dữ liệu và Backend.');
    } finally {
      setBusy(false);
    }
  }

  const inputClass = 'mt-2 w-full rounded-xl border border-[#dbd0c2] bg-[#fffdfa] px-4 py-3 outline-none focus:border-[#997850]';

  return (
    <main className="min-h-[75vh] bg-[#fbf8f3] px-5 pb-24 pt-32 text-[#1b1816]">
      <div className="mx-auto max-w-md rounded-2xl border border-[#e7ddcf] bg-white px-6 py-9 shadow-sm sm:px-10">
        <p className="text-center text-xs font-semibold uppercase tracking-[0.28em] text-[#977445]">Scentify Boutique</p>
        <h1 className="mt-4 text-center font-serif text-4xl">Tạo tài khoản</h1>
        <p className="mt-3 text-center text-sm text-[#7a6e62]">Đăng ký để khám phá thế giới mùi hương.</p>

        <form onSubmit={handleSubmit} className="mt-8 space-y-5">
          <label className="block text-sm font-medium">Họ và tên
            <input required minLength={2} maxLength={100} value={form.name}
              onChange={(e) => update('name', e.target.value)} autoComplete="name"
              className={inputClass} placeholder="Nguyễn Văn A" />
          </label>
          <label className="block text-sm font-medium">Email
            <input type="email" required value={form.email}
              onChange={(e) => update('email', e.target.value)} autoComplete="email"
              className={inputClass} placeholder="email@example.com" />
          </label>
          <label className="block text-sm font-medium">Mật khẩu
            <input type="password" required minLength={8} value={form.password}
              onChange={(e) => update('password', e.target.value)} autoComplete="new-password"
              className={inputClass} placeholder="Tối thiểu 8 ký tự" />
          </label>
          <label className="block text-sm font-medium">Nhập lại mật khẩu
            <input type="password" required minLength={8} value={form.confirmPassword}
              onChange={(e) => update('confirmPassword', e.target.value)} autoComplete="new-password"
              className={inputClass} placeholder="Nhập lại mật khẩu" />
          </label>
          {error && <p role="alert" className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</p>}
          <button type="submit" disabled={busy}
            className="w-full rounded-full bg-[#1b1816] py-3.5 font-medium text-white transition hover:bg-[#413429] disabled:opacity-60">
            {busy ? 'Đang tạo tài khoản...' : 'Đăng ký'}
          </button>
        </form>
        <p className="mt-7 text-center text-sm text-[#786b60]">
          Đã có tài khoản? <Link to="/login" className="font-semibold text-[#6e4b25] underline">Đăng nhập</Link>
        </p>
      </div>
    </main>
  );
}
