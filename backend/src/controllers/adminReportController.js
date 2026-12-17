import Order from '../models/Order.js';
import Product from '../models/Product.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const TIME_ZONE = 'Asia/Ho_Chi_Minh';
const STATUSES = ['pending', 'confirmed', 'shipping', 'completed', 'cancelled'];

// Scentify đang hoạt động tại Việt Nam (UTC+7, không áp dụng DST).
// Trả về 00:00 giờ Việt Nam dưới dạng Date UTC để lọc MongoDB chính xác.
function vietnamDayStart(dateText) {
  if (typeof dateText !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateText)) return null;
  const [year, month, day] = dateText.split('-').map(Number);
  if (year < 2020 || year > 2100) return null;
  const utc = new Date(Date.UTC(year, month - 1, day));
  if (utc.getUTCFullYear() !== year || utc.getUTCMonth() !== month - 1 || utc.getUTCDate() !== day) return null;
  return new Date(utc.getTime() - VN_OFFSET_MS);
}

const todayVN = () => new Date(Date.now() + VN_OFFSET_MS).toISOString().slice(0, 10);

function makeDateRange(req, res) {
  const today = todayVN();
  const from = req.query.from ?? `${today.slice(0, 7)}-01`;
  const to = req.query.to ?? today;
  const yearText = req.query.year ?? today.slice(0, 4);
  const start = vietnamDayStart(from);
  const end = vietnamDayStart(to);
  const year = Number(yearText);

  if (!start || !end || typeof yearText !== 'string' || !/^\d{4}$/.test(yearText) || year < 2020 || year > 2099) {
    res.status(400).json({ success: false, message: 'Ngày hoặc năm thống kê không hợp lệ (YYYY-MM-DD, YYYY).' });
    return null;
  }
  const numberOfDays = (end.getTime() - start.getTime()) / DAY_MS + 1;
  if (numberOfDays < 1 || numberOfDays > 92) {
    res.status(400).json({ success: false, message: 'Khoảng lọc ngày phải từ 1 đến 92 ngày.' });
    return null;
  }
  return {
    from, to, year, start, endExclusive: new Date(end.getTime() + DAY_MS), numberOfDays,
    yearStart: vietnamDayStart(`${year}-01-01`),
    nextYearStart: vietnamDayStart(`${year + 1}-01-01`),
  };
}

export async function getAdminReport(req, res, next) {
  try {
    const range = makeDateRange(req, res);
    if (!range) return;

    // MongoDB lưu thời gian theo UTC; đây là các đơn tạo trong khoảng ngày giờ Việt Nam.
    const createdAt = { $gte: range.start, $lt: range.endExclusive };
    const paidAndCompleted = { status: 'completed', paymentStatus: 'paid' };
    const collectedInRange = { createdAt, ...paidAndCompleted };

    const [
      statusGroups, paidSummary, dailyGroups, monthlyGroups,
      topGroups, lowStockProducts, lowStockTotal, activeProducts,
    ] = await Promise.all([
      Order.aggregate([
        { $match: { createdAt } },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Order.aggregate([
        { $match: collectedInRange },
        { $group: {
          _id: null,
          revenue: { $sum: '$total' },
          productRevenue: { $sum: '$subtotal' },
          shippingRevenue: { $sum: '$shipping' },
          paidOrders: { $sum: 1 },
        } },
      ]),
      Order.aggregate([
        { $match: collectedInRange },
        { $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt', timezone: TIME_ZONE } },
          revenue: { $sum: '$total' },
          paidOrders: { $sum: 1 },
        } },
        { $sort: { _id: 1 } },
      ]),
      Order.aggregate([
        { $match: {
          createdAt: { $gte: range.yearStart, $lt: range.nextYearStart },
          ...paidAndCompleted,
        } },
        { $group: {
          _id: { $month: { date: '$createdAt', timezone: TIME_ZONE } },
          revenue: { $sum: '$total' },
          paidOrders: { $sum: 1 },
        } },
        { $sort: { _id: 1 } },
      ]),
      Order.aggregate([
        { $match: collectedInRange },
        { $unwind: '$items' },
        { $group: {
          _id: '$items.productId',
          sku: { $first: '$items.sku' },
          name: { $first: '$items.name' },
          size: { $first: '$items.size' },
          quantity: { $sum: '$items.quantity' },
          salesValue: { $sum: '$items.lineTotal' },
        } },
        { $sort: { quantity: -1, salesValue: -1 } },
        { $limit: 5 },
      ]),
      Product.find({ isActive: true, stock: { $lte: 5 } })
        .select('sku name brand size stock price')
        .sort({ stock: 1, name: 1 })
        .limit(12)
        .lean(),
      Product.countDocuments({ isActive: true, stock: { $lte: 5 } }),
      Product.countDocuments({ isActive: true }),
    ]);

    const statusCounts = Object.fromEntries(STATUSES.map((status) => [status, 0]));
    for (const row of statusGroups) {
      if (Object.hasOwn(statusCounts, row._id)) statusCounts[row._id] = row.count;
    }
    const totalOrders = Object.values(statusCounts).reduce((sum, count) => sum + count, 0);
    const summary = paidSummary[0] || {};

    const dailyLookup = new Map(dailyGroups.map((row) => [row._id, row]));
    const dailyRevenue = Array.from({ length: range.numberOfDays }, (_, i) => {
      const day = new Date(range.start.getTime() + VN_OFFSET_MS + i * DAY_MS).toISOString().slice(0, 10);
      return {
        day,
        revenue: dailyLookup.get(day)?.revenue || 0,
        paidOrders: dailyLookup.get(day)?.paidOrders || 0,
      };
    });

    const monthlyLookup = new Map(monthlyGroups.map((row) => [row._id, row]));
    const monthlyRevenue = Array.from({ length: 12 }, (_, i) => ({
      month: i + 1,
      revenue: monthlyLookup.get(i + 1)?.revenue || 0,
      paidOrders: monthlyLookup.get(i + 1)?.paidOrders || 0,
    }));

    return res.json({
      success: true,
      period: {
        from: range.from, to: range.to, year: range.year,
        timeZone: TIME_ZONE,
        // Do Order chưa có paidAt, biểu đồ phân kỳ theo NGÀY TẠO ĐƠN, không phải ngày nhận tiền.
        revenueBasis: 'Đơn tạo trong kỳ, đã hoàn thành và xác nhận thu COD',
      },
      summary: {
        totalOrders,
        paidOrders: summary.paidOrders || 0,
        revenue: summary.revenue || 0,
        productRevenue: summary.productRevenue || 0,
        shippingRevenue: summary.shippingRevenue || 0,
        averagePaidOrder: summary.paidOrders ? Math.round(summary.revenue / summary.paidOrders) : 0,
        activeProducts,
        lowStockTotal,
      },
      statusCounts,
      dailyRevenue,
      monthlyRevenue,
      topProducts: topGroups.map((row) => ({
        productId: String(row._id),
        sku: row.sku,
        name: row.name,
        size: row.size,
        quantity: row.quantity,
        salesValue: row.salesValue,
      })),
      lowStockProducts: lowStockProducts.map((product) => ({
        id: String(product._id),
        sku: product.sku,
        name: product.name,
        brand: product.brand,
        size: product.size,
        stock: product.stock,
      })),
    });
  } catch (error) {
    next(error);
  }
}
