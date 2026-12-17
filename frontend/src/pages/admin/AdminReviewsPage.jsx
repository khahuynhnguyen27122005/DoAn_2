import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { getAdminReviews, saveAdminReply } from '../../services/reviewReplyService';
import ReviewReply from '../../components/reviews/ReviewReply';

const errorText = err => err?.response?.data?.message || 'Không kết nối được API phản hồi. Kiểm tra Backend và quyền Admin.';
export default function AdminReviewsPage() {
  const [rows, setRows] = useState([]);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [reload, setReload] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [editId, setEditId] = useState(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const saving = useRef(false);
  useEffect(() => {
    let active = true;
    setLoading(true); setError(''); setRows([]); setEditId(null);
    getAdminReviews(page).then(data => {
      if (!active) return;
      setRows(data.reviews || []); setPages(data.pagination?.pages || 1); setTotal(data.pagination?.total || 0);
    }).catch(err => { if (active) setError(errorText(err)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [page, reload]);
  async function submit(e, row) {
    e.preventDefault();
    if (saving.current || !text.trim() || text.trim().length > 1000) return;
    saving.current = true; setBusy(true); setError(''); setNotice('');
    try {
      const result = await saveAdminReply(row.id, text.trim());
      setRows(prev => prev.map(item => item.id === row.id ? { ...item, adminReply: result.adminReply } : item));
      setEditId(null); setNotice(result.message || 'Đã lưu phản hồi.');
    } catch (err) { setError(errorText(err)); }
    finally { saving.current = false; setBusy(false); }
  }
  return (
    <main className="space-y-6 text-[#201b18]">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#9d794a]">Scentify · Admin Console</p><h1 className="mt-2 font-serif text-4xl">Quản lý đánh giá</h1><p className="mt-2 text-sm text-[#827467]">Xem và phản hồi đánh giá của khách hàng. Nội dung gốc và số sao không bị thay đổi.</p></div>
        <button disabled={busy || loading} onClick={() => setReload(n => n + 1)} className="rounded-full border border-[#d9c7b3] bg-white px-5 py-2 text-sm disabled:opacity-50">↻ Làm mới</button>
      </div>
      {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-sm text-red-800">{error}</p>}
      {notice && <p role="status" className="rounded-xl bg-green-50 p-4 text-sm text-green-800">{notice}</p>}
      {loading ? <p role="status" className="rounded-xl bg-white p-8 text-center">Đang tải đánh giá...</p> : !rows.length ? <p className="rounded-xl bg-white p-8 text-center">{error ? 'Không tải được dữ liệu.' : 'Chưa có đánh giá.'}</p> : rows.map(row => (
        <article key={row.id} className="space-y-4 rounded-2xl border border-[#e7dccc] bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div><Link to={`/products/${row.productId}`} className="font-semibold text-[#866039] underline">{row.productName || 'Xem sản phẩm'}</Link><p className="mt-1 text-sm">{row.customerName}</p><p className="mt-1 text-xs text-[#827467]">{row.createdAt ? new Date(row.createdAt).toLocaleString('vi-VN') : '—'}{row.status ? ` · ${row.status}` : ''}</p></div>
            <span className="font-semibold text-[#947042]">{row.rating != null ? `${row.rating}/5 ★` : 'Chưa rõ số sao'}</span>
          </div>
          <p className="whitespace-pre-wrap break-words text-sm">{row.comment || '(Không có nội dung nhận xét)'}</p>
          <ReviewReply reply={row.adminReply} />
          {editId === row.id ? <form onSubmit={event => submit(event, row)} className="space-y-3">
            <label className="block text-sm font-medium">Phản hồi chính thức<textarea required value={text} onChange={e => setText(e.target.value)} rows={4} maxLength={1000} disabled={busy} className="mt-2 w-full rounded-xl border border-[#d9c7b3] p-3" placeholder="Cảm ơn quý khách đã chia sẻ trải nghiệm..." /></label>
            <p className="text-xs text-[#827467]">{text.length}/1000 ký tự · Không đưa thông tin cá nhân vào phản hồi.</p>
            <div className="flex gap-3"><button type="submit" disabled={busy || !text.trim()} className="rounded-full bg-[#211c19] px-5 py-2 text-sm text-white disabled:opacity-50">{busy ? 'Đang lưu...' : 'Lưu phản hồi'}</button><button type="button" disabled={busy} onClick={() => setEditId(null)} className="rounded-full border border-[#d9c7b3] px-5 py-2 text-sm disabled:opacity-50">Quay lại</button></div>
          </form> : <button type="button" disabled={busy} onClick={() => { setEditId(row.id); setText(row.adminReply?.text || ''); setNotice(''); setError(''); }} className="rounded-full border border-[#d9c7b3] px-5 py-2 text-sm font-semibold disabled:opacity-50">{row.adminReply ? 'Sửa phản hồi' : 'Trả lời đánh giá'}</button>}
        </article>
      ))}
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm"><p>Trang {page}/{pages} · {total} đánh giá</p><div className="flex gap-2"><button disabled={loading || busy || page <= 1} onClick={() => setPage(n => n - 1)} className="rounded-lg border px-4 py-2 disabled:opacity-40">Trang trước</button><button disabled={loading || busy || page >= pages} onClick={() => setPage(n => n + 1)} className="rounded-lg border px-4 py-2 disabled:opacity-40">Trang sau</button></div></div>
    </main>
  );
}
