import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { getAdminReport } from '../controllers/adminReportController.js';

const router = Router();

// Chỉ Admin xem báo cáo, không công khai thông tin kinh doanh cho Staff/Customer.
router.use(protect);
router.use(authorize('admin'));
router.get('/', getAdminReport);

export default router;
