import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchProducts } from '../services/productService';
import { useShop } from '../context/ShopContext';
import useFavorites from '../hooks/useFavorites';
import FavoriteButton from '../components/ui/FavoriteButton';

const formatPrice = (value) => `${Number(value || 0).toLocaleString('vi-VN')} đ`;
const getId = (product) => String(product?.id ?? product?._id ?? '');
const isSoldOut = (product) => product?.stock != null && Number(product.stock) <= 0;

function ProductPicture({ product }) {
  const [imageFailed, setImageFailed] = useState(false);
  return (
    <div className="flex h-56 items-center justify-center overflow-hidden bg-[#f3ede4] sm:h-64">
      {product.image && !imageFailed ? (
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          onError={() => setImageFailed(true)}
          className="h-full w-full object-contain p-6 transition duration-300 group-hover:scale-105"
        />
      ) : (
        <div className="text-center">
          <span className="block font-serif text-3xl text-[#624d39]">Scentify</span>
          <span className="mt-2 block text-xs uppercase tracking-[0.22em] text-[#ac8c63]">Perfume Boutique</span>
        </div>
      )}
    </div>
  );
}

export default function FavoritesPage() {
  const { ids, count, removeFavorite, isGuest, loading: favoritesLoading, failed: favoritesFailed, error: favoritesError, retry } = useFavorites();
  const { addToCart } = useShop();
  const [catalog, setCatalog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [notice, setNotice] = useState('');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('newest');

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchProducts()
      .then((products) => {
        if (active) setCatalog(Array.isArray(products) ? products : []);
      })
      .catch(() => {
        if (active) setLoadError('Chưa tải được sản phẩm từ Backend. Kiểm tra MongoDB và API /api/products.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const { savedProducts, unavailableIds } = useMemo(() => {
    const byId = new Map(catalog.map((product) => [getId(product), product]));
    return {
      savedProducts: ids.map((id) => byId.get(id)).filter(Boolean),
      unavailableIds: ids.filter((id) => !byId.has(id)),
    };
  }, [catalog, ids]);

  const filtered = useMemo(() => {
    const keyword = search.trim().toLocaleLowerCase('vi');
    const products = savedProducts.filter((product) =>
      `${product.name || ''} ${product.brand || ''} ${product.scent || ''}`.toLocaleLowerCase('vi').includes(keyword)
    );
    if (sort === 'low') products.sort((a, b) => Number(a.price) - Number(b.price));
    if (sort === 'high') products.sort((a, b) => Number(b.price) - Number(a.price));
    if (sort === 'name') products.sort((a, b) => String(a.name).localeCompare(String(b.name), 'vi'));
    return products;
  }, [savedProducts, search, sort]);

  function handleAddToCart(product) {
    try {
      addToCart(product);
      setNotice(`Đã thêm ${product.name} vào giỏ hàng.`);
      setActionError('');
    } catch {
      setActionError('Không thêm được sản phẩm vào giỏ. Bạn hãy thử lại.');
    }
  }

  async function removeUnavailable() {
    try {
      await Promise.all(unavailableIds.map((id) => removeFavorite(id)));
      setActionError('');
    } catch (err) {
      setActionError(err?.message || 'Không xóa được sản phẩm. Hãy thử lại.');
    }
  }

  return (
    <main className="min-h-[75vh] bg-[#fbf8f3] px-5 pb-24 pt-28 text-[#241e19]">
      <div className="mx-auto max-w-7xl">
        <div className="mb-9 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-[#967147]">Scentify · My Favorites</p>
            <h1 className="mt-3 font-serif text-4xl sm:text-5xl">Mùi hương bạn yêu thích</h1>
            <p className="mt-4 max-w-2xl text-sm leading-7 text-[#796b5e]">
              Giữ lại những chai nước hoa khiến bạn rung động. Quay lại bất cứ lúc nào để so sánh, xem chi tiết hoặc thêm vào giỏ hàng.
            </p>
          </div>
          <div className="rounded-2xl border border-[#e8ddcf] bg-white px-5 py-4 text-center shadow-sm">
            <p className="text-xs uppercase tracking-widest text-[#8a7662]">Đã lưu</p>
            <p className="mt-1 font-serif text-3xl">{count}</p>
            <p className="text-xs text-[#8a7662]">sản phẩm</p>
          </div>
        </div>

        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e8dfd4] bg-white/65 px-4 py-3 text-xs leading-6 text-[#786a5f]">
          <span className="flex-1">
            {isGuest
              ? 'Bạn đang lưu yêu thích ở chế độ khách trên trình duyệt này. Hãy đăng nhập để đồng bộ danh sách riêng với MongoDB trên các thiết bị.'
              : 'Danh sách yêu thích của bạn được đồng bộ với MongoDB Atlas. Đăng nhập trên điện thoại hoặc máy tính khác vẫn xem được; tài khoản khác không thấy danh sách này.'}
          </span>
          {!isGuest && (
            <button type="button" onClick={retry} disabled={favoritesLoading} className="rounded-full border border-[#b49b7b] px-4 py-2 font-semibold transition hover:bg-[#f3e8da] disabled:opacity-50">
              ↻ Đồng bộ lại
            </button>
          )}
        </div>

        {!favoritesLoading && !favoritesFailed && count > 0 && (
          <div className="mb-7 grid gap-4 rounded-2xl border border-[#e9dfd4] bg-white p-4 sm:grid-cols-[1fr_auto] sm:items-end">
            <label className="text-sm font-medium">
              Tìm trong yêu thích
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Tên nước hoa, thương hiệu, nhóm hương..."
                className="mt-2 block w-full rounded-xl border border-[#ded3c5] bg-[#fffdfa] px-4 py-3 outline-none focus:border-[#987148]"
              />
            </label>
            <label className="text-sm font-medium">
              Sắp xếp
              <select
                value={sort}
                onChange={(event) => setSort(event.target.value)}
                className="mt-2 block w-full rounded-xl border border-[#ded3c5] bg-[#fffdfa] px-4 py-3 outline-none focus:border-[#987148]"
              >
                <option value="newest">Mới lưu gần đây</option>
                <option value="low">Giá thấp đến cao</option>
                <option value="high">Giá cao đến thấp</option>
                <option value="name">Tên A – Z</option>
              </select>
            </label>
          </div>
        )}

        {favoritesLoading && <p role="status" className="py-8 text-center text-[#776759]">Đang đồng bộ danh sách yêu thích từ MongoDB...</p>}
        {favoritesError && (
          <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
            <span>{favoritesError}</span>
            <button type="button" onClick={retry} className="rounded-full border border-amber-700 px-4 py-2 font-semibold">Thử đồng bộ lại</button>
          </div>
        )}
        {loading && <p role="status" className="py-12 text-center text-[#776759]">Đang tải các sản phẩm yêu thích...</p>}
        {loadError && <p role="alert" className="mb-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">{loadError}</p>}
        {actionError && <p role="alert" className="mb-5 rounded-xl bg-red-50 p-4 text-sm text-red-700">{actionError}</p>}
        {notice && (
          <p role="status" className="mb-5 rounded-xl border border-[#d6e5d4] bg-[#f1f8ee] p-4 text-sm text-[#315d36]">
            {notice} <Link className="ml-2 font-semibold underline" to="/cart">Xem giỏ hàng</Link>
          </p>
        )}

        {!loading && !loadError && !favoritesLoading && !favoritesFailed && count === 0 && (
          <section className="rounded-3xl border border-dashed border-[#d7c7b5] bg-white px-6 py-20 text-center shadow-sm">
            <span aria-hidden="true" className="text-6xl text-[#b99a75]">♡</span>
            <h2 className="mt-5 font-serif text-3xl">Chưa có mùi hương nào được lưu</h2>
            <p className="mx-auto mt-3 max-w-xl text-sm leading-7 text-[#776759]">
              Hãy khám phá các chai nước hoa và nhấn biểu tượng trái tim trên sản phẩm bạn thích nhé.
            </p>
            <Link to="/products" className="mt-7 inline-flex rounded-full bg-[#241e19] px-7 py-3 font-semibold text-white hover:bg-[#49382c]">
              Khám phá nước hoa
            </Link>
          </section>
        )}

        {!loading && !loadError && !favoritesLoading && !favoritesFailed && count > 0 && (
          <>
            <p className="mb-5 text-sm text-[#776759]">Đang hiển thị <strong>{filtered.length}</strong> sản phẩm yêu thích</p>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {filtered.map((product) => (
                <article key={getId(product)} className="group overflow-hidden rounded-2xl border border-[#ebe1d6] bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
                  <div className="relative">
                    <Link to={`/products/${encodeURIComponent(getId(product))}`} aria-label={`Xem ${product.name}`}>
                      <ProductPicture product={product} />
                    </Link>
                    <div className="absolute right-3 top-3 z-10">
                      <FavoriteButton product={product} variant="icon" />
                    </div>
                    {isSoldOut(product) && (
                      <span className="absolute bottom-3 left-3 rounded-full bg-[#241e19] px-3 py-1 text-xs text-white">Hết hàng</span>
                    )}
                  </div>
                  <div className="p-5">
                    <p className="text-xs uppercase tracking-[0.14em] text-[#a0825b]">{product.brand}</p>
                    <h2 className="mt-2 min-h-14 font-serif text-xl leading-7">{product.name}</h2>
                    <p className="mt-2 text-sm text-[#807164]">{product.gender} · {product.scent} · {product.size}</p>
                    <p className="mt-4 text-lg font-semibold">{formatPrice(product.price)}</p>
                    <Link to={`/products/${encodeURIComponent(getId(product))}`} className="mt-5 block rounded-full border border-[#2c211c] px-4 py-2.5 text-center text-sm font-semibold transition hover:bg-[#f4ece3]">
                      Xem chi tiết
                    </Link>
                    <button
                      type="button"
                      disabled={isSoldOut(product)}
                      onClick={() => handleAddToCart(product)}
                      className="mt-2 block w-full rounded-full bg-[#241e19] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#49382c] disabled:cursor-not-allowed disabled:bg-[#aaa09a]"
                    >
                      {isSoldOut(product) ? 'Tạm hết hàng' : 'Thêm vào giỏ hàng'}
                    </button>
                  </div>
                </article>
              ))}
            </div>
            {filtered.length === 0 && savedProducts.length > 0 && (
              <div className="mt-5 rounded-2xl border border-dashed border-[#e0d2c1] bg-white p-10 text-center text-sm text-[#72655a]">
                Không tìm thấy sản phẩm theo từ khóa. Hãy thử từ khóa khác.
              </div>
            )}
            {unavailableIds.length > 0 && (
              <div className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#eadfce] bg-[#f5eee5] p-4 text-sm">
                <p>Có {unavailableIds.length} sản phẩm đã lưu nhưng hiện không còn kinh doanh hoặc đã được xóa khỏi danh mục.</p>
                <button type="button" onClick={removeUnavailable} className="rounded-full border border-[#a48665] px-4 py-2 font-semibold hover:bg-white">
                  Bỏ sản phẩm không còn bán
                </button>
              </div>
            )}
            <div className="mt-10 text-center">
              <Link to="/products" className="inline-flex rounded-full border border-[#2c211c] px-7 py-3 text-sm font-semibold transition hover:bg-[#f4ece3]">
                + Khám phá thêm nước hoa
              </Link>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
