import { Router } from 'express';
import { protect } from '../middleware/auth.js';
import {
  listFavorites,
  addFavorite,
  deleteFavorite,
  importFavorites,
  clearFavorites,
} from '../controllers/favoriteController.js';

const router = Router();

// Mọi API favorites đều yêu cầu JWT cookie hợp lệ.
// KHÔNG nhận userId từ URL/body: luôn sử dụng req.user từ protect.
router.use(protect);

router.get('/', listFavorites);
router.post('/import', importFavorites);
router.put('/:productId', addFavorite);
router.delete('/:productId', deleteFavorite);
router.delete('/', clearFavorites);

export default router;
