import jwt from 'jsonwebtoken';

const isProd = process.env.NODE_ENV === 'production';
const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;

export const signToken = (userId) =>
  jwt.sign({ id: userId }, process.env.JWT_SECRET, { expiresIn: '7d' });

const cookieOptions = {
  httpOnly: true,                      // JavaScript trong trình duyệt không đọc được cookie
  secure: isProd,                      // production bắt buộc HTTPS
  sameSite: isProd ? 'none' : 'lax',
  maxAge: SEVEN_DAYS,
};

export const setTokenCookie = (res, token) => res.cookie('token', token, cookieOptions);

export const clearTokenCookie = (res) =>
  res.clearCookie('token', { ...cookieOptions, maxAge: undefined });