import api from './api';

// GIỮ NGUYÊN các hàm API cũ để không ảnh hưởng phần gợi ý đang dùng.
export async function getAiOptions() {
  const { data } = await api.get('/ai/options');
  return data;
}

export async function getAiRecommendations(preferences) {
  const { data } = await api.post('/ai/recommendations', preferences);
  return data;
}

// MỚI: AI hội thoại tạo sinh qua Backend, tuyệt đối không gọi Gemini từ FE.
export async function sendAiChat(payload) {
  // Ghi đè timeout Axios mặc định (có thể chỉ 10 giây).
  // Backend tự chuyển sang gợi ý nhanh sau khoảng 14 giây nếu Gemini chậm.
  const { data } = await api.post('/ai/chat', payload, { timeout: 35000 });
  return data;
}
