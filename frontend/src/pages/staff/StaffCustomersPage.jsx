import { useEffect, useState } from 'react';
import { getStaffCustomers } from '../../services/staffService';

const button = 'rounded-xl border border-[#d8cbbd] bg-white px-4 py-2 text-sm disabled:opacity-40';
export default function StaffCustomersPage() {
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError(''); setData(null);
    getStaffCustomers({ q, page: String(page) }, controller.signal)
      .then(result => { if (!controller.signal.aborted) setData(result); })
      .catch(err => { if (!controller.signal.aborted) setError(err.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [q, page, reload]);
  return <main className="space-y-6 text-[#211b17]">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#9d794a]">SCENTIFY / STAFF CONSOLE</p><h1 className="mt-2 font-serif text-4xl">Thông tin khách hàng</h1><p className="mt-2 text-sm text-[#827467]">Tra cứu tài khoản khách hàng phục vụ bán hàng. Không chỉnh sửa, khóa hoặc phân quyền.</p></div><button className={button} disabled={loading} onClick={() => setReload(x => x + 1)}>↻ Làm mới</button></div>
    <form className="flex flex-wrap items-end gap-3 rounded-2xl border border-[#e7dccc] bg-white p-5" onSubmit={e => { e.preventDefault(); setPage(1); setQ(search.trim()); }}><label className="min-w-[200px] flex-1 text-sm">Tên, email hoặc số điện thoại<input className="mt-2 w-full rounded-xl border border-[#d8cbbd] px-4 py-3" value={search} maxLength={80} onChange={e => setSearch(e.target.value)} /></label><button className="rounded-xl bg-[#211b17] px-6 py-3 font-semibold text-white">Tìm kiếm</button></form>
    {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-800">{error}</p>}
    {loading && <p role="status">Đang tải khách hàng...</p>}
    {!loading && data && <><p className="text-sm text-[#827467]">Tìm thấy {data.pagination.total} tài khoản khách hàng</p><div className="overflow-x-auto rounded-2xl border border-[#e7dccc] bg-white"><table className="w-full min-w-[650px] text-left text-sm"><thead className="bg-[#f5f0e9] text-xs uppercase text-[#8a7a6a]"><tr>{['Tên khách hàng','Email','Điện thoại','Trạng thái','Ngày đăng ký'].map(t => <th className="p-4" key={t}>{t}</th>)}</tr></thead><tbody className="divide-y divide-[#eee7df]">{data.customers.map(c => <tr key={c.id}><td className="p-4 font-semibold">{c.name || '—'}</td><td className="p-4 break-all">{c.email || '—'}</td><td className="p-4">{c.phone || '—'}</td><td className="p-4"><span className={`rounded-full px-3 py-1 text-xs ${c.status === 'active' ? 'bg-emerald-50 text-emerald-700' : c.status === 'blocked' ? 'bg-red-50 text-red-700' : 'bg-stone-100'}`}>{c.status === 'active' ? 'Hoạt động' : c.status === 'blocked' ? 'Đã khóa' : '—'}</span></td><td className="p-4">{c.createdAt ? new Date(c.createdAt).toLocaleDateString('vi-VN') : '—'}</td></tr>)}</tbody></table>{!data.customers.length && <p className="p-6 text-center text-[#827467]">Không tìm thấy tài khoản phù hợp.</p>}</div><div className="flex items-center justify-between gap-3"><span className="text-sm">Trang {page} / {data.pagination.pages}</span><div className="flex gap-2"><button className={button} disabled={page <= 1} onClick={() => setPage(p => p - 1)}>Trang trước</button><button className={button} disabled={page >= data.pagination.pages} onClick={() => setPage(p => p + 1)}>Trang sau</button></div></div></>}
    <p className="text-xs text-[#827467]">Chỉ sử dụng thông tin khách hàng cho nghiệp vụ cửa hàng. Khách vãng lai được xem trong chi tiết đơn hàng.</p>
  </main>;
}
