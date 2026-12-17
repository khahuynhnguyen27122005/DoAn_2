import { useEffect, useState } from 'react';
import { getStaffProducts, updateStaffProduct, updateStaffStock } from '../../services/staffService';

const input = 'w-full rounded-xl border border-[#d8cbbd] bg-white px-4 py-3 outline-none focus:border-[#96754d]';
const btn = 'rounded-xl bg-[#211b17] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50';
const secondary = 'rounded-xl border border-[#d8cbbd] bg-white px-4 py-2 text-sm disabled:opacity-40';
const money = v => v == null ? '—' : Number(v).toLocaleString('vi-VN') + ' ₫';
export default function StaffProductsPage({ inventory = false }) {
  const [data, setData] = useState(null);
  const [query, setQuery] = useState('');
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('');
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [edit, setEdit] = useState(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError(''); setData(null);
    getStaffProducts({ q, stock: filter, page: String(page) }, controller.signal)
      .then(result => { if (!controller.signal.aborted) setData(result); })
      .catch(err => { if (!controller.signal.aborted) setError(err.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [q, filter, page, reload]);
  const refresh = () => setReload(x => x + 1);
  function open(p, kind) {
    setNotice(''); setError('');
    setEdit({ kind, id: p.id, name: p.name || '', description: p.description || '', expectedStock: p.stock, stock: p.stock == null ? '' : String(p.stock) });
  }
  async function save(e) {
    e.preventDefault();
    if (saving || !edit) return;
    if (edit.kind === 'stock' && (!/^\d+$/.test(edit.stock) || !Number.isSafeInteger(edit.expectedStock) || Number(edit.stock) > 1000000)) { setError('Nhập số nguyên tồn kho hợp lệ.'); return; }
    if (edit.kind === 'stock' && !window.confirm(`Cập nhật tồn kho từ ${edit.expectedStock} thành ${edit.stock} chai?`)) return;
    setSaving(true); setError(''); setNotice('');
    try {
      const result = edit.kind === 'stock' ? await updateStaffStock(edit.id, { expectedStock: edit.expectedStock, stock: Number(edit.stock) }) : await updateStaffProduct(edit.id, { name: edit.name.trim(), description: edit.description.trim() });
      setEdit(null); setNotice(result.message); refresh();
    } catch (err) { if (err.status === 409) { setEdit(null); refresh(); setNotice('Tồn kho vừa thay đổi. Vui lòng mở lại sản phẩm để chỉnh sửa.'); } else setError(err.message); }
    finally { setSaving(false); }
  }
  return <main className="space-y-6 text-[#211b17]">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#9d794a]">SCENTIFY / STAFF CONSOLE</p><h1 className="mt-2 font-serif text-4xl">{inventory ? 'Quản lý tồn kho' : 'Quản lý sản phẩm'}</h1><p className="mt-2 text-sm text-[#827467]">{inventory ? 'Kiểm tra số lượng và cập nhật tồn kho thực tế.' : 'Tra cứu và chỉnh sửa tên, mô tả. Giá bán và trạng thái do Admin quản lý.'}</p></div><button className={secondary} disabled={loading || saving} onClick={refresh}>↻ Làm mới</button></div>
    <form className="grid items-end gap-3 rounded-2xl border border-[#e7dccc] bg-white p-5 sm:grid-cols-[1fr_180px_auto]" onSubmit={e => { e.preventDefault(); setPage(1); setQ(query.trim()); }}><label className="text-sm">Tên, SKU hoặc thương hiệu<input className={`${input} mt-2`} maxLength={80} value={query} onChange={e => setQuery(e.target.value)} /></label><label className="text-sm">Tồn kho<select className={`${input} mt-2`} value={filter} onChange={e => { setPage(1); setFilter(e.target.value); }}><option value="">Tất cả</option><option value="low">Sắp hết (1–5)</option><option value="out">Hết hàng</option><option value="available">Còn trên 5</option></select></label><button className={btn} disabled={saving}>Tìm kiếm</button></form>
    {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{error}</p>}{notice && <p role="status" className="rounded-xl bg-[#f2e8d9] p-4 text-sm">{notice}</p>}
    {edit && <form onSubmit={save} className="space-y-4 rounded-2xl border border-[#e7dccc] bg-white p-5"><h2 className="font-serif text-2xl">{edit.kind === 'stock' ? 'Cập nhật tồn kho' : 'Chỉnh sửa sản phẩm'}</h2>{edit.kind === 'stock' ? <><p>{edit.name} · Tồn hiện tại: {edit.expectedStock ?? '—'}</p><label className="block text-sm">Số lượng mới<input className={input} type="number" min="0" max="1000000" step="1" required value={edit.stock} disabled={saving} onChange={e => setEdit({ ...edit, stock: e.target.value })}/></label></> : <><label className="block text-sm">Tên sản phẩm<input className={input} required minLength={2} maxLength={150} disabled={saving} value={edit.name} onChange={e => setEdit({ ...edit, name: e.target.value })}/></label><label className="block text-sm">Mô tả<textarea className={input} rows={4} maxLength={2000} disabled={saving} value={edit.description} onChange={e => setEdit({ ...edit, description: e.target.value })}/></label></>}<div className="flex gap-2"><button className={btn} disabled={saving}>{saving ? 'Đang lưu...' : 'Lưu thay đổi'}</button><button type="button" className={secondary} disabled={saving} onClick={() => setEdit(null)}>Đóng</button></div></form>}
    {loading ? <p role="status">Đang tải sản phẩm...</p> : data && <><p className="text-sm text-[#827467]">Tìm thấy {data.pagination.total} sản phẩm</p><div className="overflow-x-auto rounded-2xl border border-[#e7dccc] bg-white"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-[#f5f0e9] text-xs uppercase text-[#8a7a6a]"><tr>{['Sản phẩm','SKU / Dung tích','Giá bán','Tồn kho','Trạng thái','Thao tác'].map(t => <th className="p-4" key={t}>{t}</th>)}</tr></thead><tbody className="divide-y divide-[#eee7df]">{data.products.map(p => <tr key={p.id}><td className="p-4"><div className="flex items-center gap-3">{p.image && <img src={p.image} alt="" loading="lazy" className="h-14 w-12 rounded object-contain"/>}<div><b>{p.name}</b><p className="text-xs text-[#827467]">{p.brand}</p></div></div></td><td className="p-4">{p.sku || '—'}<br/>{p.size || '—'}</td><td className="p-4 whitespace-nowrap">{money(p.price)}</td><td className="p-4"><span className={`rounded-full px-3 py-1 text-xs ${p.stock === 0 ? 'bg-red-50 text-red-700' : p.stock != null && p.stock <= 5 ? 'bg-amber-50 text-amber-800' : 'bg-stone-100'}`}>{p.stock ?? '—'}</span></td><td className="p-4">{p.isActive === false ? 'Đang ẩn' : p.isActive === true ? 'Đang bán' : '—'}</td><td className="p-4"><div className="flex flex-wrap gap-2">{!inventory && <button className={secondary} disabled={saving} onClick={() => open(p, 'info')}>Chỉnh sửa</button>}<button className={secondary} disabled={saving || !Number.isSafeInteger(p.stock)} onClick={() => open(p, 'stock')}>Cập nhật kho</button></div></td></tr>)}</tbody></table>{!data.products.length && <p className="p-6 text-center text-[#827467]">Không có sản phẩm phù hợp.</p>}</div><div className="flex items-center justify-between"><span className="text-sm">Trang {page} / {data.pagination.pages}</span><div className="flex gap-2"><button className={secondary} disabled={page <= 1 || saving} onClick={() => setPage(p => p - 1)}>Trang trước</button><button className={secondary} disabled={page >= data.pagination.pages || saving} onClick={() => setPage(p => p + 1)}>Trang sau</button></div></div></>}
  </main>;
}
