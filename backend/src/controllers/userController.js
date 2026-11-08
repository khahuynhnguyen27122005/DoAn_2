import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import AppError from '../utils/AppError.js';
import toPublicUser from '../utils/toPublicUser.js';

// Cập nhật thông tin của CHÍNH MÌNH. Chỉ nhận các trường trong danh sách trắng,
// nên không ai sửa được role/status/email qua API này.
export const updateMe = async (req, res) => {
  const user = req.user;
  const { name, phone, address, preferences } = req.body;

  if (name !== undefined) user.name = name;
  if (phone !== undefined) user.phone = phone;
  if (address !== undefined) user.address = address;

  if (preferences) {
    for (const key of ['budgetMax', 'fragranceFamilies', 'occasions']) {
      if (preferences[key] !== undefined) user.set(`preferences.${key}`, preferences[key]);
    }
  }

  await user.save();
  res.json({ success: true, user: toPublicUser(user) });
};

export const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+passwordHash');
  const ok = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!ok) throw new AppError('Mật khẩu hiện tại không đúng', 400);

  user.passwordHash = await bcrypt.hash(newPassword, 12);
  user.mustChangePassword = false; // đã đổi mật khẩu lần đầu
  await user.save();

  res.json({ success: true, message: 'Đổi mật khẩu thành công' });
};