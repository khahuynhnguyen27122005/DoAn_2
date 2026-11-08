import { body, param, query } from 'express-validator';

const ROLES = ['customer', 'staff', 'admin'];
const STATUSES = ['active', 'blocked'];

export const updateProfileRules = [
  body('name').optional().trim().notEmpty().withMessage('Họ tên không được để trống')
    .isLength({ max: 100 }).withMessage('Họ tên tối đa 100 ký tự'),
  body('phone').optional({ values: 'falsy' }).trim()
    .matches(/^(0|\+84)\d{9,10}$/).withMessage('Số điện thoại không hợp lệ'),
  body('address').optional().trim().isLength({ max: 300 }).withMessage('Địa chỉ tối đa 300 ký tự'),
  body('preferences.budgetMax').optional().isFloat({ min: 0 }).withMessage('Ngân sách phải là số không âm'),
  body('preferences.fragranceFamilies').optional().isArray({ max: 10 }).withMessage('Nhóm hương phải là danh sách (tối đa 10)'),
  body('preferences.fragranceFamilies.*').trim().isLength({ min: 1, max: 50 }),
  body('preferences.occasions').optional().isArray({ max: 10 }).withMessage('Dịp sử dụng phải là danh sách (tối đa 10)'),
  body('preferences.occasions.*').trim().isLength({ min: 1, max: 50 }),
];

export const changePasswordRules = [
  body('currentPassword').notEmpty().withMessage('Vui lòng nhập mật khẩu hiện tại'),
  body('newPassword')
    .isLength({ min: 8 }).withMessage('Mật khẩu mới tối thiểu 8 ký tự')
    .matches(/[A-Za-z]/).withMessage('Mật khẩu mới cần có chữ cái')
    .matches(/\d/).withMessage('Mật khẩu mới cần có chữ số')
    .custom((value, { req }) => value !== req.body.currentPassword)
    .withMessage('Mật khẩu mới phải khác mật khẩu hiện tại'),
];

export const idParamRule = [
  param('id').isMongoId().withMessage('ID người dùng không hợp lệ'),
];

export const updateRoleRules = [
  body('role').isIn(ROLES).withMessage('Role không hợp lệ'),
];

export const updateStatusRules = [
  body('status').isIn(STATUSES).withMessage('Trạng thái không hợp lệ'),
];

export const listUsersRules = [
  query('page').optional().isInt({ min: 1 }).withMessage('page phải là số nguyên dương'),
  query('limit').optional().isInt({ min: 1, max: 50 }).withMessage('limit từ 1 đến 50'),
  query('role').optional().isIn(ROLES).withMessage('role không hợp lệ'),
  query('status').optional().isIn(STATUSES).withMessage('status không hợp lệ'),
  query('q').optional().isString().trim().isLength({ max: 100 }).withMessage('Từ khóa tối đa 100 ký tự'),
];