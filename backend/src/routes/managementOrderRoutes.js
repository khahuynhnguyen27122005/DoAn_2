import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.js';
import {
  listManagementOrders,
  changeManagementOrderStatus,
  confirmCollectedCOD,
  confirmBankTransfer,
} from '../controllers/managementOrderController.js';

const router = Router();

// Bảo vệ dữ liệu khách hàng, chỉ Admin và Staff được xử lý đơn.
router.use(protect);
router.use(authorize('admin', 'staff'));

router.get('/', listManagementOrders);
router.patch('/:id/status', changeManagementOrderStatus);
router.patch('/:id/collect-cod', confirmCollectedCOD);
router.patch('/:id/confirm-transfer', confirmBankTransfer);

export default router;
