import { body } from 'express-validator';

export const registerRules = [
  body('name').trim().notEmpty().withMessage('Vui lòng nhập họ tên').isLength({ max: 100 }),
  body('email').trim().toLowerCase().isEmail().withMessage('Email không hợp lệ'),
  body('password')
    .isLength({ min: 8 }).withMessage('Mật khẩu tối thiểu 8 ký tự')
    .matches(/[A-Za-z]/).withMessage('Mật khẩu cần có chữ cái')
    .matches(/\d/).withMessage('Mật khẩu cần có chữ số'),
];

export const loginRules = [
  body('email').trim().toLowerCase().isEmail().withMessage('Email không hợp lệ'),
  body('password').notEmpty().withMessage('Vui lòng nhập mật khẩu'),
];