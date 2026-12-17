import mongoose from 'mongoose';

// Các trường khớp với dữ liệu Frontend đang sử dụng.
const productSchema = new mongoose.Schema({
  sku: { type: String, required: true, unique: true, trim: true },
  name: { type: String, required: true, trim: true },
  brand: { type: String, required: true, trim: true },
  gender: { type: String, enum: ['Nam', 'Nữ', 'Unisex'], required: true },
  scent: { type: String, required: true },
  size: { type: String, required: true },
  price: { type: Number, required: true, min: 0 },
  notes: { type: String, default: '' },
  description: { type: String, default: '' },
  image: { type: String, default: '' },
  bg: { type: String, default: 'bg-[#f2e5e2]' },
  stock: { type: Number, default: 0, min: 0 },
  isActive: { type: Boolean, default: true },
}, { timestamps: true });

export default mongoose.models.Product || mongoose.model('Product', productSchema);
