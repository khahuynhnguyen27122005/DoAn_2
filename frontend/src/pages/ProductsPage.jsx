import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { formatPrice } from '../data/products';
import { fetchProducts } from '../services/productService';
import { useShop } from '../context/ShopContext';
import FavoriteButton from '../components/ui/FavoriteButton';
import './ProductsPage.css';
import ReviewStars from '../components/reviews/ReviewStars';
import { getReviewSummaries } from '../services/reviewService';

const PAGE_SIZE = 12;
const genders = [['all', 'Tất cả'], ['Nam', 'Nam'], ['Nữ', 'Nữ'], ['Unisex', 'Unisex']];
const scents = [['all', 'Tất cả nhóm hương'], ['Hương hoa', 'Hương hoa'], ['Tươi mát', 'Tươi mát'], ['Gỗ', 'Hương gỗ'], ['Ngọt ngào', 'Ngọt ngào']];
const prices = [['all', 'Tất cả mức giá'], ['under1', 'Dưới 1 triệu'], ['1to2', 'Từ 1 – 2 triệu'], ['above2', 'Trên 2 triệu']];
const sorts = [['default', 'Sắp xếp mặc định'], ['price-asc', 'Giá thấp đến cao'], ['price-desc', 'Giá cao đến thấp'], ['name', 'Tên A – Z']];
const normalize = (value) => String(value ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');

function ProductImage({ product, eager = false }) {
  const [failedSrc, setFailedSrc] = useState(null);
  return product.image && failedSrc !== product.image ? (
    <img src={product.image} alt={product.name} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setFailedSrc(product.image)} />
  ) : (
    <div className="sp2-image-fallback"><span>SCENTIFY</span><strong>{product.name}</strong><small>Hình ảnh chưa khả dụng</small></div>
  );
}

function FilterSelect({ label, value, onChange, options }) {
  return <label className="sp2-field"><span>{label}</span><select value={value} onChange={e => onChange(e.target.value)}>{options.map(([val, text]) => <option key={val} value={val}>{text}</option>)}</select></label>;
}

function ProductCard({ product, index, onAdd, summary }) {
  const path = `/products/${product.id}`;
  const outOfStock = typeof product.stock === 'number' && product.stock <= 0;
  return (
    <article className="sp2-card" data-sp2-card style={{ '--sp2-delay': `${index % 4 * 65}ms` }}>
      <div className="sp2-card-art">
        <Link to={path} aria-label={`Xem chi tiết ${product.name}`} className={`sp2-card-image ${product.bg || 'bg-[#f4eee6]'}`}>
          <ProductImage product={product} />
        </Link>
        <span className="sp2-card-number" aria-hidden="true">N° {String(index + 1).padStart(2, '0')}</span>
        <div className="sp2-favorite"><FavoriteButton product={product} variant="icon" /></div>
      </div>
      <div className="sp2-card-body">
        <p className="sp2-brand">{product.brand}</p>
        <Link to={path} className="sp2-card-title">{product.name}</Link>
        <p className="sp2-meta">{[product.gender, product.scent, product.size].filter(Boolean).join(' · ')}</p>
        <Link to={path} className="sr-card-rating" aria-label={`Xem đánh giá ${product.name}`}>
          {summary ? <><ReviewStars rating={summary.average}/><span>{summary.count ? `${summary.average.toFixed(1)} (${summary.count})` : 'Chưa có đánh giá'}</span></> : <span>Đánh giá sản phẩm ↗</span>}
        </Link>
        <div className="sp2-price-row"><strong>{formatPrice(product.price)}</strong>{outOfStock && <span className="sp2-stock">Hết hàng</span>}</div>
        <div className="sp2-card-actions">
          <Link to={path} className="sp2-details">Xem chi tiết <span aria-hidden="true">↗</span></Link>
          <button type="button" className="sp2-buy" disabled={outOfStock} onClick={() => onAdd(product)}><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><path d="M5 7h14l1 14H4L5 7Z"/><path d="M9 9V6a3 3 0 0 1 6 0v3"/></svg>{outOfStock ? 'Hết hàng' : 'Thêm vào giỏ'}</button>
        </div>
      </div>
    </article>
  );
}

export default function ProductsPage() {
  const { addToCart } = useShop();
  const [search, setSearch] = useState('');
  const [gender, setGender] = useState('all');
  const [scent, setScent] = useState('all');
  const [priceRange, setPriceRange] = useState('all');
  const [sort, setSort] = useState('default');
  const [catalog, setCatalog] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [retry, setRetry] = useState(0);
  const [message, setMessage] = useState(null);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [paused, setPaused] = useState(false);
  const root = useRef(null);
  const hero = useRef(null);
  const collection = useRef(null);
  const grid = useRef(null);
  const filters = useRef(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError('');
    fetchProducts().then(items => {
      if (!Array.isArray(items)) throw new Error('Invalid product list');
      if (active) setCatalog(items);
    }).catch(() => {
      if (active) setLoadError('Không lấy được sản phẩm từ Backend. Kiểm tra MongoDB, API và CORS.');
    }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [retry]);

  const products = useMemo(() => {
    const keyword = normalize(search.trim());
    const result = catalog.filter(p => {
      const matchesSearch = normalize(`${p.name || ''} ${p.brand || ''} ${p.scent || ''} ${p.notes || ''}`).includes(keyword);
      const matchesGender = gender === 'all' || p.gender === gender;
      const matchesScent = scent === 'all' || p.scent === scent;
      let matchesPrice = true;
      if (priceRange === 'under1') matchesPrice = p.price < 1000000;
      if (priceRange === '1to2') matchesPrice = p.price >= 1000000 && p.price <= 2000000;
      if (priceRange === 'above2') matchesPrice = p.price > 2000000;
      return matchesSearch && matchesGender && matchesScent && matchesPrice;
    });
    if (sort === 'price-asc') result.sort((a, b) => a.price - b.price);
    if (sort === 'price-desc') result.sort((a, b) => b.price - a.price);
    if (sort === 'name') result.sort((a, b) => String(a.name ?? '').localeCompare(String(b.name ?? ''), 'vi'));
    return result;
  }, [catalog, search, gender, scent, priceRange, sort]);
  const visible = useMemo(() => products.slice(0, limit), [products, limit]);
  const [reviewSummaries, setReviewSummaries] = useState({});
  useEffect(() => {
    let active = true;
    if (!visible.length) return;
    getReviewSummaries(visible.map(p => p.id)).then(result => { if (active) setReviewSummaries(prev => ({ ...prev, ...result })); }).catch(() => { if (active) setReviewSummaries({}); });
    return () => { active = false; };
  }, [visible]);

  const featured = useMemo(() => {
    const pool = catalog.filter(p => p.image);
    const picks = [];
    for (const term of ['sauvage', 'libre', 'baccarat']) {
      const match = pool.find(p => normalize(p.name).includes(term) && !picks.some(x => x.id === p.id));
      if (match) picks.push(match);
    }
    for (const product of pool) {
      if (picks.length === 3) break;
      if (!picks.some(p => p.id === product.id)) picks.push(product);
    }
    return picks.slice(0, 3);
  }, [catalog]);
  const brands = useMemo(() => [...new Set(catalog.map(p => p.brand).filter(Boolean))], [catalog]);
  const hasFilters = !!search || gender !== 'all' || scent !== 'all' || priceRange !== 'all';
  function change(setter, value) { setter(value); setLimit(PAGE_SIZE); }
  function resetFilters() { setSearch(''); setGender('all'); setScent('all'); setPriceRange('all'); setSort('default'); setLimit(PAGE_SIZE); }
  function jumpToCollection() {
    collection.current?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
  }
  function handleAddToCart(product) {
    addToCart(product);
    setMessage({ text: `Đã thêm ${product.name} vào giỏ hàng.` });
  }

  // One shared observer for visible cards. Content remains readable if JS motion is unavailable.
  useEffect(() => {
    if (!grid.current || !('IntersectionObserver' in window)) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const cards = [...grid.current.querySelectorAll('[data-sp2-card]')];
    let observer;
    function setup() {
      observer?.disconnect();
      if (motion.matches) { cards.forEach(el => el.classList.remove('sp2-card-enter')); return; }
      observer = new IntersectionObserver(entries => {
        entries.forEach(({ target, isIntersecting }) => {
          // Replay only after the entire card has left the viewport.
          if (isIntersecting) target.classList.add('sp2-card-enter');
          else target.classList.remove('sp2-card-enter');
        });
      }, { threshold: 0 });
      cards.forEach(el => observer.observe(el));
    }
    setup();
    motion.addEventListener?.('change', setup);
    return () => { observer?.disconnect(); motion.removeEventListener?.('change', setup); };
  }, [visible, loading, loadError]);

  // Scroll effects use requestAnimationFrame, not React state on every scroll.
  useEffect(() => {
    const page = root.current;
    const banner = hero.current;
    if (!page || !banner) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let navBottom = -1;
    // Find the site navigation outside this page, including fixed wrappers.
    const navCandidates = new Set();
    document.querySelectorAll('header, nav, [role="banner"]').forEach(node => {
      if (page.contains(node)) return;
      for (let el = node; el && el !== document.body && !el.contains(page); el = el.parentElement) {
        navCandidates.add(el);
      }
    });
    function measureNav() {
      let bottom = 0;
      for (const el of navCandidates) {
        const style = window.getComputedStyle(el);
        if (style.position !== 'fixed' && style.position !== 'sticky') continue;
        const r = el.getBoundingClientRect();
        if (r.width >= window.innerWidth * 0.55 && r.top <= 8 && r.bottom > 0 && r.height < window.innerHeight * 0.45 && style.visibility !== 'hidden' && style.display !== 'none') {
          bottom = Math.max(bottom, r.bottom);
        }
      }
      // A non-sticky menu scrolls away: the toolbar may then reach viewport top.
      const next = Math.ceil(bottom);
      if (next !== navBottom) {
        navBottom = next;
        page.style.setProperty('--sp2-nav-bottom', `${next}px`);
      }
    }
    function update() {
      frame = 0;
      measureNav();
      const toolbar = filters.current;
      if (toolbar) {
        const sticky = window.getComputedStyle(toolbar).position === 'sticky';
        const stuck = sticky && Math.abs(toolbar.getBoundingClientRect().top - navBottom) <= 2;
        const value = stuck ? 'true' : 'false';
        if (toolbar.dataset.stuck !== value) toolbar.dataset.stuck = value;
      }
      const rect = page.getBoundingClientRect();
      page.style.setProperty('--sp2-progress', String(Math.max(0, Math.min(1, -rect.top / Math.max(1, rect.height - window.innerHeight)))));
      const top = banner.getBoundingClientRect().top;
      banner.style.setProperty('--sp2-shift', motion.matches ? '0px' : `${Math.max(0, Math.min(65, -top * 0.14))}px`);
    }
    function schedule() { if (!frame) frame = requestAnimationFrame(update); }
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    motion.addEventListener?.('change', schedule);
    const observer = 'ResizeObserver' in window ? new ResizeObserver(schedule) : null;
    observer?.observe(page);
    navCandidates.forEach(el => observer?.observe(el));
    return () => { cancelAnimationFrame(frame); observer?.disconnect(); window.removeEventListener('scroll', schedule); window.removeEventListener('resize', schedule); motion.removeEventListener?.('change', schedule); };
  }, []);

  return (
    <main ref={root} className="sp2-page">
      <div className="sp2-progress" aria-hidden="true" />
      <section className="sp2-hero" ref={hero}>
        <div className="sp2-hero-grid sp2-shell">
          <div className="sp2-hero-copy">
            <p className="sp2-kicker"><span /> SCENTIFY / THE COLLECTION</p>
            <h1><span className="sp2-title-mask"><span>Discover your</span></span><span className="sp2-title-mask"><em>signature.</em></span></h1>
            <p className="sp2-hero-subtitle">Bộ sưu tập nước hoa</p>
            <p className="sp2-hero-text">Từ những nốt hương đầu tiên đến dấu ấn cuối cùng. Khám phá mùi hương kể câu chuyện của riêng bạn.</p>
            <button type="button" className="sp2-explore" onClick={jumpToCollection}>Khám phá bộ sưu tập <span aria-hidden="true">↓</span></button>
          </div>
          <div className="sp2-stage">
            <div className="sp2-orbit" aria-hidden="true" />
            <span className="sp2-stage-label">THE ART OF FRAGRANCE</span>
            {featured.length ? <div className={`sp2-featured sp2-featured-${featured.length}`}>
              {featured.map((product, i) => <Link to={`/products/${product.id}`} key={product.id} className={`sp2-feature sp2-feature-${i}`} aria-label={`Xem ${product.name}`}>
                <div className="sp2-feature-photo"><ProductImage product={product} eager /></div>
                <div className="sp2-feature-caption"><span>{product.brand}</span><span aria-hidden="true">↗</span></div>
              </Link>)}
            </div> : <div className="sp2-stage-empty"><span>SCENTIFY</span><em>The Fragrance Edit</em><small>{loading ? 'Đang chuẩn bị bộ sưu tập…' : 'Khám phá danh mục nước hoa'}</small></div>}
            <div className="sp2-stage-foot"><span>FRAGRANCE / IDENTITY</span><span>{!loading && !loadError ? `${catalog.length} SẢN PHẨM` : 'SCENTIFY BOUTIQUE'}</span></div>
          </div>
        </div>
      </section>
      {brands.length > 0 && <div className="sp2-marquee" data-paused={paused ? 'true' : 'false'}>
        <div className="sp2-marquee-window" aria-hidden="true"><div className="sp2-track">{[0, 1].map(copy => <div className="sp2-track-set" key={copy}>{brands.map(brand => <span key={brand}>{brand}<b>✦</b></span>)}</div>)}</div></div>
        <button type="button" className="sp2-pause" onClick={() => setPaused(v => !v)} aria-label={paused ? 'Tiếp tục dòng thương hiệu' : 'Tạm dừng dòng thương hiệu'}>{paused ? '▶' : 'Ⅱ'}</button>
      </div>}
      <section ref={collection} className="sp2-catalog sp2-shell" aria-labelledby="sp2-collection-title">
        <header className="sp2-catalog-head"><div><p className="sp2-kicker"><span /> THE FRAGRANCE EDIT</p><h2 id="sp2-collection-title">Tìm mùi hương <em>của bạn.</em></h2></div><p>Chọn theo phong cách, nhóm hương và ngân sách. Mỗi lựa chọn là một dấu ấn riêng.</p></header>
        <div className="sp2-filters" ref={filters}>
          <div className="sp2-filter-top"><span className="sp2-filter-label">Giới tính</span><div className="sp2-genders" role="group" aria-label="Lọc giới tính">{genders.map(([value, label]) => <button key={value} type="button" aria-pressed={gender === value} onClick={() => change(setGender, value)}>{label}</button>)}</div></div>
          <div className="sp2-filter-fields">
            <label className="sp2-field"><span>Tìm nước hoa</span><div className="sp2-search"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg><input type="search" placeholder="Tên, thương hiệu, mùi hương..." value={search} onChange={e => change(setSearch, e.target.value)} /></div></label>
            <FilterSelect label="Nhóm hương" options={scents} value={scent} onChange={v => change(setScent, v)} />
            <FilterSelect label="Khoảng giá" options={prices} value={priceRange} onChange={v => change(setPriceRange, v)} />
          </div>
        </div>
        <div className="sp2-results"><p role="status">{loading ? 'Đang tải bộ sưu tập…' : loadError ? 'Chưa thể tải sản phẩm' : <>Hiển thị <strong>{visible.length}</strong> / {products.length} sản phẩm</>}</p><div className="sp2-result-actions">{(hasFilters || sort !== 'default') && <button className="sp2-reset" type="button" onClick={resetFilters}>Xóa bộ lọc <span aria-hidden="true">×</span></button>}<select aria-label="Sắp xếp sản phẩm" value={sort} onChange={e => change(setSort, e.target.value)}>{sorts.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></div></div>
        {loading ? <div className="sp2-grid" aria-hidden="true">{Array.from({ length: 8 }, (_, i) => <div className="sp2-skeleton" key={i}><div/><span/><span/><span/></div>)}</div> : loadError ? <div className="sp2-empty" role="alert"><h3>Không thể tải bộ sưu tập</h3><p>{loadError}</p><button type="button" onClick={() => setRetry(n => n + 1)}>Thử lại ↻</button></div> : !products.length ? <div className="sp2-empty"><h3>Không tìm thấy sản phẩm</h3><p>Thử từ khóa khác hoặc điều chỉnh bộ lọc.</p><button type="button" onClick={resetFilters}>Xóa bộ lọc</button></div> : <>
          <div className="sp2-grid" ref={grid}>{visible.map((product, index) => <ProductCard key={product.id} product={product} index={index} onAdd={handleAddToCart} summary={reviewSummaries[String(product.id)]} />)}</div>
          <div className="sp2-load-more"><p>Đã hiển thị {visible.length} / {products.length} sản phẩm</p><div className="sp2-load-track"><div style={{ width: `${visible.length / products.length * 100}%` }} /></div>{visible.length < products.length ? <button type="button" onClick={() => setLimit(n => n + PAGE_SIZE)}>Xem thêm nước hoa <span aria-hidden="true">↓</span></button> : <span className="sp2-end">Bạn đã xem hết danh sách.</span>}</div>
        </>}
      </section>
      <section className="sp2-cta"><div className="sp2-shell sp2-cta-inner"><div><p className="sp2-kicker"><span /> PERSONAL FRAGRANCE / AI</p><h2>Chưa tìm được <em>đúng gu?</em></h2><p>Chia sẻ sở thích của bạn cùng trợ lý AI Scentify.</p></div><Link to="/ai-finder" className="sp2-explore">Tư vấn cùng AI <span aria-hidden="true">↗</span></Link></div></section>
      {message && <div className="sp2-toast" role="status"><div><strong>Giỏ hàng</strong><p>{message.text}</p><Link to="/cart">Xem giỏ hàng ↗</Link></div><button type="button" aria-label="Đóng thông báo" onClick={() => setMessage(null)}>×</button></div>}
    </main>
  );
}
