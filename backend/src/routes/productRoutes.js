import { Router } from 'express';
import { getProducts, getProductById } from '../controllers/productController.js';

const router = Router();
router.get('/', getProducts);
router.get('/:id', getProductById);

// Chưa mở API tạo/sửa/xóa công khai. Admin CRUD sẽ bổ sung ở Giai đoạn 4.
export default router;
