import Product from '../models/Product.js';
import { GENDERS, OCCASIONS, recommendProducts } from '../services/recommendationEngine.js';

const MAX_BUDGET = 100_000_000;

function bad(res, message) {
  return res.status(400).json({ success: false, message });
}

// GET /api/ai/options — chỉ lấy nhóm hương của sản phẩm đang được bán và còn hàng.
export async function getAiOptions(req, res, next) {
  try {
    const scents = await Product.distinct('scent', {
      isActive: true,
      stock: { $gt: 0 },
    });
    res.json({
      success: true,
      genders: GENDERS,
      scents: scents.filter((item) => typeof item === 'string' && item.trim())
        .sort((a, b) => a.localeCompare(b, 'vi')),
      occasions: OCCASIONS,
    });
  } catch (error) {
    next(error);
  }
}

// POST /api/ai/recommendations
// Body: { gender: 'Bất kỳ', scent: '', occasion: 'Hằng ngày', budgetMax: 2500000 }
export async function getAiRecommendations(req, res, next) {
  try {
    const body = req.body;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      return bad(res, 'Vui lòng gửi thông tin tư vấn hợp lệ.');
    }

    const allowed = new Set(['gender', 'scent', 'occasion', 'budgetMax']);
    if (Object.keys(body).some((key) => !allowed.has(key))) {
      return bad(res, 'Yêu cầu có trường dữ liệu không hợp lệ.');
    }

    const { gender, scent, occasion, budgetMax } = body;
    if (typeof gender !== 'string' || !GENDERS.includes(gender)) {
      return bad(res, 'Giới tính lựa chọn không hợp lệ.');
    }
    if (typeof occasion !== 'string' || !OCCASIONS.includes(occasion)) {
      return bad(res, 'Dịp sử dụng không hợp lệ.');
    }
    if (typeof scent !== 'string' || scent.length > 100) {
      return bad(res, 'Nhóm hương không hợp lệ.');
    }
    if (!Number.isSafeInteger(budgetMax) || budgetMax < 1 || budgetMax > MAX_BUDGET) {
      return bad(res, 'Ngân sách phải là số nguyên từ 1 đến 100.000.000 đồng.');
    }

    const selectedScent = scent.trim();
    // Không tin giá, số lượng hay tên sản phẩm từ phía trình duyệt.
    const filter = {
      isActive: true,
      stock: { $gt: 0 },
      price: { $lte: budgetMax },
    };
    if (selectedScent) filter.scent = selectedScent;
    if (gender === 'Nam' || gender === 'Nữ') {
      filter.gender = { $in: [gender, 'Unisex'] };
    } else if (gender === 'Unisex') {
      filter.gender = 'Unisex';
    }

    const products = await Product.find(filter)
      .select('_id sku name brand gender scent size price notes description image stock isActive')
      .sort({ price: 1, _id: 1 })
      .limit(1000)
      .lean();

    const suggestions = recommendProducts(
      products,
      { gender, scent: selectedScent, occasion, budgetMax },
      5,
    ).map(({ product, score, reasons }) => ({
      id: String(product._id),
      sku: product.sku,
      name: product.name,
      brand: product.brand,
      gender: product.gender,
      scent: product.scent,
      size: product.size,
      price: product.price,
      notes: product.notes || '',
      description: product.description || '',
      image: product.image || '',
      stock: product.stock,
      score,
      reasons,
    }));

    return res.json({
      success: true,
      mode: 'rule-based',
      message: suggestions.length
        ? 'Gợi ý dựa trên thông tin sản phẩm hiện có trong MongoDB.'
        : 'Chưa có sản phẩm còn hàng phù hợp. Hãy thử tăng ngân sách hoặc đổi nhóm hương.',
      suggestions,
    });
  } catch (error) {
    return next(error);
  }
}
