import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <section className="mx-auto flex min-h-[70vh] max-w-3xl flex-col items-center justify-center px-4 pt-24 text-center">
      <p className="font-serif text-8xl font-semibold text-[#b08d4f]">404</p>
      <h1 className="mt-2 font-serif text-4xl font-semibold text-[#1b1816]">Không tìm thấy trang</h1>
      <Link
        to="/"
        className="mt-8 inline-flex min-h-12 items-center rounded-full bg-[#1b1816] px-8 text-sm font-medium text-[#fbf8f3] transition hover:bg-[#2a2623]"
      >
        Về trang chủ
      </Link>
    </section>
  );
}