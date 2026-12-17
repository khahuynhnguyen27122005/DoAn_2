import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.js';
import {
  listAdminProducts, createAdminProduct, updateAdminProduct,
} from '../controllers/adminProductController.js';

const router = Router();
router.use(protect);
router.use(authorize('admin'));
router.get('/', listAdminProducts);
router.post('/', createAdminProduct);
router.patch('/:id', updateAdminProduct);

export default router;
