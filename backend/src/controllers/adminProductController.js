import mongoose from 'mongoose';
import Product from '../models/Product.js';

// Chỉ nhận các trường nằm trong Product schema, ngăn sửa dữ liệu ngoài phạm vi.
const fields = new Set([
  'sku', 'name', 'brand', 'gender', 'scent', 'size', 'price',
  'stock', 'notes', 'description', 'image', 'isActive',
]);

function badRequest(message) {
  const error = new Error(message);
  error.statusCode = 400;
  return error;
}

function normalizeProductInput(body, isCreate = false) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw badRequest('Dữ liệu sản phẩm không hợp lệ.');
  }

  const keys = Object.keys(body);
  if (keys.length === 0 || keys.some((key) => !fields.has(key))) {
    throw badRequest('Có trường dữ liệu sản phẩm không được phép chỉnh sửa.');
  }

  const result = {};
  const requiredText = ['sku', 'name', 'brand', 'gender', 'scent', 'size'];
  const limits = { sku: 50, name: 160, brand: 100, gender: 20, scent: 100, size: 30 };

  for (const key of requiredText) {
    if (isCreate || Object.hasOwn(body, key)) {
      if (typeof body[key] !== 'string') throw badRequest(`${key} phải là chuỗi.`);
      const value = body[key].trim();
      if (!value || value.length > limits[key]) throw badRequest(`${key} không hợp lệ.`);
      result[key] = key === 'sku' ? value.toUpperCase() : value;
    }
  }

  if (result.sku && !/^[A-Z0-9_-]{3,50}$/.test(result.sku)) {
    throw badRequest('SKU chỉ gồm 3–50 ký tự A-Z, 0-9, dấu - hoặc _.');
  }
  if (result.gender && !['Nam', 'Nữ', 'Unisex'].includes(result.gender)) {
    throw badRequest('Giới tính chỉ nhận Nam, Nữ hoặc Unisex.');
  }

  for (const key of ['price', 'stock']) {
    if (isCreate || Object.hasOwn(body, key)) {
      const value = body[key];
      if (!Number.isSafeInteger(value) || value < 0 || value > (key === 'price' ? 1e10 : 1e6)) {
        throw badRequest(`${key} phải là số nguyên không âm trong khoảng cho phép.`);
      }
      result[key] = value;
    }
  }

  for (const [key, max] of [['notes', 1000], ['description', 3000], ['image', 400]]) {
    if (Object.hasOwn(body, key)) {
      if (typeof body[key] !== 'string' || body[key].length > max) {
        throw badRequest(`${key} không hợp lệ.`);
      }
      result[key] = body[key].trim();
    }
  }

  if (result.image && !/^\/products\/[A-Za-z0-9_.-]+\.(?:jpg|jpeg|png|webp|avif)$/i.test(result.image)) {
    throw badRequest('Ảnh phải có dạng /products/ten-anh.jpg (hoặc PNG, WebP, AVIF).');
  }
  if (Object.hasOwn(body, 'isActive')) {
    if (typeof body.isActive !== 'boolean') throw badRequest('isActive phải là true hoặc false.');
    result.isActive = body.isActive;
  }
  return result;
}

function toClient(p) {
  return {
    id: String(p._id), sku: p.sku, name: p.name, brand: p.brand,
    gender: p.gender, scent: p.scent, size: p.size, price: p.price,
    notes: p.notes || '', description: p.description || '',
    image: p.image || '', stock: p.stock, isActive: p.isActive,
    createdAt: p.createdAt, updatedAt: p.updatedAt,
  };
}

function handleError(error, res, next) {
  if (error.statusCode === 400) {
    return res.status(400).json({ success: false, message: error.message });
  }
  if (error.code === 11000) {
    return res.status(409).json({ success: false, message: 'Mã SKU đã được sử dụng.' });
  }
  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return res.status(400).json({ success: false, message: 'Dữ liệu sản phẩm không hợp lệ.' });
  }
  return next(error);
}

// GET /api/admin/products: Admin xem cả sản phẩm đang bán và sản phẩm đã ẩn.
export async function listAdminProducts(req, res, next) {
  try {
    const products = await Product.find().sort({ createdAt: -1 }).lean();
    res.json({ success: true, products: products.map(toClient) });
  } catch (error) { next(error); }
}

// POST /api/admin/products
export async function createAdminProduct(req, res, next) {
  try {
    const input = normalizeProductInput(req.body, true);
    const product = await Product.create(input);
    return res.status(201).json({ success: true, product: toClient(product) });
  } catch (error) { return handleError(error, res, next); }
}

// PATCH /api/admin/products/:id: hỗ trợ sửa thông tin, tồn kho, trạng thái ẩn/hiện.
// Không xóa cứng để giữ toàn vẹn lịch sử đơn hàng.
export async function updateAdminProduct(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ success: false, message: 'ID sản phẩm không hợp lệ.' });
    }
    const changes = normalizeProductInput(req.body);
    const product = await Product.findByIdAndUpdate(
      req.params.id, { $set: changes }, { new: true, runValidators: true }
    );
    if (!product) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm.' });
    }
    return res.json({ success: true, product: toClient(product) });
  } catch (error) { return handleError(error, res, next); }
}
