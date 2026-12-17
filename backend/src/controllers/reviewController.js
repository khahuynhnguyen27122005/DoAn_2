import mongoose from 'mongoose';
import Review from '../models/Review.js';
import ReviewReply from '../models/ReviewReply.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import User from '../models/User.js';
const validId = v => typeof v === 'string' && /^[a-f\d]{24}$/i.test(v);
const oid = v => new mongoose.Types.ObjectId(v);
const publicReply = r => r ? { text: r.text, updatedAt: r.updatedAt } : null;
const publicReview = (r, replies = new Map()) => ({ id: String(r._id), displayName: r.displayName, rating: r.rating, comment: r.comment, createdAt: r.createdAt, adminReply: replies.get(String(r._id)) || null });
const myReview = (r, replies) => ({ ...publicReview(r, replies), productId: String(r.productId) });
const customerOnly = (req, res) => req.user?.role === 'customer' || (res.status(403).json({ message: 'Chỉ khách hàng được đánh giá.' }), false);
const adminOnly = (req, res) => (req.user?.role === 'admin' && req.user.status !== 'blocked') || (res.status(403).json({ message: 'Chỉ Admin được quản lý phản hồi.' }), false);
async function repliesFor(rows) {
  if (!rows.length) return new Map();
  const replies = await ReviewReply.find({ reviewId: { $in: rows.map(r => r._id) } }).select('reviewId text updatedAt').lean();
  return new Map(replies.map(r => [String(r.reviewId), publicReply(r)]));
}
async function stats(ids) {
  return Review.aggregate([{ $match: { productId: { $in: ids.map(oid) } } }, { $group: { _id: '$productId', average: { $avg: '$rating' }, count: { $sum: 1 } } }]);
}
export async function listMine(req, res, next) {
  try {
    if (!customerOnly(req, res)) return;
    const rows = await Review.find({ userId: req.user._id }).lean();
    const replies = await repliesFor(rows);
    res.set('Cache-Control', 'no-store');
    return res.json({ reviews: rows.map(r => myReview(r, replies)) });
  } catch (e) { next(e); }
}
export async function createReview(req, res, next) {
  try {
    if (!customerOnly(req, res)) return;
    const { productId, orderId, rating, comment = '' } = req.body || {};
    if (!validId(productId) || !validId(orderId) || !Number.isInteger(rating) || rating < 1 || rating > 5 || typeof comment !== 'string' || comment.length > 1000) return res.status(400).json({ message: 'Dữ liệu đánh giá không hợp lệ.' });
    const eligible = await Order.exists({ _id: orderId, userId: req.user._id, status: 'completed', 'items.productId': productId });
    if (!eligible) return res.status(403).json({ message: 'Bạn chỉ được đánh giá sản phẩm thuộc đơn hàng của mình đã hoàn thành.' });
    if (!await Product.exists({ _id: productId })) return res.status(404).json({ message: 'Sản phẩm không còn tồn tại.' });
    await Review.init();
    const name = String(req.user.name || '').trim().split(/\s+/).pop() || 'Khách';
    const displayName = `${name.slice(0, 1)}***`;
    const row = await Review.create({ userId: req.user._id, orderId, productId, rating, comment: comment.trim(), displayName });
    return res.status(201).json({ review: myReview(row), message: 'Cảm ơn bạn đã chia sẻ trải nghiệm!' });
  } catch (e) {
    if (e?.code === 11000) return res.status(409).json({ message: 'Bạn đã đánh giá sản phẩm này.' });
    next(e);
  }
}
export async function listSummaries(req, res, next) {
  try {
    const ids = typeof req.query.ids === 'string' ? [...new Set(req.query.ids.split(','))] : [];
    if (!ids.length || ids.length > 100 || !ids.every(validId)) return res.status(400).json({ message: 'Danh sách mã sản phẩm không hợp lệ.' });
    const rows = await stats(ids);
    const summaries = Object.fromEntries(ids.map(id => [id.toLowerCase(), { average: 0, count: 0 }]));
    for (const row of rows) summaries[String(row._id)] = { average: row.average, count: row.count };
    return res.json({ summaries });
  } catch (e) { next(e); }
}
export async function listProduct(req, res, next) {
  try {
    const { productId } = req.params;
    if (!validId(productId)) return res.status(400).json({ message: 'Mã sản phẩm không hợp lệ.' });
    if (!await Product.exists({ _id: productId, isActive: true })) return res.status(404).json({ message: 'Không tìm thấy sản phẩm.' });
    const page = Number(req.query.page ?? 1);
    const rating = Number(req.query.rating ?? 0);
    if (!Number.isInteger(page) || page < 1 || page > 10000 || !Number.isInteger(rating) || rating < 0 || rating > 5) return res.status(400).json({ message: 'Bộ lọc đánh giá không hợp lệ.' });
    const filter = { productId: oid(productId), ...(rating ? { rating } : {}) };
    const [groups, rows, total] = await Promise.all([
      Review.aggregate([{ $match: { productId: oid(productId) } }, { $group: { _id: '$rating', count: { $sum: 1 } } }]),
      Review.find(filter).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * 10).limit(10).lean(),
      Review.countDocuments(filter),
    ]);
    const replies = await repliesFor(rows);
    const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let count = 0, sum = 0;
    for (const row of groups) { distribution[row._id] = row.count; count += row.count; sum += row._id * row.count; }
    return res.json({ summary: { average: count ? sum / count : 0, count, distribution }, reviews: rows.map(r => publicReview(r, replies)), page, total, hasMore: page * 10 < total });
  } catch (e) { next(e); }
}
// Chỉ Admin đọc tên thật của người đánh giá. Không đưa ID Admin hoặc khách ra API công khai.
export async function listAdminReviews(req, res, next) {
  try {
    if (!adminOnly(req, res)) return;
    const page = Number(req.query.page ?? 1), limit = 20;
    if (!Number.isInteger(page) || page < 1 || page > 10000) return res.status(400).json({ message: 'Trang không hợp lệ.' });
    const [rows, total] = await Promise.all([
      Review.find({}).sort({ createdAt: -1, _id: -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Review.countDocuments({}),
    ]);
    const [replies, products, users] = await Promise.all([
      repliesFor(rows),
      Product.find({ _id: { $in: rows.map(r => r.productId) } }).select('name').lean(),
      User.find({ _id: { $in: rows.map(r => r.userId) } }).select('name').lean(),
    ]);
    const names = new Map(products.map(r => [String(r._id), r.name]));
    const customers = new Map(users.map(r => [String(r._id), r.name]));
    res.set('Cache-Control', 'no-store');
    return res.json({ reviews: rows.map(r => ({ ...publicReview(r, replies), productId: String(r.productId), productName: names.get(String(r.productId)) || 'Sản phẩm không còn tồn tại', customerName: customers.get(String(r.userId)) || r.displayName })), pagination: { page, pages: Math.max(1, Math.ceil(total / limit)), total } });
  } catch (e) { next(e); }
}
export async function saveAdminReply(req, res, next) {
  try {
    if (!adminOnly(req, res)) return;
    const { reviewId } = req.params;
    if (!validId(reviewId)) return res.status(400).json({ message: 'Mã đánh giá không hợp lệ.' });
    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).some(k => k !== 'text') || typeof body.text !== 'string' || !body.text.trim() || body.text.trim().length > 1000) return res.status(400).json({ message: 'Phản hồi phải dài 1–1000 ký tự.' });
    if (!await Review.exists({ _id: reviewId })) return res.status(404).json({ message: 'Không tìm thấy đánh giá.' });
    await ReviewReply.init();
    const row = await ReviewReply.findOneAndUpdate({ reviewId }, { $set: { text: body.text.trim(), adminId: req.user._id } }, { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }).lean();
    res.set('Cache-Control', 'no-store');
    return res.json({ message: 'Đã lưu phản hồi.', adminReply: publicReply(row) });
  } catch (e) {
    if (e?.code === 11000) return res.status(409).json({ message: 'Phản hồi vừa được tạo ở phiên khác. Hãy làm mới.' });
    next(e);
  }
}
