// import { useEffect, useState } from 'react';
// import api from './services/api';

// export default function App() {
//   const [health, setHealth] = useState(null);
//   const [error, setError] = useState('');

//   useEffect(() => {
//     api.get('/health')
//       .then((res) => setHealth(res.data))
//       .catch(() => setError('Không kết nối được backend'));
//   }, []);

//   return (
//     <div className="min-h-screen bg-stone-50 flex flex-col items-center justify-center gap-3">
//       <h1 className="text-4xl font-serif tracking-wide text-stone-900">Scentify</h1>
//       <p className="text-stone-500">Find your scent. Define your style.</p>
//       {error && <p className="text-red-600">{error}</p>}
//       {health && (
//         <p className="text-green-700">
//           Backend: {health.status} / DB: {health.database}
//         </p>
//       )}
//     </div>
//   );
// }
import { Routes, Route } from 'react-router-dom';
import Layout from './components/layout/Layout';
import HomePage from './pages/HomePage';
import ComingSoonPage from './pages/ComingSoonPage';
import NotFoundPage from './pages/NotFoundPage';

// Các trang chưa làm: tạm dùng trang "Sắp ra mắt"
const PLACEHOLDERS = [
  { path: '/products', title: 'Nước hoa' },
  { path: '/ai-finder', title: 'AI tư vấn' },
  { path: '/about', title: 'Về chúng tôi' },
  { path: '/favorites', title: 'Yêu thích' },
  { path: '/cart', title: 'Giỏ hàng' },
  { path: '/login', title: 'Đăng nhập' },
];

export default function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        {PLACEHOLDERS.map((p) => (
          <Route key={p.path} path={p.path} element={<ComingSoonPage title={p.title} />} />
        ))}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Layout>
  );
}
