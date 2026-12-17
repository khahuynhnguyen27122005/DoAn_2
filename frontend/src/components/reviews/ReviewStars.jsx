import './Reviews.css';
export default function ReviewStars({ rating = 0 }) {
  const value = Math.max(0, Math.min(5, Number(rating) || 0));
  return <span className="sr-stars" aria-label={`${value.toFixed(1)} trên 5 sao`} role="img"><span aria-hidden="true">★★★★★</span><span aria-hidden="true" className="sr-stars-fill" style={{ width: `${value / 5 * 100}%` }}>★★★★★</span></span>;
}
