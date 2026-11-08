// Chỉ trả các trường an toàn ra client, không bao giờ trả passwordHash
export const toPublicUser = (u) => ({
  id: u._id,
  name: u.name,
  email: u.email,
  role: u.role,
  phone: u.phone,
  address: u.address,
  preferences: u.preferences,
  mustChangePassword: u.mustChangePassword,
});

// Bản dành cho Admin: thêm trạng thái và ngày tạo
export const toAdminUser = (u) => ({
  ...toPublicUser(u),
  status: u.status,
  createdAt: u.createdAt,
});

export default toPublicUser;