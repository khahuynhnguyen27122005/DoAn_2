import { validationResult } from 'express-validator';

export default (req, res, next) => {
  const errors = validationResult(req);
  if (errors.isEmpty()) return next();

  res.status(400).json({
    success: false,
    message: 'Dữ liệu không hợp lệ',
    errors: errors.array().map((e) => ({ field: e.path, message: e.msg })),
  });
};