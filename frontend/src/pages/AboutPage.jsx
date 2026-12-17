import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import './AboutPage.css';

const chapters = [
  { no: '01', tag: 'THE SCENT', title: 'Mùi hương là một ngôn ngữ.', text: 'Có những điều không cần nói thành lời. Một mùi hương có thể gợi lại ký ức, thể hiện cá tính và khiến một khoảnh khắc trở nên đáng nhớ.', image: '09-mfk-baccarat-rouge-540-edp-70.png', name: 'Baccarat Rouge 540', note: 'Ấm áp · Dấu ấn', tone: 'amber' },
  { no: '02', tag: 'THE INDIVIDUAL', title: 'Không có một chuẩn mực cho mọi người.', text: 'Scentify hướng đến trải nghiệm lựa chọn theo sở thích của từng người: từ nhóm hương, phong cách đến ngân sách và dịp sử dụng.', image: '03-ysl-libre-edp-90.png', name: 'YSL Libre', note: 'Thanh lịch · Tự do', tone: 'gold' },
  { no: '03', tag: 'THE INTELLIGENCE', title: 'Cảm xúc gặp gỡ công nghệ.', text: 'Trợ lý AI giúp bạn thu hẹp lựa chọn, giải thích đặc điểm mùi hương và tìm sản phẩm phù hợp trong danh mục Scentify. Quyết định cuối cùng vẫn thuộc về bạn.', image: '01-dior-sauvage-edp-100.png', name: 'Dior Sauvage', note: 'Tươi mát · Cá tính', tone: 'blue' },
];
const values = [
  ['01', 'Khám phá theo cách của bạn', 'Tìm kiếm và lựa chọn nước hoa theo sở thích, nhóm hương và ngân sách.'],
  ['02', 'Tư vấn có chiều sâu', 'Trao đổi với AI về phong cách, dịp sử dụng và những mùi hương bạn yêu thích.'],
  ['03', 'Mua sắm liền mạch', 'Từ danh sách yêu thích đến đặt hàng, thanh toán và theo dõi đơn trên cùng một website.'],
];

function Photo({ file, name, className = '', eager = false }) {
  const [failed, setFailed] = useState(false);
  return <div className={`s2-photo ${className}`}>
    {!failed ? <img src={`/products/${file}`} alt={name} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setFailed(true)} /> : <div className="s2-photo-fallback"><span>SCENTIFY</span><strong>{name}</strong></div>}
  </div>;
}

export default function AboutPage() {
  const root = useRef(null);
  const hero = useRef(null);
  const story = useRef(null);
  const [active, setActive] = useState(0);
  useEffect(() => {
    const page = root.current;
    if (!page) return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const blocks = [...page.querySelectorAll('[data-s2-reveal]')];
    const steps = [...page.querySelectorAll('[data-s2-chapter]')];
    let observer, frame = 0, previous = -1;
    function update() {
      frame = 0;
      const rect = page.getBoundingClientRect();
      const range = Math.max(1, rect.height - window.innerHeight);
      page.style.setProperty('--s2-progress', Math.min(1, Math.max(0, -rect.top / range)));
      if (!motion.matches && hero.current) {
        const h = hero.current.getBoundingClientRect();
        hero.current.style.setProperty('--s2-shift', `${Math.max(0, Math.min(100, -h.top * .16))}px`);
      }
      let index = 0;
      steps.forEach((step, i) => { if (step.getBoundingClientRect().top <= window.innerHeight * .56) index = i; });
      if (index !== previous) { previous = index; setActive(index); }
    }
    function schedule() { if (!frame) frame = requestAnimationFrame(update); }
    function setup() {
      observer?.disconnect();
      page.removeAttribute('data-s2-motion');
      hero.current?.style.removeProperty('--s2-shift');
      blocks.forEach(el => el.classList.remove('s2-in'));
      if (!motion.matches && 'IntersectionObserver' in window) {
        observer = new IntersectionObserver(entries => {
          entries.forEach(({ target, isIntersecting }) => target.classList.toggle('s2-in', isIntersecting));
        }, { threshold: 0.04 });
        blocks.forEach(el => {
          const b = el.getBoundingClientRect();
          if (b.top < window.innerHeight && b.bottom > 0) el.classList.add('s2-in');
          observer.observe(el);
        });
        page.dataset.s2Motion = 'on';
      }
      schedule();
    }
    setup();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    motion.addEventListener?.('change', setup);
    return () => {
      observer?.disconnect(); cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule); window.removeEventListener('resize', schedule);
      motion.removeEventListener?.('change', setup); page.removeAttribute('data-s2-motion');
    };
  }, []);

  return (
    <main className="s2-about" ref={root}>
      <div className="s2-progress" aria-hidden="true" />
      <section className="s2-hero" ref={hero}>
        <div className="s2-hero-inner">
          <div className="s2-hero-copy">
            <p className="s2-eyebrow s2-enter" style={{'--s2-delay':'0ms'}}><span/> SCENTIFY / THE ART OF FRAGRANCE</p>
            <h1><span className="s2-mask"><span>Beyond</span></span><span className="s2-mask"><em>the scent.</em></span></h1>
            <p className="s2-intro s2-enter" style={{'--s2-delay':'300ms'}}>Mùi hương không chỉ để người khác nhớ đến bạn. Đó còn là cách bạn nhớ về chính mình.</p>
            <div className="s2-actions s2-enter" style={{'--s2-delay':'450ms'}}>
              <Link className="s2-button s2-light" to="/products">Khám phá bộ sưu tập <span aria-hidden="true">↗</span></Link>
              <button type="button" className="s2-scroll-button" onClick={() => story.current?.scrollIntoView({behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block:'start'})}>Câu chuyện của chúng tôi <span aria-hidden="true">↓</span></button>
            </div>
          </div>
          <div className="s2-hero-art">
            <div className="s2-orbit" aria-hidden="true" />
            <span className="s2-vertical" aria-hidden="true">FRAGRANCE / IDENTITY / EMOTION</span>
            <div className="s2-hero-image"><Photo file="09-mfk-baccarat-rouge-540-edp-70.png" name="Baccarat Rouge 540" eager /></div>
            <div className="s2-hero-small"><Photo file="03-ysl-libre-edp-90.png" name="YSL Libre" eager /></div>
            <div className="s2-art-caption"><span>THE FRAGRANCE EDIT</span><span>01 — 03</span></div>
          </div>
        </div>
        <div className="s2-hero-foot"><span>VIỆT NAM / SCENTIFY BOUTIQUE</span><span>CUỘN ĐỂ KHÁM PHÁ <b aria-hidden="true">↓</b></span></div>
      </section>

      <div className="s2-marquee" aria-hidden="true"><div className="s2-track">{[0,1].map(i => <span key={i}>SCENTIFY ✳ THE ART OF SCENT ✳ FIND YOUR SIGNATURE ✳&nbsp;</span>)}</div></div>

      <section className="s2-story s2-shell" ref={story}>
        <header className="s2-section-head" data-s2-reveal>
          <p className="s2-eyebrow"><span/> 01 / OUR STORY</p>
          <h2>Hương thơm.<br/><em>Bản sắc. Cảm xúc.</em></h2>
          <p>Chúng tôi xây dựng Scentify như một không gian kết nối nghệ thuật mùi hương với trải nghiệm mua sắm thông minh.</p>
        </header>
        <div className="s2-story-grid">
          <div className="s2-stage" aria-hidden="true">
            {chapters.map((c,i) => <div className={`s2-stage-frame s2-${c.tone} ${active===i?'s2-current':''}`} key={c.no}>
              <span className="s2-ghost-number">{c.no}</span>
              <Photo file={c.image} name={c.name} className="s2-stage-photo" />
              <div className="s2-stage-caption"><span>{c.name}</span><span>{c.note}</span></div>
            </div>)}
            <div className="s2-stage-count">{chapters.map((c,i) => <span key={c.no} className={active===i?'s2-selected':''}/>)}</div>
          </div>
          <div className="s2-chapters">
            {chapters.map(c => <article className="s2-chapter" data-s2-chapter key={c.no}>
              <div data-s2-reveal><p className="s2-eyebrow"><span/> {c.no} / {c.tag}</p><h3>{c.title}</h3><p>{c.text}</p></div>
              <Photo file={c.image} name={c.name} className="s2-mobile-photo" />
            </article>)}
          </div>
        </div>
      </section>

      <section className="s2-manifesto">
        <div className="s2-shell s2-manifesto-grid">
          <div className="s2-quote" data-s2-reveal><p className="s2-eyebrow"><span/> 02 / OUR PHILOSOPHY</p><h2>Không chỉ là<br/>nước hoa.<br/><em>Là chính bạn.</em></h2><p>We believe every scent tells a story.</p></div>
          <div className="s2-value-list">{values.map(([n,title,text],i) => <article className="s2-value" data-s2-reveal style={{'--s2-delay':`${i*70}ms`}} key={n}><span>{n}</span><div><h3>{title}</h3><p>{text}</p></div><span aria-hidden="true">↗</span></article>)}</div>
        </div>
      </section>

      <section className="s2-gallery s2-shell">
        <header className="s2-gallery-head" data-s2-reveal><div><p className="s2-eyebrow"><span/> 03 / THE SCENTIFY EDIT</p><h2>Những sắc thái <em>riêng.</em></h2></div><Link className="s2-text-link" to="/products">Xem tất cả sản phẩm ↗</Link></header>
        <div className="s2-gallery-grid">{[
          ['01-dior-sauvage-edp-100.png','Dior Sauvage','THE FRESH EDIT'],
          ['05-gucci-bloom-edp-100.png','Gucci Bloom','THE FLORAL EDIT'],
          ['03-ysl-libre-edp-90.png','YSL Libre','THE SIGNATURE EDIT'],
        ].map(([file,name,tag],i) => <Link to="/products" className="s2-gallery-item" data-s2-reveal style={{'--s2-delay':`${i*100}ms`}} key={file}><Photo file={file} name={name}/><div><span>{tag}</span><span aria-hidden="true">↗</span></div><h3>{name}</h3></Link>)}</div>
      </section>

      <section className="s2-final"><div className="s2-shell" data-s2-reveal><p className="s2-eyebrow"><span/> YOUR NEXT CHAPTER</p><h2>Find your scent.<br/><em>Define your story.</em></h2><p>Bắt đầu hành trình tìm dấu ấn mùi hương của riêng bạn cùng Scentify.</p><div className="s2-actions"><Link className="s2-button s2-light" to="/products">Khám phá nước hoa ↗</Link><Link className="s2-button s2-outline" to="/ai-finder">Tư vấn cùng AI ✳</Link></div></div><span className="s2-watermark" aria-hidden="true">SCENTIFY</span></section>
    </main>
  );
}
