import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  listAdminProducts, createAdminProduct, updateAdminProduct,
} from '../../services/adminProductService';

const money = (v) => new Intl.NumberFormat('vi-VN', {
  style: 'currency', currency: 'VND', maximumFractionDigits: 0,
}).format(Number(v) || 0);

const EMPTY = {
  sku: '', name: '', brand: '', gender: 'Unisex', scent: '', size: '50ml',
  price: '', stock: '', notes: '', description: '', image: '', isActive: true,
};

function getError(error) {
  if (error?.response?.status === 401) return 'Phiên đăng nhập hết hạn. Hãy đăng nhập lại.';
  if (error?.response?.status === 403) return 'Bạn không có quyền Admin.';
  return error?.response?.data?.message || 'Không kết nối được Backend. Kiểm tra API, MongoDB và CORS.';
}

const inputStyle = 'mt-1.5 w-full rounded-xl border border-[#dfd4c5] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#9a7444]';

function Field({ title, children }) {
  return <label className="block text-sm font-medium text-[#594b40]">{title}{children}</label>;
}

export default function AdminProductsPage() {
  const [catalog, setCatalog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setCatalog(await listAdminProducts());
    } catch (e) {
      setError(getError(e));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { reload(); }, [reload]);

  const visible = useMemo(() => catalog.filter((p) => {
    const text = `${p.name} ${p.sku} ${p.brand} ${p.scent}`.toLocaleLowerCase('vi');
    const matchesText = text.includes(query.trim().toLocaleLowerCase('vi'));
    return matchesText && (status === 'all' || (status === 'active' ? p.isActive : !p.isActive));
  }), [catalog, query, status]);

  function openCreate() {
    setEditingId(null);
    setForm({ ...EMPTY });
    setError('');
    setFormOpen(true);
  }

  function openEdit(product) {
    setEditingId(product.id);
    setForm({
      sku: product.sku, name: product.name, brand: product.brand,
      gender: product.gender, scent: product.scent, size: product.size,
      price: String(product.price), stock: String(product.stock),
      notes: product.notes || '', description: product.description || '',
      image: product.image || '', isActive: Boolean(product.isActive),
    });
    setError('');
    setFormOpen(true);
  }

  const change = (key, value) => setForm((old) => ({ ...old, [key]: value }));

  async function onSave(event) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const payload = {
        ...form, sku: form.sku.trim(), name: form.name.trim(),
        brand: form.brand.trim(), scent: form.scent.trim(), size: form.size.trim(),
        notes: form.notes.trim(), description: form.description.trim(),
        image: form.image.trim(), price: Number(form.price), stock: Number(form.stock),
      };
      if (form.price === '' || form.stock === '' || !Number.isSafeInteger(payload.price)
          || payload.price < 0 || !Number.isSafeInteger(payload.stock) || payload.stock < 0) {
        throw new Error('Giá bán và tồn kho phải là số nguyên không âm.');
      }
      if (editingId) {
        await updateAdminProduct(editingId, payload);
        setNotice('Đã cập nhật sản phẩm thành công.');
      } else {
        await createAdminProduct(payload);
        setNotice('Đã thêm sản phẩm thành công.');
      }
      setFormOpen(false);
      await reload();
    } catch (e) {
      setError(e?.response ? getError(e) : (e?.message || 'Không thể lưu sản phẩm.'));
    } finally {
      setBusy(false);
    }
  }

  async function toggleVisibility(p) {
    if (togglingId) return;
    const verb = p.isActive ? 'ẩn' : 'hiển thị lại';
    if (!window.confirm(`Bạn muốn ${verb} sản phẩm "${p.name}"?`)) return;
    setTogglingId(p.id);
    setError('');
    setNotice('');
    try {
      await updateAdminProduct(p.id, { isActive: !p.isActive });
      setNotice(`Đã ${verb} sản phẩm.`);
      await reload();
    } catch (e) { setError(getError(e)); }
    finally { setTogglingId(null); }
  }

  const activeCount = catalog.filter((p) => p.isActive).length;
  const lowCount = catalog.filter((p) => p.isActive && p.stock <= 5).length;

  return (
    <main className="space-y-7">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#9b784a]">Scentify · Quản trị sản phẩm</p>
          <h1 className="mt-2 font-serif text-3xl sm:text-4xl">Quản lý nước hoa</h1>
          <p className="mt-2 text-sm text-[#807063]">Dữ liệu MongoDB · Sản phẩm đã ẩn không hiển thị ở cửa hàng.</p>
        </div>
        <button onClick={openCreate} className="rounded-full bg-[#201b18] px-5 py-3 text-sm font-semibold text-white hover:bg-[#42352c]">+ Thêm sản phẩm</button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          ['Tổng sản phẩm', catalog.length],
          ['Đang kinh doanh', activeCount],
          ['Tồn kho ≤ 5', lowCount],
        ].map(([label, value]) => (
          <div key={label} className="rounded-2xl border border-[#e9dfd3] bg-white p-5 shadow-sm">
            <p className="text-sm text-[#806f60]">{label}</p>
            <p className="mt-3 font-serif text-3xl">{value}</p>
          </div>
        ))}
      </div>

      {notice && <p role="status" className="rounded-xl bg-green-50 p-4 text-sm text-green-800">{notice}</p>}
      {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{error}</p>}

      <section className="overflow-hidden rounded-2xl border border-[#e9dfd3] bg-white shadow-sm">
        <div className="flex flex-wrap items-end gap-3 border-b border-[#e9dfd3] p-5">
          <label className="min-w-[220px] flex-1 text-sm text-[#6d5b50]">Tìm theo tên, SKU, thương hiệu
            <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} className={inputStyle} placeholder="Ví dụ: Aurora..." />
          </label>
          <label className="text-sm text-[#6d5b50]">Trạng thái
            <select value={status} onChange={(e) => setStatus(e.target.value)} className={inputStyle}>
              <option value="all">Tất cả</option>
              <option value="active">Đang bán</option>
              <option value="hidden">Đã ẩn</option>
            </select>
          </label>
          <button onClick={reload} disabled={loading} className="rounded-xl border border-[#dfd4c5] px-4 py-2.5 text-sm hover:bg-[#f8f3ec] disabled:opacity-50">{loading ? 'Đang tải...' : '↻ Làm mới'}</button>
        </div>

        {loading ? <p className="p-8 text-sm text-[#76675a]">Đang tải sản phẩm từ MongoDB...</p> : visible.length === 0 ? (
          <p className="p-8 text-sm text-[#76675a]">Chưa có sản phẩm phù hợp bộ lọc.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-left text-sm">
              <thead className="bg-[#f8f5f1] text-xs uppercase tracking-wide text-[#8c7d6f]">
                <tr><th className="px-5 py-4">Sản phẩm</th><th className="px-4 py-4">SKU</th><th className="px-4 py-4">Giá bán</th><th className="px-4 py-4">Tồn kho</th><th className="px-4 py-4">Trạng thái</th><th className="px-4 py-4">Thao tác</th></tr>
              </thead>
              <tbody className="divide-y divide-[#eee7df]">
                {visible.map((p) => (
                  <tr key={p.id} className="hover:bg-[#fdfaf7]">
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-16 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#eee4d8]">
                          {p.image ? <img src={p.image} alt="" loading="lazy" className="h-full w-full object-contain" /> : <span className="text-[#967f65]">◇</span>}
                        </div>
                        <div><p className="font-semibold">{p.name}</p><p className="mt-1 text-xs text-[#806f60]">{p.brand} · {p.size} · {p.gender}</p></div>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-xs">{p.sku}</td>
                    <td className="px-4 py-4 whitespace-nowrap font-semibold">{money(p.price)}</td>
                    <td className="px-4 py-4">{p.stock}</td>
                    <td className="px-4 py-4"><span className={`rounded-full px-3 py-1 text-xs font-medium ${p.isActive ? 'bg-green-50 text-green-700' : 'bg-stone-100 text-stone-600'}`}>{p.isActive ? 'Đang bán' : 'Đã ẩn'}</span></td>
                    <td className="px-4 py-4">
                      <div className="flex gap-2">
                        <button onClick={() => openEdit(p)} className="rounded-lg border border-[#dfd4c5] px-3 py-2 hover:bg-[#f7f0e8]">Sửa</button>
                        <button disabled={Boolean(togglingId)} onClick={() => toggleVisibility(p)} className="rounded-lg border border-[#dfd4c5] px-3 py-2 hover:bg-[#f7f0e8] disabled:opacity-50">{p.isActive ? 'Ẩn' : 'Hiện'}</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {formOpen && (
        <div role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget && !busy) setFormOpen(false); }} className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-3 sm:p-5">
          <section role="dialog" aria-modal="true" aria-labelledby="product-form-title" className="max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-[#fffdfa] p-5 shadow-2xl sm:p-8">
            <div className="flex items-center justify-between gap-4">
              <h2 id="product-form-title" className="font-serif text-3xl">{editingId ? 'Chỉnh sửa nước hoa' : 'Thêm nước hoa mới'}</h2>
              <button type="button" disabled={busy} onClick={() => setFormOpen(false)} aria-label="Đóng biểu mẫu" className="rounded-lg px-3 py-2 hover:bg-[#f4eee6]">✕</button>
            </div>
            <form onSubmit={onSave} className="mt-6 grid gap-4 sm:grid-cols-2">
              <Field title="Mã SKU *"><input required maxLength={50} value={form.sku} onChange={(e) => change('sku', e.target.value)} placeholder="SC-NEW-50" className={inputStyle} /></Field>
              <Field title="Tên sản phẩm *"><input required maxLength={160} value={form.name} onChange={(e) => change('name', e.target.value)} placeholder="Scentify New" className={inputStyle} /></Field>
              <Field title="Thương hiệu *"><input required maxLength={100} value={form.brand} onChange={(e) => change('brand', e.target.value)} placeholder="Scentify" className={inputStyle} /></Field>
              <Field title="Giới tính *"><select value={form.gender} onChange={(e) => change('gender', e.target.value)} className={inputStyle}><option>Nam</option><option>Nữ</option><option>Unisex</option></select></Field>
              <Field title="Nhóm hương *"><input required maxLength={100} value={form.scent} onChange={(e) => change('scent', e.target.value)} placeholder="Tươi mát" className={inputStyle} /></Field>
              <Field title="Dung tích *"><input required maxLength={30} value={form.size} onChange={(e) => change('size', e.target.value)} placeholder="50ml" className={inputStyle} /></Field>
              <Field title="Giá bán (VND) *"><input required type="number" min="0" step="1" value={form.price} onChange={(e) => change('price', e.target.value)} className={inputStyle} /></Field>
              <Field title="Tồn kho *"><input required type="number" min="0" step="1" value={form.stock} onChange={(e) => change('stock', e.target.value)} className={inputStyle} /></Field>
              <div className="sm:col-span-2"><Field title="Đường dẫn ảnh (trong public/products)"><input maxLength={400} value={form.image} onChange={(e) => change('image', e.target.value)} placeholder="/products/aurora.jpg" className={inputStyle} /></Field></div>
              <div className="sm:col-span-2"><Field title="Hương chủ đạo"><textarea maxLength={1000} rows={2} value={form.notes} onChange={(e) => change('notes', e.target.value)} className={inputStyle} /></Field></div>
              <div className="sm:col-span-2"><Field title="Mô tả"><textarea maxLength={3000} rows={3} value={form.description} onChange={(e) => change('description', e.target.value)} className={inputStyle} /></Field></div>
              <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={form.isActive} onChange={(e) => change('isActive', e.target.checked)} /> Cho phép hiển thị ở cửa hàng</label>
              {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700 sm:col-span-2">{error}</p>}
              <div className="flex flex-wrap justify-end gap-3 border-t border-[#ece1d4] pt-5 sm:col-span-2">
                <button type="button" onClick={() => setFormOpen(false)} disabled={busy} className="rounded-full border border-[#d5c7b6] px-6 py-2.5 text-sm">Hủy</button>
                <button disabled={busy} type="submit" className="rounded-full bg-[#201b18] px-6 py-2.5 text-sm font-semibold text-white disabled:opacity-60">{busy ? 'Đang lưu...' : editingId ? 'Lưu thay đổi' : 'Thêm sản phẩm'}</button>
              </div>
            </form>
          </section>
        </div>
      )}
    </main>
  );
}
