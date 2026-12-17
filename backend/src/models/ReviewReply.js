import mongoose from 'mongoose';

// Collection riêng, không thay đổi schema Review hay dữ liệu đánh giá cũ.
const schema = new mongoose.Schema({
  reviewId: { type: mongoose.Schema.Types.ObjectId, required: true, unique: true, index: true },
  text: { type: String, required: true, trim: true, maxlength: 1000 },
  adminId: { type: mongoose.Schema.Types.ObjectId, required: true, select: false },
}, { timestamps: true });

export default mongoose.models.ReviewReply || mongoose.model('ReviewReply', schema);
