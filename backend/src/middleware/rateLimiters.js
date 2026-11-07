import rateLimit from 'express-rate-limit';

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 phút
  limit: 20,                // tối đa 20 lần mỗi IP
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Thử quá nhiều lần, vui lòng quay lại sau 15 phút' },
});