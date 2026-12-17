import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../services/api';
import ReviewReply from './ReviewReply';
const empty = { average: 0, count: 0, distribution: {} };
function Stars({ rating }) {
  const n = Math.max(0, Math.min(5, Math.round(Number(rating) || 0)));
  return <span className="tracking-wider text-[#a17a43]" aria-label={`${rating} trên 5 sao`}>{'★'.repeat(n)}{'☆'.repeat(5 - n)}</span>;
}
export default function ProductReviews({ productId }) {
  const [rating, setRating] = useState(0);
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    setLoading(true); setError(''); setData(null);
    api.get(`/reviews/product/${encodeURIComponent(productId)}`, { params: { page, rating } })
      .then(({ data }) => { if (active) setData(data); })
      .catch(err => { if (active) setError(err?.response?.data?.message || 'Không tải được đánh giá. Vui lòng thử lại.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [productId, page, rating, reload]);
  const summary = data?.summary || empty;
  const rows = data?.reviews || [];
  return (
    <div className="space-y-6 text-[#1b1816]">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><p className="text-xs uppercase tracking-[0.25em] text-[#947042]">Scentify Boutique</p><h2 className="mt-2 font-serif text-3xl md:text-4xl">Đánh giá từ khách hàng</h2><p className="mt-2 text-sm text-[#786b60]">Chỉ khách đã mua và hoàn thành đơn hàng được đánh giá.</p></div>
        <button type="button" disabled={loading} onClick={() => setReload(n => n + 1)} className="rounded-full border border-[#d9cabc] px-5 py-2 text-sm disabled:opacity-50">↻ Làm mới</button>
      </div>
      {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-700">{error}</p>}
      {data && <div className="grid gap-6 rounded-2xl border border-[#e8dfd3] bg-white p-6 sm:grid-cols-[180px_1fr]">
        <div className="flex flex-col justify-center text-center"><strong className="font-serif text-5xl">{Number(summary.average).toFixed(1)}</strong><div className="mt-2"><Stars rating={summary.average} /></div><p className="mt-2 text-sm text-[#786b60]">{summary.count} đánh giá</p></div>
        <div className="space-y-2">{[5,4,3,2,1].map(n => <div key={n} className="flex items-center gap-3 text-sm"><span className="w-12">{n} ★</span><div className="h-2 flex-1 overflow-hidden rounded-full bg-[#efe8dd]"><div className="h-full rounded-full bg-[#aa8757]" style={{ width: `${summary.count ? 100 * (summary.distribution?.[n] || 0) / summary.count : 0}%` }} /></div><span className="w-8 text-right">{summary.distribution?.[n] || 0}</span></div>)}</div>
      </div>}
      <div className="flex flex-wrap items-center gap-2" aria-label="Lọc theo số sao">{[0,5,4,3,2,1].map(n => <button key={n} type="button" aria-pressed={rating === n} onClick={() => { setRating(n); setPage(1); }} className={`rounded-full border px-4 py-2 text-sm ${rating === n ? 'border-[#1b1816] bg-[#1b1816] text-white' : 'border-[#d9cabc] bg-white text-[#786b60]'}`}>{n ? `${n} sao` : 'Tất cả'}</button>)}</div>
      {loading ? <p role="status" className="rounded-xl bg-white p-6 text-center">Đang tải đánh giá...</p> : !error && (rows.length ? rows.map(row => <article key={row.id} className="rounded-2xl border border-[#e8dfd3] bg-white p-5"><div className="flex flex-wrap items-start justify-between gap-2"><div><p className="font-semibold">{row.displayName}</p><Stars rating={row.rating} /><p className="mt-1 text-xs text-[#527352]">✓ Đã mua sản phẩm</p></div><time className="text-xs text-[#786b60]" dateTime={row.createdAt}>{row.createdAt ? new Date(row.createdAt).toLocaleDateString('vi-VN') : ''}</time></div>{row.comment && <p className="mt-4 whitespace-pre-wrap break-words text-sm leading-6">{row.comment}</p>}<ReviewReply reply={row.adminReply} /></article>) : <p className="rounded-xl border border-[#e8dfd3] bg-white p-8 text-center text-[#786b60]">Chưa có đánh giá phù hợp.</p>)}
      <div className="flex flex-wrap items-center justify-between gap-3 text-sm"><Link to="/orders" className="text-[#876438] underline">Đánh giá sản phẩm đã mua trong lịch sử đơn hàng</Link><div className="flex items-center gap-2"><button type="button" disabled={loading || page <= 1} onClick={() => setPage(n => n - 1)} className="rounded-lg border px-4 py-2 disabled:opacity-40">Trước</button><span>Trang {page}</span><button type="button" disabled={loading || !data?.hasMore} onClick={() => setPage(n => n + 1)} className="rounded-lg border px-4 py-2 disabled:opacity-40">Sau</button></div></div>
    </div>
  );
}
