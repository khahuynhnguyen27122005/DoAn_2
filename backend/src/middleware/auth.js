import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';

// Bắt buộc đăng nhập
export const protect = async (req, res, next) => {
  const token = req.cookies.token;
  if (!token) throw new AppError('Bạn chưa đăng nhập', 401);

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw new AppError('Phiên đăng nhập không hợp lệ hoặc đã hết hạn', 401);
  }

  const user = await User.findById(payload.id);
  if (!user) throw new AppError('Tài khoản không tồn tại', 401);
  if (user.status === 'blocked') throw new AppError('Tài khoản đã bị khóa', 403);

  req.user = user;
  next();
};

// Giới hạn theo vai trò: authorize('admin'), authorize('staff', 'admin')
export const authorize = (...roles) => (req, res, next) => {
  if (!roles.includes(req.user.role)) {
    throw new AppError('Bạn không có quyền thực hiện thao tác này', 403);
  }
  next();
};