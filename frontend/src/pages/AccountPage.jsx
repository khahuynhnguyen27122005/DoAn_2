import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import SwitchAccountButton from '../components/auth/SwitchAccountButton';

const roleLabel = {
  customer: 'Khách hàng',
  staff: 'Nhân viên',
  admin: 'Quản trị viên',
};

const inputClass =
  'mt-2 w-full rounded-xl border border-[#dbd0c2] bg-[#fffdfa] px-4 py-3 outline-none focus:border-[#997850]';

export default function AccountPage() {
  const { user, refreshUser, logout } = useAuth();
  const navigate = useNavigate();

  const [editing, setEditing] = useState(false);
  const [profile, setProfile] = useState({ name: '', phone: '', address: '' });
  const [saving, setSaving] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileSuccess, setProfileSuccess] = useState('');

  const [changingPassword, setChangingPassword] = useState(false);
  const [passwords, setPasswords] = useState({
    currentPassword: '', newPassword: '', confirmPassword: '',
  });
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [logoutBusy, setLogoutBusy] = useState(false);

  // Đồng bộ dữ liệu hồ sơ sau khi đăng nhập hoặc gọi refreshUser().
  useEffect(() => {
    if (user && !editing) {
      setProfile({
        name: user.name ?? '',
        phone: user.phone ?? '',
        address: user.address ?? '',
      });
    }
  }, [user, editing]);

  if (!user) return null; // ProtectedRoute bảo vệ trang này.

  function startEdit() {
    setProfile({
      name: user.name ?? '',
      phone: user.phone ?? '',
      address: user.address ?? '',
    });
    setProfileError('');
    setProfileSuccess('');
    setEditing(true);
  }

  function cancelEdit() {
    setProfileError('');
    setEditing(false);
  }

  async function saveProfile(event) {
    event.preventDefault();
    if (saving) return;

    const name = profile.name.trim();
    const phone = profile.phone.replace(/\s/g, '');
    const address = profile.address.trim();

    if (name.length < 2 || name.length > 100) {
      setProfileError('Họ tên cần từ 2 đến 100 ký tự.');
      return;
    }
    if (phone && !/^0\d{9}$/.test(phone)) {
      setProfileError('Số điện thoại phải gồm 10 chữ số và bắt đầu bằng 0.');
      return;
    }

    setSaving(true);
    setProfileError('');
    setProfileSuccess('');
    try {
      // Không gửi email, role hay status: Backend không cho sửa bằng API này.
      await api.patch('/users/me', { name, phone, address });
      await refreshUser();
      setEditing(false);
      setProfileSuccess('Đã cập nhật thông tin cá nhân thành công.');
    } catch (err) {
      setProfileError(
        err?.response?.data?.message ||
        'Không cập nhật được hồ sơ. Hãy kiểm tra kết nối và điều kiện dữ liệu.'
      );
    } finally {
      setSaving(false);
    }
  }

  async function submitPassword(event) {
    event.preventDefault();
    if (passwordBusy) return;
    setPasswordError('');
    setPasswordSuccess('');

    if (passwords.newPassword.length < 8) {
      setPasswordError('Mật khẩu mới cần có ít nhất 8 ký tự.');
      return;
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      setPasswordError('Nhập lại mật khẩu không khớp.');
      return;
    }

    setPasswordBusy(true);
    try {
      await api.patch('/users/me/password', {
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setChangingPassword(false);
      setPasswordSuccess('Đổi mật khẩu thành công.');
    } catch (err) {
      setPasswordError(
        err?.response?.data?.message ||
        'Không đổi được mật khẩu. Vui lòng kiểm tra lại.'
      );
    } finally {
      setPasswordBusy(false);
    }
  }

  async function handleLogout() {
    if (logoutBusy) return;
    setLogoutBusy(true);
    setProfileError('');
    try {
      await logout();
      navigate('/login', { replace: true });
    } catch (err) {
      setProfileError(err?.response?.data?.message || 'Không đăng xuất được. Hãy thử lại.');
    } finally {
      setLogoutBusy(false);
    }
  }

  return (
    <main className="min-h-[75vh] bg-[#fbf8f3] px-5 pb-24 pt-28 text-[#1b1816]">
      <div className="mx-auto max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#977445]">
          Scentify Boutique
        </p>
        <h1 className="mt-4 font-serif text-5xl">Tài khoản của tôi</h1>
        <p className="mt-3 text-[#786b60]">Xin chào, {user.name}.</p>

        <section className="mt-8 rounded-2xl border border-[#e7ddcf] bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-serif text-2xl">Thông tin cá nhân</h2>
            {!editing && (
              <button type="button" onClick={startEdit}
                className="rounded-full border border-[#1b1816] px-5 py-2.5 text-sm hover:bg-[#f5eee6]">
                Chỉnh sửa hồ sơ
              </button>
            )}
          </div>

          {profileSuccess && (
            <p role="status" className="mt-5 rounded-xl bg-green-50 p-3 text-sm text-green-800">
              {profileSuccess}
            </p>
          )}
          {profileError && (
            <p role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">
              {profileError}
            </p>
          )}

          {editing ? (
            <form onSubmit={saveProfile} className="mt-6 space-y-5">
              <label className="block text-sm font-medium">
                Họ tên *
                <input required maxLength={100} value={profile.name}
                  onChange={(e) => setProfile((p) => ({ ...p, name: e.target.value }))}
                  className={inputClass} autoComplete="name" />
              </label>
              <label className="block text-sm font-medium">
                Số điện thoại
                <input inputMode="tel" maxLength={15} value={profile.phone}
                  onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="09xxxxxxxx" className={inputClass} autoComplete="tel" />
              </label>
              <label className="block text-sm font-medium">
                Địa chỉ giao hàng
                <textarea rows={3} maxLength={300} value={profile.address}
                  onChange={(e) => setProfile((p) => ({ ...p, address: e.target.value }))}
                  className={inputClass} autoComplete="street-address"
                  placeholder="Số nhà, đường, phường/xã, tỉnh/thành phố" />
              </label>
              <p className="text-sm text-[#7b6d60]">
                Email và vai trò không thể tự thay đổi tại trang này.
              </p>
              <div className="flex flex-wrap gap-3">
                <button type="submit" disabled={saving}
                  className="rounded-full bg-[#1b1816] px-6 py-3 text-sm font-medium text-white disabled:opacity-60">
                  {saving ? 'Đang lưu...' : 'Lưu thay đổi'}
                </button>
                <button type="button" disabled={saving} onClick={cancelEdit}
                  className="rounded-full border border-[#1b1816] px-6 py-3 text-sm disabled:opacity-60">
                  Hủy
                </button>
              </div>
            </form>
          ) : (
            <dl className="mt-6 grid gap-5 sm:grid-cols-2">
              <div><dt className="text-sm text-[#8a7b6c]">Họ tên</dt><dd className="mt-1 font-medium">{user.name}</dd></div>
              <div><dt className="text-sm text-[#8a7b6c]">Email</dt><dd className="mt-1 break-all font-medium">{user.email}</dd></div>
              <div><dt className="text-sm text-[#8a7b6c]">Số điện thoại</dt><dd className="mt-1 font-medium">{user.phone || 'Chưa cập nhật'}</dd></div>
              <div><dt className="text-sm text-[#8a7b6c]">Vai trò</dt><dd className="mt-1 font-medium">{roleLabel[user.role] || user.role || 'Khách hàng'}</dd></div>
              <div className="sm:col-span-2"><dt className="text-sm text-[#8a7b6c]">Địa chỉ</dt><dd className="mt-1 whitespace-pre-wrap font-medium">{user.address || 'Chưa cập nhật'}</dd></div>
            </dl>
          )}

          <div className="mt-8 flex flex-wrap gap-3 border-t border-[#eee5d9] pt-6">
            <Link to="/products"
              className="rounded-full border border-[#1b1816] px-6 py-3 text-sm font-medium hover:bg-[#f1e9df]">
              Tiếp tục mua sắm
            </Link>
              <SwitchAccountButton />
            <button type="button" onClick={handleLogout} disabled={logoutBusy}
              className="rounded-full bg-[#1b1816] px-6 py-3 text-sm font-medium text-white disabled:opacity-60">
              {logoutBusy ? 'Đang đăng xuất...' : 'Đăng xuất'}
            </button>
          </div>
        </section>

        <section className="mt-6 rounded-2xl border border-[#e7ddcf] bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-serif text-2xl">Bảo mật tài khoản</h2>
            <button type="button" onClick={() => {
              setChangingPassword((v) => !v);
              setPasswordError('');
              setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
            }} className="rounded-full border border-[#1b1816] px-5 py-2.5 text-sm hover:bg-[#f5eee6]">
              {changingPassword ? 'Đóng' : 'Đổi mật khẩu'}
            </button>
          </div>
          {passwordSuccess && (
            <p role="status" className="mt-5 rounded-xl bg-green-50 p-3 text-sm text-green-800">{passwordSuccess}</p>
          )}
          {passwordError && (
            <p role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">{passwordError}</p>
          )}
          {changingPassword && (
            <form onSubmit={submitPassword} className="mt-6 space-y-4">
              <label className="block text-sm font-medium">Mật khẩu hiện tại
                <input required type="password" autoComplete="current-password"
                  value={passwords.currentPassword}
                  onChange={(e) => setPasswords((p) => ({ ...p, currentPassword: e.target.value }))}
                  className={inputClass} />
              </label>
              <label className="block text-sm font-medium">Mật khẩu mới
                <input required type="password" minLength={8} autoComplete="new-password"
                  value={passwords.newPassword}
                  onChange={(e) => setPasswords((p) => ({ ...p, newPassword: e.target.value }))}
                  className={inputClass} />
              </label>
              <label className="block text-sm font-medium">Nhập lại mật khẩu mới
                <input required type="password" autoComplete="new-password"
                  value={passwords.confirmPassword}
                  onChange={(e) => setPasswords((p) => ({ ...p, confirmPassword: e.target.value }))}
                  className={inputClass} />
              </label>
              <button type="submit" disabled={passwordBusy}
                className="rounded-full bg-[#1b1816] px-6 py-3 text-sm font-medium text-white disabled:opacity-60">
                {passwordBusy ? 'Đang đổi...' : 'Xác nhận đổi mật khẩu'}
              </button>
            </form>
          )}
        </section>

        <p className="mt-6 text-sm text-[#786b60]">
          <Link to="/orders" className="underline">Xem lịch sử đơn hàng</Link>
          {' '}– hiện vẫn là đơn khách vãng lai lưu mã tra cứu trên trình duyệt này.
          Liên kết đơn với tài khoản sẽ thực hiện ở bước tiếp theo.
        </p>
      </div>
    </main>
  );
}
