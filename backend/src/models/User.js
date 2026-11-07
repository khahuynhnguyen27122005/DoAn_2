import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 100 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    // select:false -> mặc định query KHÔNG trả về trường này
    passwordHash: { type: String, required: true, select: false },
    role: { type: String, enum: ['customer', 'staff', 'admin'], default: 'customer' },
    phone: { type: String, trim: true },
    address: { type: String, trim: true },
    // Sở thích nước hoa, dùng cho AI gợi ý ở giai đoạn sau
    preferences: {
      budgetMax: Number,
      fragranceFamilies: [String],
      occasions: [String],
    },
    status: { type: String, enum: ['active', 'blocked'], default: 'active' },
     mustChangePassword: { type: Boolean, default: false },
  },
  { timestamps: true } // tự thêm createdAt, updatedAt
);

export default mongoose.model('User', userSchema);