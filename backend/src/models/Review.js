import mongoose from 'mongoose';
const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
  displayName: { type: String, required: true, maxlength: 40 },
  rating: { type: Number, required: true, min: 1, max: 5, validate: Number.isInteger },
  comment: { type: String, trim: true, maxlength: 1000, default: '' },
}, { timestamps: true });
schema.index({ userId: 1, productId: 1 }, { unique: true });
schema.index({ productId: 1, createdAt: -1, _id: -1 });
export default mongoose.models.Review || mongoose.model('Review', schema);
