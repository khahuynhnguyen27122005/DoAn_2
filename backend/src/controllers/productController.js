import mongoose from 'mongoose';
import Product from '../models/Product.js';

function toClient(product) {
  return {
    id: String(product._id),
    name: product.name,
    brand: product.brand,
    gender: product.gender,
    scent: product.scent,
    size: product.size,
    price: product.price,
    notes: product.notes,
    description: product.description,
    image: product.image,
    bg: product.bg,
    stock: product.stock,
  };
}

// GET /api/products (khách xem sản phẩm, chỉ đọc)
export async function getProducts(req, res, next) {
  try {
    const products = await Product.find({ isActive: true })
      .sort({ createdAt: 1 })
      .lean();
    res.json({ success: true, products: products.map(toClient) });
  } catch (error) {
    next(error);
  }
}

// GET /api/products/:id
export async function getProductById(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: 'Mã sản phẩm không hợp lệ.' });
    }
    const product = await Product.findOne({ _id: req.params.id, isActive: true }).lean();
    if (!product) {
      return res.status(404).json({ message: 'Không tìm thấy sản phẩm.' });
    }
    res.json({ success: true, product: toClient(product) });
  } catch (error) {
    next(error);
  }
}
