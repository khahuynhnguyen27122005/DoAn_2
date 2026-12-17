import api from './api';
export async function getMyReviews() { return (await api.get('/reviews/mine', { withCredentials: true })).data.reviews; }
export async function submitReview(payload) { return (await api.post('/reviews', payload, { withCredentials: true })).data.review; }
export async function getProductReviews(id, page = 1, rating = 0) { return (await api.get(`/reviews/product/${encodeURIComponent(id)}`, { params: { page, rating } })).data; }
export async function getReviewSummaries(ids) {
  const unique = [...new Set(ids.filter(Boolean).map(String))];
  const chunks = [];
  for (let i = 0; i < unique.length; i += 100) chunks.push(unique.slice(i, i + 100));
  const results = await Promise.all(chunks.map(async chunk => (await api.get('/reviews/summary', { params: { ids: chunk.join(',') } })).data.summaries));
  return Object.assign({}, ...results);
}
