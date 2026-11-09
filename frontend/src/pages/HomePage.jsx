import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import Reveal from '../components/motion/Reveal';
import Parallax from '../components/motion/Parallax';
import ScrollProgress from '../components/motion/ScrollProgress';

const wrap = 'mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8';

const families = [
  { name: 'Tươi mát', bg: 'bg-[#e4ebe3]' },
  { name: 'Cam chanh', bg: 'bg-[#f1e6c8]' },
  { name: 'Hương hoa', bg: 'bg-[#f0dcd6]' },
  { name: 'Gỗ ấm', bg: 'bg-[#e5d5c0]' },
  { name: 'Ngọt ngào', bg: 'bg-[#ecd9c4]' },
  { name: 'Phương Đông', bg: 'bg-[#e3d7e0]' },
];

const marqueeWords = ['Tươi mát', 'Hương hoa', 'Gỗ ấm', 'Cam chanh', 'Phương Đông', 'Ngọt ngào'];

const steps = [
  { n: '01', t: 'Chia sẻ phong cách', d: 'Cho chúng tôi biết giới tính, ngân sách, dịp sử dụng và nhóm hương bạn thích.' },
  { n: '02', t: 'Lọc từ kho thật', d: 'Hệ thống chỉ chọn trong những sản phẩm đang có tại cửa hàng.' },
  { n: '03', t: 'Nhận gợi ý có lý do', d: 'Mỗi gợi ý kèm giải thích vì sao phù hợp với bạn.' },
];

function Bottle({ className = '', tone = '#fffdf9' }) {
  return (
    <svg viewBox="0 0 140 250" className={className} aria-hidden="true">
      <rect x="52" y="4" width="36" height="34" rx="5" fill="#2a2623" />
      <rect x="62" y="38" width="16" height="14" fill="#b08d4f" />
      <rect x="14" y="52" width="112" height="190" rx="14" fill={tone} stroke="#b08d4f" strokeWidth="1.5" />
      <rect x="38" y="112" width="64" height="56" rx="2" fill="#ece2d3" stroke="#d9c9b0" />
    </svg>
  );
}

export default function HomePage() {
  return (
    <>
      <ScrollProgress />

      {/* ===== HERO ===== */}
      <section className="relative overflow-hidden bg-linear-to-b from-[#fbf8f3] to-[#f5efe6] pb-24 pt-32 sm:pt-40">
        <div className={`${wrap} grid items-center gap-12 lg:grid-cols-2`}>
          <div>
            <Reveal>
              <p className="text-xs font-medium uppercase tracking-[0.26em] text-[#85652c]">
                Scentify · Perfume boutique
              </p>
            </Reveal>
            <Reveal delay={120}>
              <h1 className="mt-5 font-serif text-5xl font-semibold leading-[1.02] text-[#1b1816] sm:text-6xl lg:text-7xl">
                Find your scent.
                <span className="block italic font-medium text-[#6b4f3a]">Define your style.</span>
              </h1>
            </Reveal>
            <Reveal delay={240}>
              <p className="mt-6 max-w-md text-base leading-relaxed text-[#5d554e]">
                Khám phá nước hoa phù hợp với phong cách, ngân sách và những dịp quan trọng của bạn.
              </p>
            </Reveal>
            <Reveal delay={360}>
              <div className="mt-9 flex flex-col gap-3 sm:flex-row">
                <Link
                  to="/products"
                  className="group inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-[#1b1816] px-8 text-sm font-medium text-[#fbf8f3] transition hover:bg-[#2a2623]"
                >
                  Khám phá nước hoa
                  <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" />
                </Link>
                <Link
                  to="/ai-finder"
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-full border border-[#1b1816] px-8 text-sm font-medium text-[#1b1816] transition hover:bg-[#1b1816] hover:text-[#fbf8f3]"
                >
                  <Sparkles size={16} /> Hỏi AI tư vấn
                </Link>
              </div>
            </Reveal>
          </div>

          {/* 3 chai trôi với tốc độ khác nhau */}
          <Reveal delay={200} className="relative mx-auto aspect-[5/4] w-full max-w-xl">
            <div className="absolute inset-0 rounded-t-[999px] rounded-b-3xl bg-[#ece2d3]" />
            <Parallax speed={-0.06} className="absolute bottom-[10%] left-[14%] w-[22%]">
              <Bottle className="floaty" />
            </Parallax>
            <Parallax speed={-0.12} className="absolute bottom-[8%] left-[36%] w-[30%]">
              <Bottle className="floaty [animation-delay:-2s]" tone="#fbf8f3" />
            </Parallax>
            <Parallax speed={-0.03} className="absolute bottom-[10%] right-[12%] w-[20%]">
              <Bottle className="floaty [animation-delay:-4s]" />
            </Parallax>
          </Reveal>
        </div>
      </section>

      {/* ===== DẢI CHỮ CHẠY NGANG ===== */}
      <section
        aria-label="Các nhóm hương"
        className="marquee overflow-hidden border-y border-[#ece2d3] bg-[#fbf8f3] py-6"
      >
        <div className="marquee-track flex w-max gap-12 whitespace-nowrap">
          {[...marqueeWords, ...marqueeWords, ...marqueeWords, ...marqueeWords].map((w, i) => (
            <span key={i} className="flex items-center gap-12 font-serif text-3xl italic text-[#6b4f3a]">
              {w}
              <span aria-hidden="true" className="text-[#b08d4f]">✦</span>
            </span>
          ))}
        </div>
      </section>

      {/* ===== NHÓM HƯƠNG ===== */}
      <section className="bg-[#f5efe6] py-24">
        <div className={wrap}>
          <Reveal>
            <p className="text-xs font-medium uppercase tracking-[0.26em] text-[#85652c]">Nhóm hương</p>
          </Reveal>
          <Reveal delay={100}>
            <h2 className="mt-3 font-serif text-4xl font-semibold text-[#1b1816] sm:text-5xl">
              Khám phá theo mùi hương
            </h2>
          </Reveal>
          <div className="line-grow mt-6 h-px w-24 bg-[#b08d4f]" />
          <div className="mt-12 grid grid-cols-2 gap-4 md:grid-cols-3">
            {families.map((f, i) => (
              <Reveal key={f.name} delay={i * 80}>
                <Link
                  to="/products"
                  className={`${f.bg} group flex aspect-[4/3] flex-col justify-end rounded-3xl p-5 transition duration-500 hover:-translate-y-1.5 hover:shadow-[0_18px_40px_-18px_rgba(42,38,35,0.35)]`}
                >
                  <span className="font-serif text-2xl text-[#1b1816] sm:text-3xl">{f.name}</span>
                  <span className="mt-1 inline-flex items-center gap-1 text-sm text-[#5d554e]">
                    Xem sản phẩm
                    <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
                  </span>
                </Link>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ===== SẢN PHẨM ĐƯỢC YÊU THÍCH (chưa có dữ liệu thật) ===== */}
      <section className="py-24">
        <div className={wrap}>
          <Reveal>
            <h2 className="font-serif text-4xl font-semibold text-[#1b1816] sm:text-5xl">Được yêu thích</h2>
          </Reveal>
          <div className="mt-12 grid grid-cols-2 gap-x-4 gap-y-10 lg:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <Reveal key={i} delay={i * 100}>
                <article className="group">
                  <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-2xl bg-[#ece2d3]">
                    <Bottle className="w-[36%] transition duration-700 group-hover:-translate-y-2 group-hover:scale-110" />
                  </div>
                  <p className="mt-4 text-[11px] uppercase tracking-[0.12em] text-[#5d554e]">Thương hiệu</p>
                  <h3 className="mt-1 font-serif text-xl text-[#1b1816] sm:text-2xl">Tên nước hoa</h3>
                  <p className="mt-1 text-sm font-semibold">0.000.000đ</p>
                </article>
              </Reveal>
            ))}
          </div>
          <p className="mt-8 text-sm text-[#5d554e]">
            Dữ liệu sản phẩm sẽ lấy từ cơ sở dữ liệu ở Giai đoạn 3.2.
          </p>
        </div>
      </section>

      {/* ===== AI FINDER (nền tối) ===== */}
      <section className="bg-[#1b1816] py-24 text-[#fbf8f3]">
        <div className={`${wrap} grid gap-14 lg:grid-cols-2`}>
          <div>
            <Reveal>
              <p className="text-xs font-medium uppercase tracking-[0.26em] text-[#d4b27a]">
                AI Fragrance Finder
              </p>
            </Reveal>
            <Reveal delay={100}>
              <h2 className="mt-4 font-serif text-4xl font-semibold leading-tight sm:text-5xl">
                Kể cho chúng tôi nghe về phong cách của bạn
              </h2>
            </Reveal>
            <Reveal delay={200}>
              <Link
                to="/ai-finder"
                className="mt-8 inline-flex min-h-12 items-center gap-2 rounded-full bg-[#fbf8f3] px-8 text-sm font-medium text-[#1b1816] transition hover:bg-[#d4b27a]"
              >
                Bắt đầu trò chuyện <ArrowRight size={16} />
              </Link>
            </Reveal>
          </div>
          <ol className="space-y-6">
            {steps.map((s, i) => (
              <Reveal as="li" key={s.n} delay={i * 140} className="flex gap-5 border-t border-white/15 pt-6">
                <span className="font-serif text-4xl text-[#d4b27a]">{s.n}</span>
                <div>
                  <h3 className="font-serif text-2xl">{s.t}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-[#d9cfc2]">{s.d}</p>
                </div>
              </Reveal>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}