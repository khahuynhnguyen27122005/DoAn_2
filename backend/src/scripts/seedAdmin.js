import 'dotenv/config';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../models/User.js';

const { ADMIN_NAME = 'Admin', ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

const run = async () => {
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) {
    console.error('Thiếu ADMIN_EMAIL hoặc ADMIN_PASSWORD trong file .env');
    process.exit(1);
  }
  if (ADMIN_PASSWORD.length < 8) {
    console.error('ADMIN_PASSWORD phải có ít nhất 8 ký tự');
    process.exit(1);
  }

  await connectDB();

  const email = ADMIN_EMAIL.trim().toLowerCase();
  const existing = await User.findOne({ email });

  if (existing) {
    console.log(`Tài khoản ${email} đã tồn tại (role: ${existing.role}). Không thay đổi gì.`);
  } else {
    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
    await User.create({
      name: ADMIN_NAME,
      email,
      passwordHash,
      role: 'admin',
      mustChangePassword: true, // bắt đổi mật khẩu ở lần đăng nhập đầu
    });
    console.log(`Đã tạo tài khoản admin: ${email}`);
  }

  await mongoose.disconnect();
};

run();