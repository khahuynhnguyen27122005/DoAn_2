import mongoose from 'mongoose';

// Mỗi dòng là một sản phẩm được một tài khoản yêu thích.
// Không lưu tên/giá ở đây: trang sản phẩm đọc thông tin mới từ MongoDB.
const favoriteSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
  },
  { timestamps: true }
);

// Không thể lưu trùng cùng một sản phẩm cho một tài khoản.
favoriteSchema.index({ user: 1, product: 1 }, { unique: true });
favoriteSchema.index({ user: 1, createdAt: -1 });

export default mongoose.models.Favorite || mongoose.model('Favorite', favoriteSchema);
