import { useState } from 'react';
import { Link } from 'react-router-dom';
import { submitReview } from '../../services/reviewService';
import ReviewStars from './ReviewStars';
const labels = ['Chọn số sao', 'Rất không hài lòng', 'Không hài lòng', 'Bình thường', 'Hài lòng', 'Rất hài lòng'];
export default function OrderReviewForm({ orderId, item, existing, onSaved, onRefresh }) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  async function send(e) {
    e.preventDefault();
    if (busy || !rating || comment.length > 1000) return;
    setBusy(true); setError('');
    try { const review = await submitReview({ orderId, productId: String(item.productId), rating, comment }); onSaved(review); setOpen(false); }
    catch (err) { setError(err?.response?.data?.message || 'Không gửi được đánh giá. Vui lòng thử lại.'); if (err?.response?.status === 409) onRefresh(); }
    finally { setBusy(false); }
  }
  if (existing) return <div className="sr-form sr-reviewed"><div className="sr-line"><strong>✓ Bạn đã đánh giá</strong><ReviewStars rating={existing.rating}/></div>{existing.comment && <p className="sr-comment">{existing.comment}</p>}<Link to={`/products/${item.productId}`}>Xem đánh giá sản phẩm ↗</Link></div>;
  if (!open) return <button type="button" className="sr-outline" onClick={() => setOpen(true)}>☆ Đánh giá sản phẩm</button>;
  return <form className="sr-form" onSubmit={send}><p className="sr-kicker">YOUR FRAGRANCE EXPERIENCE</p><h3>Trải nghiệm mùi hương của bạn</h3><p className="sr-muted">Chia sẻ cảm nhận về {item.name}. Nhận xét sẽ hiển thị công khai với tên được che.</p><fieldset disabled={busy}><legend className="sr-sr-only">Chọn mức độ hài lòng</legend><div className="sr-star-picker">{[1,2,3,4,5].map(n => <label key={n} className={n <= rating ? 'sr-picked' : ''}><input type="radio" name={`rating-${orderId}-${item.productId}`} value={n} checked={rating === n} onChange={() => setRating(n)} aria-label={`${n} sao`}/><span aria-hidden="true">★</span></label>)}</div></fieldset><p className="sr-rating-label">{labels[rating]}</p><label className="sr-field">Nhận xét của bạn (không bắt buộc)<textarea rows={4} value={comment} maxLength={1000} disabled={busy} onChange={e => setComment(e.target.value)} placeholder="Mùi hương, độ lưu hương, trải nghiệm sử dụng..." /></label><p className="sr-count">{comment.length}/1000 ký tự · Không nhập thông tin cá nhân.</p>{error && <p className="sr-error" role="alert">{error}</p>}<div className="sr-actions"><button type="button" className="sr-outline" disabled={busy} onClick={() => setOpen(false)}>Đóng</button><button type="submit" className="sr-primary" disabled={!rating || busy}>{busy ? 'Đang gửi…' : 'Gửi đánh giá ↗'}</button></div></form>;
}
