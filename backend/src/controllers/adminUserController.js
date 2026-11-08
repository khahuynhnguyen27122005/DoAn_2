import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import { toAdminUser } from '../utils/toPublicUser.js';

// Thoát ký tự đặc biệt để người dùng không chèn regex vào ô tìm kiếm
const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const findUserOr404 = async (id) => {
  const user = await User.findById(id);
  if (!user) throw new AppError('Không tìm thấy người dùng', 404);
  return user;
};

// Không cho Admin tự đổi quyền/khóa chính mình (tránh mất quyền quản trị)
const assertNotSelf = (target, me, message) => {
  if (target._id.equals(me._id)) throw new AppError(message, 400);
};

export const listUsers = async (req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 10;
  const { q, role, status } = req.query;

  const filter = {};
  if (role) filter.role = role;
  if (status) filter.status = status;
  if (q) {
    const rx = new RegExp(escapeRegex(q), 'i');
    filter.$or = [{ name: rx }, { email: rx }];
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    User.countDocuments(filter),
  ]);

  res.json({
    success: true,
    users: users.map(toAdminUser),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
};

export const getUserById = async (req, res) => {
  const user = await findUserOr404(req.params.id);
  res.json({ success: true, user: toAdminUser(user) });
};

export const updateUserRole = async (req, res) => {
  const user = await findUserOr404(req.params.id);
  assertNotSelf(user, req.user, 'Bạn không thể thay đổi quyền của chính mình');

  user.role = req.body.role;
  await user.save();
  res.json({ success: true, user: toAdminUser(user) });
};

export const updateUserStatus = async (req, res) => {
  const user = await findUserOr404(req.params.id);
  assertNotSelf(user, req.user, 'Bạn không thể khóa tài khoản của chính mình');

  user.status = req.body.status;
  await user.save();
  res.json({ success: true, user: toAdminUser(user) });
};