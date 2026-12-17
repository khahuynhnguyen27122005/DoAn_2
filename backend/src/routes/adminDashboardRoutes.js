
import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.js';
import { getDashboardOverview } from '../controllers/adminDashboardController.js';

const router = Router();

// Yêu cầu đăng nhập và có quyền Admin
router.use(protect);
router.use(authorize('admin'));

// API Dashboard
router.get('/overview', getDashboardOverview);

export default router;
