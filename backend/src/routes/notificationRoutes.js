import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import { listNotifications, readNotification, readAllNotifications } from '../controllers/notificationController.js';
const router = Router();
router.use(protect, (req, res, next) => {
  if (!req.user?._id || req.user.role !== 'customer') return res.status(403).json({ message: 'Chỉ khách hàng được sử dụng thông báo này.' });
  next();
});
router.get('/', listNotifications);
router.patch('/read-all', readAllNotifications);
router.patch('/:id/read', readNotification);
export default router;
