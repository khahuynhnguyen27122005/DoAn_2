import mongoose from 'mongoose';

const orderItemSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  sku: { type: String, required: true },
  name: { type: String, required: true },
  size: { type: String, required: true },
  image: { type: String, default: '' },
  unitPrice: { type: Number, required: true, min: 0 },
  quantity: { type: Number, required: true, min: 1 },
  lineTotal: { type: Number, required: true, min: 0 },
}, { _id: false });

const orderSchema = new mongoose.Schema({
  code: { type: String, required: true, unique: true },

  // MỚI: đơn khách vãng lai có userId = null.
  // Đơn đặt qua API đã xác thực được liên kết bằng ID lấy từ cookie JWT.
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },

  customer: {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    note: { type: String, default: '' },
  },
  items: {
    type: [orderItemSchema],
    validate: [(v) => v.length > 0, 'Đơn hàng phải có sản phẩm.'],
  },
  subtotal: { type: Number, required: true, min: 0 },
  shipping: { type: Number, required: true, min: 0 },
  total: { type: Number, required: true, min: 0 },
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'shipping', 'completed', 'cancelled'],
    default: 'pending',
  },
  paymentMethod: { type: String, enum: ['COD', 'BANK_QR'], default: 'COD' },
  paymentStatus: { type: String, enum: ['unpaid', 'paid'], default: 'unpaid' },
  cancellationReason: { type: String, trim: true, maxlength: 300, default: '' },
  cancelledAt: { type: Date, default: null },
  paidAt: { type: Date, default: null },
  paidBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  bankTransferReference: { type: String, trim: true, maxlength: 100, default: '' },

  // Giữ nguyên bảo vệ đơn khách vãng lai bằng token SHA-256.
  lookupTokenHash: { type: String, required: true, select: false },
}, { timestamps: true });

orderSchema.index({ userId: 1, createdAt: -1 });

export default mongoose.models.Order || mongoose.model('Order', orderSchema);
