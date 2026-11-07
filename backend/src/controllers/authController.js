import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import { signToken, setTokenCookie, clearTokenCookie } from '../utils/token.js';

// Chỉ trả các trường an toàn ra client
const toPublicUser = (u) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  role: u.role,
  phone: u.phone,
  address: u.address,
  preferences: u.preferences,
  mustChangePassword: u.mustChangePassword,
});

export const register = async (req, res) => {
  // Chỉ lấy 3 trường này. KHÔNG lấy role từ body -> không ai tự đăng ký admin được
  const { name, email, password } = req.body;

  if (await User.findOne({ email })) {
    throw new AppError('Email đã được sử dụng', 409);
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ name, email, passwordHash }); // role mặc định: customer

  setTokenCookie(res, signToken(user._id));
  res.status(201).json({ success: true, user: toPublicUser(user) });
};

export const login = async (req, res) => {
  const { email, password } = req.body;

  // passwordHash bị select:false nên phải .select('+passwordHash')
  const user = await User.findOne({ email }).select('+passwordHash');
  const ok = user && (await bcrypt.compare(password, user.passwordHash));

  // Cùng một câu báo lỗi cho cả "sai email" và "sai mật khẩu"
  if (!ok) throw new AppError('Email hoặc mật khẩu không đúng', 401);
  if (user.status === 'blocked') throw new AppError('Tài khoản đã bị khóa', 403);

  setTokenCookie(res, signToken(user._id));
  res.json({ success: true, user: toPublicUser(user) });
};

export const logout = (req, res) => {
  clearTokenCookie(res);
  res.json({ success: true, message: 'Đã đăng xuất' });
};

export const getMe = (req, res) => {
  res.json({ success: true, user: toPublicUser(req.user) });
};