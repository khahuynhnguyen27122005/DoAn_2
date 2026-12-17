
import { Router } from 'express';
import { protect, authorize } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { authLimiter } from '../middleware/rateLimiters.js';

import {
  updateMe,
  changePassword
} from '../controllers/userController.js';

import {
  listUsers,
  getUserById,
  updateUserRole,
  updateUserStatus,
} from '../controllers/adminUserController.js';

import {
  updateProfileRules,
  changePasswordRules,
  idParamRule,
  updateRoleRules,
  updateStatusRules,
  listUsersRules,
} from '../validators/userValidators.js';

const router = Router();

// Yêu cầu đăng nhập
router.use(protect);

// ==========================================
// TÀI KHOẢN CÁ NHÂN
// ==========================================

router.patch(
  '/me',
  updateProfileRules,
  validate,
  updateMe
);

router.patch(
  '/me/password',
  authLimiter,
  changePasswordRules,
  validate,
  changePassword
);

// ==========================================
// QUẢN LÝ NGƯỜI DÙNG - CHỈ ADMIN
// ==========================================

router.get(
  '/',
  authorize('admin'),
  listUsersRules,
  validate,
  listUsers
);

router.get(
  '/:id',
  authorize('admin'),
  idParamRule,
  validate,
  getUserById
);

router.patch(
  '/:id/role',
  authorize('admin'),
  idParamRule,
  updateRoleRules,
  validate,
  updateUserRole
);

router.patch(
  '/:id/status',
  authorize('admin'),
  idParamRule,
  updateStatusRules,
  validate,
  updateUserStatus
);

export default router;
