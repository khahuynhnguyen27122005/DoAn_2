import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
  orderCode: { type: String, required: true },
  type: { type: String, enum: ['pending','confirmed','shipping','completed','cancelled','paid'], required: true },
  title: { type: String, required: true },
  message: { type: String, required: true },
  readAt: { type: Date, default: null },
}, { timestamps: true });
notificationSchema.index({ userId: 1, createdAt: -1, _id: -1 });
notificationSchema.index({ userId: 1, readAt: 1 });
export default mongoose.models.Notification || mongoose.model('Notification', notificationSchema);
