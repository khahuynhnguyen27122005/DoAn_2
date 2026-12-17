import { useState } from 'react';
import useFavorites from '../../hooks/useFavorites';

// Dùng lại trên ProductsPage, ProductDetailPage và FavoritesPage.
export default function FavoriteButton({ product, variant = 'outline', className = '' }) {
  const { isFavorite, toggleFavorite, loading, failed, isSaving } = useFavorites();
  const [error, setError] = useState('');
  const id = String(product?.id ?? product?._id ?? '');
  const selected = id ? isFavorite(id) : false;
  const saving = id ? isSaving(id) : false;

  async function handleClick(event) {
    event.preventDefault();
    event.stopPropagation();
    if (saving || loading || failed) return;
    setError('');
    try {
      await toggleFavorite(id);
    } catch (err) {
      setError(err?.message || 'Không lưu được yêu thích. Hãy thử lại.');
    }
  }

  if (!id) return null;
  const isIcon = variant === 'icon';
  return (
    <span className={isIcon ? 'inline-flex flex-col items-center' : 'inline-flex flex-col'}>
      <button
        type="button"
        onClick={handleClick}
        disabled={loading || saving || failed}
        aria-busy={saving}
        aria-pressed={selected}
        aria-label={selected ? `Bỏ yêu thích ${product.name}` : `Yêu thích ${product.name}`}
        title={loading ? 'Đang đồng bộ yêu thích...' : selected ? 'Bỏ yêu thích' : 'Thêm vào yêu thích'}
        className={className || (
          isIcon
            ? 'inline-flex h-11 w-11 items-center justify-center rounded-full border border-[#e6d9c9] bg-white/95 text-xl shadow-md transition hover:scale-105 hover:bg-[#fff4ef] disabled:opacity-50'
            : 'inline-flex items-center justify-center gap-2 rounded-full border border-[#ad8b68] bg-white px-6 py-3 text-sm font-semibold text-[#63482d] transition hover:bg-[#f6eee4] disabled:opacity-50'
        )}
      >
        <span aria-hidden="true" className={selected ? 'text-[#b34d50]' : 'text-[#4c4035]'}>
          {saving ? '…' : selected ? '♥' : '♡'}
        </span>
        {!isIcon && <span>{saving ? 'Đang lưu...' : selected ? 'Đã yêu thích' : 'Thêm vào yêu thích'}</span>}
      </button>
      {error && <span role="alert" className="mt-1 max-w-48 text-xs text-red-700">{error}</span>}
    </span>
  );
}
