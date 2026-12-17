import { Router } from 'express';

// Truyền middleware protect và các model hiện tại từ file khởi tạo Express.
// Không thay thế auth, product, user hoặc order routes đang chạy.
export default function createStaffRouter({ protect, Product, User }) {
  const router = Router();
  const asyncRoute = fn => (req, res, next) => Promise.resolve(fn(req, res)).catch(next);
  const fail = (res, status, message) => res.status(status).json({ success: false, message });
  const idValid = id => /^[a-f\d]{24}$/i.test(id);
  const escapeRegex = value => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const search = req => typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 80) : '';
  const page = req => Math.max(1, Math.min(100000, parseInt(req.query.page, 10) || 1));
  const limit = 20;
  const projection = 'name sku brand size price image description stock isActive';
  const format = doc => ({ ...doc, id: String(doc._id) });

  router.use(protect, (req, res, next) => {
    if (!req.user) return fail(res, 401, 'Vui lòng đăng nhập.');
    if (!['staff', 'admin'].includes(req.user.role) || req.user.status === 'blocked') {
      return fail(res, 403, 'Bạn không có quyền truy cập khu vực nhân viên.');
    }
    res.set('Cache-Control', 'no-store');
    next();
  });

  router.get('/products', asyncRoute(async (req, res) => {
    const q = search(req);
    const filter = {};
    if (q) filter.$or = ['name', 'sku', 'brand'].map(field => ({ [field]: new RegExp(escapeRegex(q), 'i') }));
    if (req.query.stock === 'low') filter.stock = { $gte: 1, $lte: 5 };
    if (req.query.stock === 'out') filter.stock = 0;
    if (req.query.stock === 'available') filter.stock = { $gt: 5 };
    const p = page(req);
    const [rows, total] = await Promise.all([
      Product.find(filter).select(projection).sort({ name: 1, _id: 1 }).skip((p - 1) * limit).limit(limit).lean(),
      Product.countDocuments(filter),
    ]);
    res.json({ success: true, products: rows.map(format), pagination: { page: p, pages: Math.max(1, Math.ceil(total / limit)), total } });
  }));

  router.patch('/products/:id', asyncRoute(async (req, res) => {
    if (!idValid(req.params.id)) return fail(res, 400, 'Mã sản phẩm không hợp lệ.');
    if (!req.is('application/json')) return fail(res, 415, 'Yêu cầu JSON.');
    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) return fail(res, 400, 'Dữ liệu không hợp lệ.');
    const keys = Object.keys(body);
    if (!keys.length || keys.some(k => !['name', 'description'].includes(k))) return fail(res, 403, 'Chỉ được sửa tên và mô tả.');
    const update = {};
    for (const [key, max, min] of [['name', 150, 2], ['description', 2000, 0]]) {
      if (!Object.hasOwn(body, key)) continue;
      if (typeof body[key] !== 'string' || body[key].trim().length < min || body[key].trim().length > max) return fail(res, 400, `Giá trị ${key} không hợp lệ.`);
      if (!Product.schema.path(key)) return fail(res, 400, `Model chưa hỗ trợ ${key}.`);
      update[key] = body[key].trim();
    }
    const product = await Product.findByIdAndUpdate(req.params.id, { $set: update }, { new: true, runValidators: true }).select(projection).lean();
    if (!product) return fail(res, 404, 'Không tìm thấy sản phẩm.');
    res.json({ success: true, product: format(product), message: 'Đã cập nhật thông tin sản phẩm.' });
  }));

  router.patch('/products/:id/stock', asyncRoute(async (req, res) => {
    if (!idValid(req.params.id)) return fail(res, 400, 'Mã sản phẩm không hợp lệ.');
    if (!req.is('application/json')) return fail(res, 415, 'Yêu cầu JSON.');
    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).some(k => !['expectedStock', 'stock'].includes(k))) return fail(res, 400, 'Dữ liệu tồn kho không hợp lệ.');
    if (!Product.schema.path('stock')) return fail(res, 400, 'Model chưa hỗ trợ stock.');
    const { expectedStock, stock } = body;
    if (![expectedStock, stock].every(v => Number.isSafeInteger(v) && v >= 0 && v <= 1000000)) return fail(res, 400, 'Tồn kho phải là số nguyên từ 0 đến 1.000.000.');
    // Compare-and-set: không ghi đè số tồn vừa bị thay đổi do đặt/hủy đơn.
    const product = await Product.findOneAndUpdate({ _id: req.params.id, stock: expectedStock }, { $set: { stock } }, { new: true, runValidators: true }).select(projection).lean();
    if (!product) {
      const exists = await Product.exists({ _id: req.params.id });
      return fail(res, exists ? 409 : 404, exists ? 'Tồn kho đã thay đổi. Hãy làm mới trước khi lưu lại.' : 'Không tìm thấy sản phẩm.');
    }
    res.json({ success: true, product: format(product), message: 'Đã cập nhật tồn kho.' });
  }));

  router.get('/customers', asyncRoute(async (req, res) => {
    const q = search(req);
    const filter = { role: 'customer' };
    if (q) filter.$or = ['name', 'email', 'phone'].map(field => ({ [field]: new RegExp(escapeRegex(q), 'i') }));
    const p = page(req);
    const [rows, total] = await Promise.all([
      User.find(filter).select('name email phone status createdAt').sort({ createdAt: -1, _id: -1 }).skip((p - 1) * limit).limit(limit).lean(),
      User.countDocuments(filter),
    ]);
    res.json({ success: true, customers: rows.map(format), pagination: { page: p, pages: Math.max(1, Math.ceil(total / limit)), total } });
  }));
  return router;
}
