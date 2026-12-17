import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { getAiOptions, getAiRecommendations } from '../controllers/aiController.js';
import { postAiChat } from '../controllers/aiChatController.js';

const router = Router();

// Giữ nguyên API GĐ6 cũ.
router.get('/options', getAiOptions);
router.post('/recommendations', getAiRecommendations);

// AI tạo sinh có thể phát sinh chi phí: hạn chế spam ở endpoint công khai.
const aiChatLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Bạn nhắn hơi nhanh rồi 😅 Thử lại sau ít phút nha!' },
});
router.post('/chat', aiChatLimiter, postAiChat);

export default router;
