import { useEffect, useState } from 'react';
import api from './services/api';

export default function App() {
  const [health, setHealth] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/health')
      .then((res) => setHealth(res.data))
      .catch(() => setError('Không kết nối được backend'));
  }, []);

  return (
    <div className="min-h-screen bg-stone-50 flex flex-col items-center justify-center gap-3">
      <h1 className="text-4xl font-serif tracking-wide text-stone-900">Scentify</h1>
      <p className="text-stone-500">Find your scent. Define your style.</p>
      {error && <p className="text-red-600">{error}</p>}
      {health && (
        <p className="text-green-700">
          Backend: {health.status} / DB: {health.database}
        </p>
      )}
    </div>
  );
}
