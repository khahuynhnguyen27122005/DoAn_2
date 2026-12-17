import Favorite from '../models/Favorite.js';
import Product from '../models/Product.js';

const MAX_FAVORITES = 200;
const objectIdPattern = /^[a-f\d]{24}$/i;

function isProductId(id) {
  return typeof id === 'string' && objectIdPattern.test(id);
}

async function readIds(userId) {
  const rows = await Favorite.find({ user: userId })
    .sort({ createdAt: -1, _id: -1 })
    .limit(MAX_FAVORITES)
    .select('product')
    .lean();
  return rows.map((row) => String(row.product));
}

async function sendCurrent(req, res, statusCode = 200) {
  const userId = String(req.user._id);
  const ids = await readIds(req.user._id);
  return res.status(statusCode).json({ success: true, userId, ids });
}

// GET /api/favorites (đã đăng nhập)
export async function listFavorites(req, res, next) {
  try {
    return await sendCurrent(req, res);
  } catch (error) {
    next(error);
  }
}

// PUT /api/favorites/:productId (idempotent: yêu thích đã tồn tại cũng OK)
export async function addFavorite(req, res, next) {
  try {
    const { productId } = req.params;
    if (!isProductId(productId)) {
      return res.status(400).json({ message: 'Mã sản phẩm không hợp lệ.' });
    }

    const exists = await Product.exists({ _id: productId, isActive: true });
    if (!exists) {
      return res.status(404).json({ message: 'Sản phẩm không tồn tại hoặc đã ngừng bán.' });
    }

    const userId = req.user._id;
    const alreadySaved = await Favorite.exists({ user: userId, product: productId });
    if (!alreadySaved) {
      const count = await Favorite.countDocuments({ user: userId });
      if (count >= MAX_FAVORITES) {
        return res.status(400).json({ message: `Bạn chỉ có thể lưu tối đa ${MAX_FAVORITES} sản phẩm.` });
      }
    }

    await Favorite.updateOne(
      { user: userId, product: productId },
      { $setOnInsert: { user: userId, product: productId } },
      { upsert: true }
    );

    return await sendCurrent(req, res);
  } catch (error) {
    // Yêu cầu được gửi đồng thời cho cùng sản phẩm: chỉ số unique chặn trùng.
    if (error?.code === 11000) return sendCurrent(req, res).catch(next);
    next(error);
  }
}

// DELETE /api/favorites/:productId (idempotent)
export async function deleteFavorite(req, res, next) {
  try {
    const { productId } = req.params;
    if (!isProductId(productId)) {
      return res.status(400).json({ message: 'Mã sản phẩm không hợp lệ.' });
    }
    await Favorite.deleteOne({ user: req.user._id, product: productId });
    return await sendCurrent(req, res);
  } catch (error) {
    next(error);
  }
}

// POST /api/favorites/import (chuyển yêu thích cũ cùng tài khoản lên MongoDB)
// Chỉ nhập ID sản phẩm từ Client, Backend kiểm tra lại trong Product.
export async function importFavorites(req, res, next) {
  try {
    const supplied = req.body?.ids;
    if (!Array.isArray(supplied) || supplied.length > MAX_FAVORITES || !supplied.every(isProductId)) {
      return res.status(400).json({ message: 'Danh sách yêu thích không hợp lệ (tối đa 200 mã sản phẩm).' });
    }

    const uniqueIds = [...new Set(supplied.map((id) => id.toLowerCase()))];
    if (uniqueIds.length === 0) return await sendCurrent(req, res);

    const found = await Product.find({ _id: { $in: uniqueIds }, isActive: true })
      .select('_id')
      .lean();
    const activeIds = found.map((item) => String(item._id));

    const already = await Favorite.find({ user: req.user._id }).select('product').lean();
    const stored = new Set(already.map((item) => String(item.product)));
    const availableSlots = Math.max(0, MAX_FAVORITES - stored.size);
    const addIds = activeIds.filter((id) => !stored.has(id)).slice(0, availableSlots);

    if (addIds.length) {
      await Favorite.bulkWrite(addIds.map((productId) => ({
        updateOne: {
          filter: { user: req.user._id, product: productId },
          update: { $setOnInsert: { user: req.user._id, product: productId } },
          upsert: true,
        },
      })), { ordered: false });
    }
    return await sendCurrent(req, res);
  } catch (error) {
    next(error);
  }
}

// DELETE /api/favorites (xóa danh sách của chính người đăng nhập)
export async function clearFavorites(req, res, next) {
  try {
    await Favorite.deleteMany({ user: req.user._id });
    return await sendCurrent(req, res);
  } catch (error) {
    next(error);
  }
}
  