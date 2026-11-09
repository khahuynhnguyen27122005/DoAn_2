import { Link } from 'react-router-dom';

export default function ComingSoonPage({ title }) {
  return (
    <section className="mx-auto flex min-h-[70vh] max-w-3xl flex-col items-center justify-center px-4 pt-24 text-center">
      <p className="text-xs font-medium uppercase tracking-[0.26em] text-[#85652c]">Sắp ra mắt</p>
      <h1 className="mt-4 font-serif text-5xl font-semibold text-[#1b1816]">{title}</h1>
      <p className="mt-4 text-[#5d554e]">Trang này đang được xây dựng ở các giai đoạn tiếp theo.</p>
      <Link to="/" className="mt-8 inline-flex min-h-12 items-center rounded-full bg-[#1b1816] px-8 text-sm font-medium text-[#fbf8f3] transition hover:bg-[#2a2623]">
        Về trang chủ
      </Link>
    </section>
  );
}