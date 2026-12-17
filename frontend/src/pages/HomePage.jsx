import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchProducts } from '../services/productService';
import { formatPrice } from '../data/products';
import { useShop } from '../context/ShopContext';
import FavoriteButton from '../components/ui/FavoriteButton';
import './HomePage.css';

// Ảnh banner nằm trong frontend/public/images, không cần gọi API ảnh ngoài.
const HERO_IMAGE = '/images/scentify-hero.webp';

const families = [
  {
    name: 'Tươi mát', sub: 'FRESH & CLEAN',
    desc: 'Nhẹ nhàng, trong trẻo, đầy năng lượng',
    scent: 'Tươi mát',
    photo: 'https://images.unsplash.com/photo-1501004318641-b39e6451bec6?auto=format&fit=crop&w=950&q=82',
  },
  {
    name: 'Hương hoa', sub: 'FLORAL NOTES',
    desc: 'Tinh tế, mềm mại, đầy cảm xúc',
    scent: 'Hương hoa',
    photo: 'https://images.unsplash.com/photo-1490750967868-88aa4486c946?auto=format&fit=crop&w=950&q=82',
  },
  {
    name: 'Gỗ ấm', sub: 'WOODY & WARM',
    desc: 'Sâu lắng, thanh lịch, cuốn hút',
    scent: 'Gỗ',
    photo: 'https://images.unsplash.com/photo-1448375240586-882707db888b?auto=format&fit=crop&w=950&q=82',
  },
  {
    name: 'Ngọt ngào', sub: 'SWEET & SOFT',
    desc: 'Gần gũi, ấm áp, khó quên',
    scent: 'Ngọt ngào',
    photo: 'https://images.unsplash.com/photo-1488477181946-6428a0291777?auto=format&fit=crop&w=950&q=82',
  },
];

function ProductImage({ product }) {
  const [failed, setFailed] = useState(false);

  return (
    <div className="scent-product-photo">
      {product.image && !failed ? (
        <img
          src={product.image}
          alt={product.name}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
        />
      ) : (
        <div className="scent-product-fallback">Scentify</div>
      )}
    </div>
  );
}

export default function HomePage() {
  const { addToCart } = useShop();
  const pageRef = useRef(null);
  const heroRef = useRef(null);
  const progressRef = useRef(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [notice, setNotice] = useState('');
  const [activeFamily, setActiveFamily] = useState(0);

  useEffect(() => {
    let active = true;
    fetchProducts()
      .then((items) => {
        if (!active) return;
        const valid = Array.isArray(items) ? items.filter((p) =>
          p?.id && p.isActive !== false && Number(p.stock ?? 1) > 0
        ) : [];
        setProducts(valid.slice(0, 4));
      })
      .catch(() => { if (active) setLoadError(true); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  // V4: Sticky storytelling + scroll reveal hai chiều + parallax.
  // Không can thiệp vào thao tác cuộn tự nhiên của trình duyệt.
  useEffect(() => {
    const page = pageRef.current;
    if (!page) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const elements = [...page.querySelectorAll('.scent-reveal')];
    const chapters = [...page.querySelectorAll('[data-home-chapter]')];
    const story = page.querySelector('.scent-story-art');
    let observer, frame = 0, last = -1;
    const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

    function update() {
      frame = 0;
      const vh = window.innerHeight || 800;
      const bounds = page.getBoundingClientRect();
      const range = Math.max(1, bounds.height - vh);
      if (progressRef.current) {
        progressRef.current.style.transform = `scaleX(${clamp(-bounds.top / range, 0, 1)})`;
      }
      let index = 0;
      chapters.forEach((chapter, i) => {
        if (chapter.getBoundingClientRect().top <= vh * .53) index = i;
      });
      if (index !== last) { last = index; setActiveFamily(index); }
      if (motion.matches) return;
      if (heroRef.current) {
        const rect = heroRef.current.getBoundingClientRect();
        if (rect.bottom > 0 && rect.top < vh) {
          const p = clamp(-rect.top / Math.max(rect.height, 1), 0, 1);
          heroRef.current.style.setProperty('--home-v4-shift', `${p * 104}px`);
          heroRef.current.style.setProperty('--home-v4-copy', `${p * 40}px`);
          heroRef.current.style.setProperty('--home-v4-zoom', `${1 + p * .12}`);
        }
      }
      if (story) {
        const rect = story.getBoundingClientRect();
        if (rect.bottom > 0 && rect.top < vh) {
          const shift = clamp((vh / 2 - rect.top - rect.height / 2) * .07, -24, 24);
          story.style.setProperty('--scent-story-offset', `${shift}px`);
        }
      }
    }
    function schedule() { if (!frame) frame = requestAnimationFrame(update); }
    function setup() {
      observer?.disconnect();
      page.removeAttribute('data-home-motion');
      elements.forEach(el => el.classList.remove('home-v4-visible'));
      if (!motion.matches && 'IntersectionObserver' in window) {
        observer = new IntersectionObserver(entries => {
          entries.forEach(({target, isIntersecting}) => target.classList.toggle('home-v4-visible', isIntersecting));
        }, { threshold: 0.04 });
        elements.forEach(el => {
          const b = el.getBoundingClientRect();
          if (b.top < window.innerHeight && b.bottom > 0) el.classList.add('home-v4-visible');
          observer.observe(el);
        });
        page.dataset.homeMotion = 'on';
      }
      schedule();
    }
    setup();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    motion.addEventListener?.('change', setup);
    // Tính lại vị trí sau khi ảnh và danh mục tải xong.
    page.addEventListener('load', schedule, true);
    const resizeObserver = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : null;
    resizeObserver?.observe(page);
    return () => {
      observer?.disconnect(); resizeObserver?.disconnect(); cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      motion.removeEventListener?.('change', setup);
      page.removeEventListener('load', schedule, true);
      page.removeAttribute('data-home-motion');
    };
  }, [loading]);

  function handleAdd(product) {
    if (Number(product.stock ?? 1) <= 0) return;
    addToCart(product);
    setNotice(`Đã thêm ${product.name} vào giỏ hàng.`);
  }

  return (
    <main className="scent-home scent-home-v4" ref={pageRef}>
      <div className="scent-scroll-progress" ref={progressRef} aria-hidden="true" />
      {/* HEADER/FOOTER do Layout hiện có của Scentify quản lý. */}
      <section className="scent-hero" ref={heroRef}>
        <div className="scent-hero-halo" aria-hidden="true" />
        <div className="scent-container scent-hero-grid">
          <div className="scent-hero-content">
            <div className="scent-eyebrow scent-enter-1">
              <span className="scent-line" /> THE ART OF FINDING YOUR SCENT
            </div>
            <h1 className="scent-hero-title">
              <span className="home-v4-mask"><span>A fragrance</span></span>
              <span className="home-v4-mask"><em>beyond</em></span>
              <span className="home-v4-mask"><span>ordinary.</span></span>
            </h1>
            <p className="scent-hero-description scent-enter-3">
              Mỗi mùi hương là một dấu ấn riêng. Khám phá bộ sưu tập nước hoa
              và tìm phong cách dành cho bạn cùng Scentify.
            </p>
            <div className="scent-hero-actions scent-enter-4">
              <Link className="scent-btn scent-btn-dark" to="/products">
                Khám phá bộ sưu tập <span aria-hidden="true">↗</span>
              </Link>
              <Link className="scent-btn scent-btn-light" to="/ai-finder">
                <span aria-hidden="true">✧</span> Tư vấn cùng AI
              </Link>
            </div>
            <div className="scent-hero-detail scent-enter-4">
              <span className="scent-star" aria-hidden="true">✳</span>
              <span>Tìm mùi hương hợp gu, ngân sách và khoảnh khắc của bạn.</span>
            </div>
          </div>

          <div className="scent-hero-visual scent-enter-3">
            <div className="scent-hero-image-wrap">
              <img
                className="scent-hero-image"
                src={HERO_IMAGE}
                alt="Chai nước hoa màu hổ phách trên nền kem sang trọng"
                loading="eager"
                fetchPriority="high"
              />
              <div className="scent-image-shine" aria-hidden="true" />
            </div>
            <div className="scent-floating-note" aria-label="Gợi ý về nhóm hương">
              <span className="scent-note-dot" />
              <div>
                <strong>FIND YOUR SIGNATURE</strong>
                <span>Khám phá mùi hương riêng</span>
              </div>
              <span aria-hidden="true">✧</span>
            </div>
            <div className="scent-image-counter">SCENTIFY / 01</div>
          </div>
        </div>
        <button type="button" className="scent-scroll-hint" onClick={() => pageRef.current?.querySelector('#scent-family-title')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' })}>
          <span>CUỘN ĐỂ KHÁM PHÁ</span><span className="scent-scroll-rule" aria-hidden="true" />
        </button>
      </section>

      {/* Dải tên nhóm hương chạy nhẹ. */}
      <div className="scent-ticker" aria-label="Nhóm hương nước hoa">
        <div className="scent-ticker-track">
          {[0, 1].map((n) => (
            <div className="scent-ticker-group" key={n} aria-hidden={n === 1}>
              <span>FRESH</span><b>✧</b><span>FLORAL</span><b>✧</b>
              <span>WOODY</span><b>✧</b><span>SWEET</span><b>✧</b>
              <span>YOUR SIGNATURE SCENT</span><b>✧</b>
            </div>
          ))}
        </div>
      </div>

      <section className="scent-section scent-container" aria-labelledby="scent-family-title">
        <div className="scent-section-head scent-reveal">
          <div>
            <p className="scent-kicker">01 — EXPLORE YOUR STYLE</p>
            <h2 id="scent-family-title">Khám phá theo <em>mùi hương.</em></h2>
            <p>Chọn một nhóm hương khiến bạn thấy mình trong đó.</p>
          </div>
          <Link className="scent-text-link" to="/products">Xem tất cả nước hoa <span>↗</span></Link>
        </div>
        {/* Trên desktop, ảnh cố định một bên và đổi theo chương đang cuộn.
            Mobile hiển thị bốn thẻ ảnh riêng, không khóa chiều cuộn. */}
        <div className="home-v4-discovery">
          <div className="home-v4-stage" aria-hidden="true">
            {families.map((item, i) => (
              <div key={item.name} className={`home-v4-frame home-v4-tone-${i} ${activeFamily === i ? 'is-current' : ''}`}>
                <img src={item.photo} alt="" loading="lazy" decoding="async" onError={e => { e.currentTarget.hidden = true; }} />
                <div className="home-v4-stage-overlay" />
                <span className="home-v4-frame-number">0{i + 1}</span>
                <div className="home-v4-stage-caption">
                  <span>{item.sub}</span><strong>{item.name}</strong>
                  <span>{item.desc}</span>
                </div>
              </div>
            ))}
            <div className="home-v4-stage-nav">
              <span>0{activeFamily + 1} / 04</span>
              <div>{families.map((item, i) => <i key={item.name} className={i === activeFamily ? 'is-current' : ''} />)}</div>
            </div>
          </div>
          <div className="home-v4-chapters">
            {families.map((item, i) => (
              <article key={item.name} data-home-chapter className={`home-v4-chapter home-v4-tone-${i}`}>
                <div className="home-v4-mobile-image"><img src={item.photo} alt={`Cảm hứng ${item.name}`} loading="lazy" decoding="async" onError={e => { e.currentTarget.hidden = true; }} /></div>
                <div className="home-v4-chapter-copy scent-reveal" data-scent-reveal="right" style={{'--home-delay': `${i % 2 * 70}ms`}}>
                  <span className="home-v4-chapter-no">0{i + 1} / 04</span>
                  <p className="scent-kicker">{item.sub}</p>
                  <h3>{item.name}<em>.</em></h3>
                  <p className="home-v4-chapter-desc">{item.desc}.</p>
                  <Link className="scent-text-link" to={`/products?scent=${encodeURIComponent(item.scent)}`}>Khám phá nước hoa <span aria-hidden="true">↗</span></Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* Sản phẩm thật lấy từ Backend/MongoDB. */}
      <section className="scent-section scent-products-section">
        <div className="scent-container">
          <div className="scent-section-head scent-reveal">
            <div>
              <p className="scent-kicker">02 — CURATED FOR YOU</p>
              <h2>Những lựa chọn <em>đáng khám phá.</em></h2>
              <p>Các sản phẩm đang còn hàng tại Scentify.</p>
            </div>
            <Link className="scent-text-link" to="/products">Xem bộ sưu tập <span>↗</span></Link>
          </div>
          {notice && (
            <div role="status" className="scent-notice">
              <span>{notice}</span><Link to="/cart">Xem giỏ hàng ↗</Link>
            </div>
          )}
          {loading && <p role="status" className="scent-empty">Đang tải sản phẩm từ MongoDB...</p>}
          {!loading && loadError && (
            <p role="alert" className="scent-empty">
              Chưa thể tải sản phẩm. Kiểm tra kết nối Backend và thử tải lại trang.
            </p>
          )}
          {!loading && !loadError && products.length === 0 && (
            <p className="scent-empty">Hiện chưa có sản phẩm còn hàng để hiển thị.</p>
          )}
          {!loading && !loadError && products.length > 0 && (
            <div className="scent-products-grid">
              {products.map((product, i) => (
                <article className="scent-product-card scent-reveal" key={product.id}
                  style={{ '--home-delay': `${i * 80}ms` }}>
                  <div className="scent-product-image-holder">
                    <Link to={`/products/${encodeURIComponent(product.id)}`} aria-label={`Xem ${product.name}`}>
                      <ProductImage key={product.image || product.id} product={product} />
                    </Link>
                    <div className="scent-product-heart">
                      <FavoriteButton product={product} variant="icon" />
                    </div>
                  </div>
                  <div className="scent-product-info">
                    <span className="scent-product-brand">{product.brand || 'SCENTIFY'}</span>
                    <Link to={`/products/${encodeURIComponent(product.id)}`} className="scent-product-name">
                      {product.name}
                    </Link>
                    <p className="scent-product-meta">{[product.gender, product.scent, product.size].filter(Boolean).join(' · ')}</p>
                    <div className="scent-product-bottom">
                      <strong>{formatPrice(product.price)}</strong>
                      <button type="button" onClick={() => handleAdd(product)} aria-label={`Thêm ${product.name} vào giỏ hàng`}>
                        + Giỏ hàng
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Section AI — bấm để mở đúng chatbot thật hiện tại. */}
      <section className="scent-ai-section">
        <div className="scent-container scent-ai-grid">
          <div className="scent-reveal" data-scent-reveal="left">
            <p className="scent-kicker scent-kicker-light">03 — YOUR PERSONAL SCENT GUIDE</p>
            <h2>Chưa biết chọn?<br /><em>Để AI gợi ý.</em></h2>
            <p className="scent-ai-description">
              Nói cho Scentify biết gu mùi hương, dịp sử dụng và ngân sách.
              Trợ lý AI sẽ trò chuyện và tìm những lựa chọn phù hợp trong cửa hàng.
            </p>
            <Link className="scent-btn scent-btn-cream" to="/ai-finder">Trò chuyện với Scentify AI <span>↗</span></Link>
          </div>
          <div className="scent-ai-demo scent-reveal" data-scent-reveal="right" aria-label="Minh họa giao diện trợ lý AI">
            <div className="scent-ai-demo-head"><span className="scent-ai-avatar">✧</span><div><strong>Trợ lý Scentify</strong><small>Gợi ý hương thơm theo sở thích</small></div><span className="scent-ai-online" /></div>
            <div className="scent-ai-chat-user">Mình muốn nước hoa đi hẹn hò, tầm 2 triệu.</div>
            <div className="scent-ai-chat-bot">Được nha ✨ Bạn thích mùi tươi mát hay ấm áp hơn?</div>
            <div className="scent-ai-chat-input">Nhắn Scentify một điều gì đó... <span>↗</span></div>
            <p className="scent-demo-label">Minh họa · Nhấn nút bên trái để sử dụng chatbot thật</p>
          </div>
        </div>
      </section>

      <section className="scent-story-section">
        <div className="scent-container scent-story-grid">
          <div className="scent-story-art scent-reveal" data-scent-reveal="left">
            <img
              src="https://images.unsplash.com/photo-1594035910387-fea47794261f?auto=format&fit=crop&w=1200&q=82"
              alt="Hình ảnh nước hoa phong cách tối giản"
              loading="lazy"
            />
          </div>
          <div className="scent-story-copy scent-reveal" data-scent-reveal="right">
            <p className="scent-kicker">04 — OUR STORY</p>
            <h2>Không chỉ là<br /><em>một mùi hương.</em></h2>
            <p>Scentify mong muốn giúp việc chọn nước hoa trở nên thú vị và dễ dàng hơn — từ khám phá bộ sưu tập, trò chuyện cùng AI đến đặt mua sản phẩm bạn yêu thích.</p>
            <Link to="/about" className="scent-text-link">Khám phá Scentify <span>↗</span></Link>
          </div>
        </div>
      </section>
      <section className="home-v4-finale">
        <div className="home-v4-watermark" aria-hidden="true">SCENTIFY</div>
        <div className="scent-container scent-reveal">
          <p className="scent-kicker scent-kicker-light">05 — YOUR NEXT SIGNATURE</p>
          <h2>Find your scent.<br /><em>Define your story.</em></h2>
          <p>Hành trình mùi hương bắt đầu từ chính bạn.</p>
          <div className="home-v4-finale-actions">
            <Link to="/products" className="scent-btn scent-btn-cream">Khám phá bộ sưu tập <span aria-hidden="true">↗</span></Link>
            <Link to="/ai-finder" className="home-v4-outline">Tư vấn cùng AI <span aria-hidden="true">✧</span></Link>
          </div>
        </div>
      </section>
    </main>
  );
}
