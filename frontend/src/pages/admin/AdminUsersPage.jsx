import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import {
  listAdminUsers,
  getAdminUser,
  updateAdminUserRole,
  updateAdminUserStatus,
} from '../../services/adminUserService';

const roleLabels = { customer: 'Khách hàng', staff: 'Nhân viên', admin: 'Quản trị viên' };
const statusLabels = { active: 'Hoạt động', blocked: 'Đã khóa' };
const inputStyle = 'w-full rounded-xl border border-[#d9cbb9] bg-white px-4 py-3 text-sm text-[#231e19] outline-none focus:border-[#a6875e]';

function getId(user) {
  return String(user?.id ?? user?._id ?? '');
}

function errorMessage(error) {
  const status = error?.response?.status;
  if (status === 401) return 'Phiên đăng nhập đã hết hạn. Hãy đăng nhập lại.';
  if (status === 403) return 'Chỉ tài khoản Admin mới được quản lý người dùng.';
  return error?.response?.data?.message || 'Không tải được dữ liệu. Hãy kiểm tra Backend và CORS.';
}

function dateLabel(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : date.toLocaleDateString('vi-VN');
}

export default function AdminUsersPage({ view = 'customer' }) {
  const role = view === 'staff' ? 'staff' : 'customer';
  const isStaff = role === 'staff';
  const { user: signedInUser } = useAuth();

  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0, limit: 10 });
  const [page, setPage] = useState(1);
  const [searchDraft, setSearchDraft] = useState('');
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState('');
  const [reload, setReload] = useState(0);
  const [detail, setDetail] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    listAdminUsers({ page, role, q, status, limit: 10 })
      .then((result) => {
        if (!active) return;
        setUsers(Array.isArray(result.users) ? result.users : []);
        setPagination(result.pagination || { page, totalPages: 1, total: 0, limit: 10 });
      })
      .catch((err) => {
        if (active) {
          setUsers([]);
          setError(errorMessage(err));
        }
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [page, role, q, status, reload]);

  function refresh() {
    setReload((value) => value + 1);
  }

  function submitSearch(event) {
    event.preventDefault();
    setPage(1);
    setQ(searchDraft.trim());
  }

  async function showDetail(target) {
    const id = getId(target);
    if (!id) return;
    setError('');
    setLoadingDetail(true);
    setDetail(null);
    try {
      const full = await getAdminUser(id);
      setDetail(full);
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setLoadingDetail(false);
    }
  }

  async function changeRole(target) {
    const id = getId(target);
    const to = isStaff ? 'customer' : 'staff';
    if (!id || id === getId(signedInUser) || target.role === 'admin') return;
    const text = isStaff
      ? `Chuyển ${target.name} từ Nhân viên về Khách hàng? Nhân viên sẽ mất quyền xử lý đơn hàng.`
      : `Cấp quyền Nhân viên cho ${target.name}? Tài khoản sẽ có quyền xử lý đơn hàng.`;
    if (!window.confirm(text)) return;
    setBusyId(id); setError(''); setNotice('');
    try {
      await updateAdminUserRole(id, to);
      setNotice(`Đã cập nhật vai trò của ${target.name}.`);
      setDetail(null);
      refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId('');
    }
  }

  async function toggleStatus(target) {
    const id = getId(target);
    const to = target.status === 'blocked' ? 'active' : 'blocked';
    if (!id || id === getId(signedInUser) || target.role === 'admin') return;
    if (!window.confirm(`${to === 'blocked' ? 'KHÓA' : 'MỞ KHÓA'} tài khoản ${target.name} (${target.email})?`)) return;
    setBusyId(id); setError(''); setNotice('');
    try {
      await updateAdminUserStatus(id, to);
      setNotice(`Đã ${to === 'blocked' ? 'khóa' : 'mở khóa'} tài khoản ${target.name}.`);
      setDetail(null);
      refresh();
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setBusyId('');
    }
  }

  const totalPages = Math.max(1, Number(pagination.totalPages) || 1);
  const currentPage = Math.max(1, Number(pagination.page) || page);

  return (
    <main className="space-y-6 text-[#211b17]">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#9a774c]">Scentify · Quản trị tài khoản</p>
          <h1 className="mt-2 font-serif text-4xl">{isStaff ? 'Quản lý nhân viên' : 'Quản lý khách hàng'}</h1>
          <p className="mt-2 text-sm text-[#807164]">Danh sách lấy từ MongoDB Atlas · Chỉ Admin được thay đổi quyền và trạng thái.</p>
        </div>
        <button type="button" disabled={loading || Boolean(busyId)} onClick={refresh}
          className="rounded-full border border-[#d9c7b3] bg-white px-5 py-2.5 text-sm hover:bg-[#f3ebe2] disabled:opacity-50">↻ Làm mới</button>
      </div>

      <section className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-[#e8ddcf] bg-white p-6 shadow-sm">
          <p className="text-sm text-[#8a7868]">{isStaff ? 'Tổng tài khoản nhân viên' : 'Tổng tài khoản khách hàng'} {status ? '(đang lọc trạng thái)' : ''}</p>
          <p className="mt-2 font-serif text-4xl">{pagination.total ?? 0}</p>
        </div>
        <div className="rounded-2xl border border-[#e8ddcf] bg-white p-6 shadow-sm">
          <p className="text-sm text-[#8a7868]">Số tài khoản trên trang này</p>
          <p className="mt-2 font-serif text-4xl">{users.length}</p>
        </div>
      </section>

      <section className="rounded-2xl border border-[#e8ddcf] bg-white p-5 shadow-sm">
        <form onSubmit={submitSearch} className="grid items-end gap-3 md:grid-cols-[1fr_210px_auto]">
          <label className="block text-sm font-medium text-[#76675b]">
            Tìm theo tên hoặc email
            <input value={searchDraft} onChange={(e) => setSearchDraft(e.target.value)} maxLength={80}
              placeholder="Nhập tên, email..." className={`mt-2 ${inputStyle}`} />
          </label>
          <label className="block text-sm font-medium text-[#76675b]">
            Trạng thái
            <select className={`mt-2 ${inputStyle}`} value={status}
              onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
              <option value="">Tất cả</option>
              <option value="active">Hoạt động</option>
              <option value="blocked">Đã khóa</option>
            </select>
          </label>
          <button type="submit" className="rounded-xl bg-[#211b17] px-6 py-3 text-sm font-semibold text-white hover:bg-[#43372f]">Tìm kiếm</button>
        </form>
        <p className="mt-4 text-sm text-[#827366]">Tìm thấy <strong>{pagination.total || 0}</strong> tài khoản phù hợp.</p>
      </section>

      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">{notice}</p>}

      <section className="overflow-hidden rounded-2xl border border-[#e8ddcf] bg-white shadow-sm">
        {loading ? (
          <p role="status" className="px-6 py-12 text-center text-[#827366]">Đang tải tài khoản...</p>
        ) : users.length === 0 ? (
          <p className="px-6 py-12 text-center text-[#827366]">Chưa có {isStaff ? 'nhân viên' : 'khách hàng'} phù hợp với bộ lọc.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-left text-sm">
              <thead className="bg-[#f5f0e9] text-xs uppercase tracking-wider text-[#8c7966]">
                <tr>
                  <th className="px-5 py-4">Tài khoản</th>
                  <th className="px-4 py-4">Điện thoại</th>
                  <th className="px-4 py-4">Vai trò</th>
                  <th className="px-4 py-4">Trạng thái</th>
                  <th className="px-4 py-4">Ngày tạo</th>
                  <th className="px-4 py-4">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#eee6db]">
                {users.map((account) => {
                  const id = getId(account);
                  const protectedAccount = !id || id === getId(signedInUser) || account.role === 'admin';
                  return (
                    <tr key={id || account.email} className="align-top hover:bg-[#fffdfa]">
                      <td className="px-5 py-4">
                        <p className="font-semibold">{account.name || '—'}</p>
                        <p className="mt-1 max-w-[280px] break-all text-xs text-[#857465]">{account.email || '—'}</p>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4">{account.phone || 'Chưa cập nhật'}</td>
                      <td className="px-4 py-4">{roleLabels[account.role] || account.role || '—'}</td>
                      <td className="px-4 py-4">
                        <span className={`inline-block whitespace-nowrap rounded-full px-3 py-1 text-xs font-semibold ${account.status === 'blocked' ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}>
                          {statusLabels[account.status] || account.status || '—'}
                        </span>
                      </td>
                      <td className="whitespace-nowrap px-4 py-4 text-[#807164]">{dateLabel(account.createdAt)}</td>
                      <td className="px-4 py-4">
                        <div className="flex flex-wrap gap-2">
                          <button type="button" onClick={() => showDetail(account)} disabled={loadingDetail}
                            className="rounded-lg border border-[#dfd0bd] px-3 py-2 text-xs hover:bg-[#f6eee5] disabled:opacity-50">Chi tiết</button>
                          <button type="button" onClick={() => changeRole(account)} disabled={protectedAccount || Boolean(busyId)}
                            className="rounded-lg border border-[#dfd0bd] px-3 py-2 text-xs hover:bg-[#f6eee5] disabled:opacity-50">
                            {isStaff ? 'Bỏ quyền Staff' : 'Cấp quyền Staff'}
                          </button>
                          <button type="button" onClick={() => toggleStatus(account)} disabled={protectedAccount || Boolean(busyId)}
                            className={`rounded-lg border px-3 py-2 text-xs disabled:opacity-50 ${account.status === 'blocked' ? 'border-green-200 text-green-700 hover:bg-green-50' : 'border-red-200 text-red-700 hover:bg-red-50'}`}>
                            {busyId === id ? 'Đang lưu...' : account.status === 'blocked' ? 'Mở khóa' : 'Khóa'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <span className="text-[#837364]">Trang {currentPage} / {totalPages}</span>
        <div className="flex gap-2">
          <button type="button" disabled={loading || page <= 1} onClick={() => setPage((n) => Math.max(1, n - 1))}
            className="rounded-lg border border-[#d8c9b9] bg-white px-4 py-2 disabled:opacity-40">Trang trước</button>
          <button type="button" disabled={loading || page >= totalPages} onClick={() => setPage((n) => n + 1)}
            className="rounded-lg border border-[#d8c9b9] bg-white px-4 py-2 disabled:opacity-40">Trang sau</button>
        </div>
      </div>

      {loadingDetail && <p role="status" className="text-sm text-[#807164]">Đang tải chi tiết người dùng...</p>}
      {detail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) setDetail(null); }}>
          <div role="dialog" aria-modal="true" aria-label="Chi tiết tài khoản" className="w-full max-w-xl rounded-2xl bg-[#fffdfa] p-7 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-widest text-[#9a774c]">Thông tin tài khoản</p>
                <h2 className="mt-2 font-serif text-3xl">{detail.name || '—'}</h2>
              </div>
              <button type="button" onClick={() => setDetail(null)} className="rounded-lg px-3 py-1 text-2xl" aria-label="Đóng">×</button>
            </div>
            <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
              <div><dt className="text-[#827366]">Email</dt><dd className="mt-1 break-all font-semibold">{detail.email || '—'}</dd></div>
              <div><dt className="text-[#827366]">Điện thoại</dt><dd className="mt-1 font-semibold">{detail.phone || 'Chưa cập nhật'}</dd></div>
              <div><dt className="text-[#827366]">Vai trò</dt><dd className="mt-1 font-semibold">{roleLabels[detail.role] || detail.role || '—'}</dd></div>
              <div><dt className="text-[#827366]">Trạng thái</dt><dd className="mt-1 font-semibold">{statusLabels[detail.status] || detail.status || '—'}</dd></div>
              <div className="sm:col-span-2"><dt className="text-[#827366]">Địa chỉ</dt><dd className="mt-1 font-semibold">{detail.address || 'Chưa cập nhật'}</dd></div>
              <div><dt className="text-[#827366]">Ngày tạo</dt><dd className="mt-1 font-semibold">{dateLabel(detail.createdAt)}</dd></div>
              <div><dt className="text-[#827366]">Cập nhật</dt><dd className="mt-1 font-semibold">{dateLabel(detail.updatedAt)}</dd></div>
            </dl>
            <button type="button" onClick={() => setDetail(null)} className="mt-7 w-full rounded-full bg-[#211b17] px-5 py-3 text-sm font-semibold text-white">Đóng</button>
          </div>
        </div>
      )}

      <p className="text-xs text-[#988777]">Chỉ Admin mới thao tác được. Hệ thống không cho tự đổi quyền hoặc tự khóa tài khoản của chính mình; không xóa tài khoản để giữ dữ liệu đơn hàng.</p>
    </main>
  );
}
