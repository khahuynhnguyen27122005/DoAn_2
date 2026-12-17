
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { formatPrice } from '../data/products';
import { fetchProductById } from '../services/productService';
import { useShop } from '../context/ShopContext';
import FavoriteButton from '../components/ui/FavoriteButton';
import ProductReviews from '../components/reviews/ProductReviews';

export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToCart } = useShop();

  const [quantity, setQuantity] = useState(1);
  const [imageError, setImageError] = useState(false);
  const [added, setAdded] = useState(false);
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // ======================================
  // LẤY THÔNG TIN SẢN PHẨM
  // ======================================

  useEffect(() => {
    let active = true;

    setLoading(true);
    setError('');
    setProduct(null);
    setImageError(false);
    setAdded(false);
    setQuantity(1);

    fetchProductById(id)
      .then((item) => {
        if (active) {
          setProduct(item);
        }
      })
      .catch((err) => {
        if (active) {
          setError(
            err?.response?.status === 404
              ? 'Sản phẩm không tồn tại hoặc đã bị ẩn.'
              : 'Không thể tải chi tiết sản phẩm từ Backend.'
          );
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [id]);

  // ======================================
  // ĐANG TẢI
  // ======================================

  if (loading) {
    return (
      <main className="mx-auto min-h-[70vh] max-w-5xl px-5 py-32 text-center">
        Đang tải sản phẩm...
      </main>
    );
  }

  // ======================================
  // KHÔNG TÌM THẤY SẢN PHẨM
  // ======================================

  if (!product) {
    return (
      <main className="mx-auto min-h-[70vh] max-w-5xl px-5 py-32 text-center">
        <h1 className="font-serif text-4xl">
          {error || 'Không tìm thấy nước hoa'}
        </h1>

        <Link
          to="/products"
          className="mt-8 inline-block rounded-full bg-[#1b1816] px-8 py-3 text-white"
        >
          Về danh sách sản phẩm
        </Link>
      </main>
    );
  }

  // ======================================
  // THÊM VÀO GIỎ HÀNG
  // ======================================

  function handleAddToCart() {
    addToCart(product, quantity);
    setAdded(true);
  }

  // ======================================
  // GIAO DIỆN CHI TIẾT
  // ======================================

  return (
    <main className="min-h-[70vh] bg-[#fbf8f3] px-5 pb-20 pt-24 text-[#1b1816]">

      <div className="mx-auto max-w-6xl">

        {/* ĐƯỜNG DẪN */}

        <nav className="mb-8 text-sm text-[#806f60]">
          <Link to="/" className="hover:underline">
            Trang chủ
          </Link>

          {' / '}

          <Link to="/products" className="hover:underline">
            Nước hoa
          </Link>

          {' / '}

          {product.name}
        </nav>

        {/* THÔNG TIN SẢN PHẨM */}

        <div className="grid items-center gap-12 lg:grid-cols-2">

          {/* HÌNH ẢNH NƯỚC HOA */}

          <div
            className={`group relative flex min-h-[440px] items-center justify-center overflow-hidden rounded-2xl ${
              product.bg || 'bg-[#f1e9df]'
            }`}
          >
            {imageError || !product.image ? (
              <div className="flex h-64 w-44 flex-col items-center justify-center rounded-2xl border-4 border-[#b99a68] bg-white/80 shadow-2xl">

                <span className="mb-4 h-12 w-16 rounded bg-[#211d1b]" />

                <span className="font-serif text-2xl">
                  Scentify
                </span>

                <span className="mt-3 text-xs tracking-widest">
                  EAU DE PARFUM
                </span>

              </div>
            ) : (
              <img
                src={product.image}
                alt={product.name}
                className="h-[440px] w-full object-contain p-10 transition-transform duration-700 group-hover:scale-110"
                onError={() => setImageError(true)}
              />
            )}
          </div>

          {/* THÔNG TIN CHI TIẾT */}

          <div>

            {/* THƯƠNG HIỆU */}

            <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[#a17a43]">
              {product.brand}
            </p>

            {/* TÊN SẢN PHẨM */}

            <h1 className="mt-4 font-serif text-4xl md:text-5xl">
              {product.name}
            </h1>

            {/* ĐI ĐẾN PHẦN ĐÁNH GIÁ */}

            <a
              href="#customer-reviews"
              onClick={(event) => {
                event.preventDefault();

                document
                  .getElementById('customer-reviews')
                  ?.scrollIntoView({
                    behavior: window.matchMedia(
                      '(prefers-reduced-motion: reduce)'
                    ).matches ? 'auto' : 'smooth',
                    block: 'start',
                  });
              }}
              className="mt-4 inline-flex items-center gap-2 text-sm text-[#a17a43] hover:underline"
            >
              <span className="text-xl">☆</span>
              Xem đánh giá từ khách hàng
            </a>

            {/* GIÁ BÁN */}

            <p className="mt-5 text-3xl font-semibold">
              {formatPrice(product.price)}
            </p>

            {/* MÔ TẢ */}

            <p className="mt-6 leading-8 text-[#675a50]">
              {product.description}
            </p>

            {/* ĐẶC ĐIỂM SẢN PHẨM */}

            <div className="mt-7 space-y-2 border-y border-[#e2d8ca] py-5 text-sm">

              <p>
                <strong>Dung tích:</strong> {product.size}
              </p>

              <p>
                <strong>Phù hợp:</strong> {product.gender}
              </p>

              <p>
                <strong>Nhóm hương:</strong> {product.scent}
              </p>

              <p>
                <strong>Nốt hương:</strong> {product.notes}
              </p>

            </div>

            {/* SỐ LƯỢNG VÀ GIỎ HÀNG */}

            <div className="mt-8 flex flex-wrap items-center gap-4">

              {/* TĂNG GIẢM SỐ LƯỢNG */}

              <div className="flex items-center overflow-hidden rounded-full border border-[#d5c7b6]">

                <button
                  type="button"
                  aria-label="Giảm số lượng"
                  onClick={() =>
                    setQuantity((value) =>
                      Math.max(1, value - 1)
                    )
                  }
                  className="px-5 py-3 hover:bg-[#efe9e1]"
                >
                  −
                </button>

                <span className="min-w-10 text-center">
                  {quantity}
                </span>

                <button
                  type="button"
                  aria-label="Tăng số lượng"
                  onClick={() =>
                    setQuantity((value) =>
                      Math.min(99, value + 1)
                    )
                  }
                  className="px-5 py-3 hover:bg-[#efe9e1]"
                >
                  +
                </button>

              </div>

              {/* THÊM VÀO GIỎ HÀNG */}

              <button
                type="button"
                onClick={handleAddToCart}
                className="rounded-full bg-[#1b1816] px-8 py-3 font-medium text-white transition duration-300 hover:-translate-y-0.5 hover:bg-[#3a3029] hover:shadow-lg"
              >
                Thêm vào giỏ hàng
              </button>

              {/* NÚT YÊU THÍCH */}

              <FavoriteButton
                product={product}
                variant="icon"
              />

            </div>

            {/* THÔNG BÁO THÊM GIỎ HÀNG */}

            {added && (
              <div
                role="status"
                className="mt-5 rounded-lg bg-[#e8f2e8] p-4 text-sm text-[#275a32]"
              >
                Đã thêm sản phẩm vào giỏ hàng.{' '}

                <button
                  type="button"
                  onClick={() => navigate('/cart')}
                  className="font-semibold underline"
                >
                  Xem giỏ hàng
                </button>

              </div>
            )}

          </div>

        </div>

        {/* ======================================
            ĐÁNH GIÁ TỪ KHÁCH HÀNG
            ====================================== */}

        <section
          id="customer-reviews"
          className="mt-20 scroll-mt-28 border-t border-[#e2d8ca] pt-14"
        >

          <ProductReviews
            key={product.id || product._id || id}
            productId={product.id || product._id || id}
          />

        </section>

      </div>

    </main>
  );
}
