import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { protect, authorize } from '../middleware/auth.js';
import { createOrder, getGuestOrder, listMyOrders, cancelMyOrder } from '../controllers/orderController.js';

const router = Router();
const orderLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Bạn thao tác quá nhiều lần. Vui lòng thử lại sau.' },
});

// Đặt các route cụ thể trước /:id.
router.get('/mine', protect, authorize('customer'), listMyOrders);
router.post('/account', protect, authorize('customer'), orderLimiter, createOrder);
router.patch('/:id/cancel', protect, authorize('customer'), orderLimiter, cancelMyOrder);

// Tương thích client cũ, nhưng KHÔNG cho tạo đơn vãng lai nữa.
router.post('/', protect, authorize('customer'), orderLimiter, createOrder);
// Chỉ giữ tra cứu bằng token đối với đơn vãng lai đã tạo trước đây.
router.get('/:id', orderLimiter, getGuestOrder);

export default router;
