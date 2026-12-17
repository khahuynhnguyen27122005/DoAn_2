
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import User from '../models/User.js';

// Thống kê tổng quan cho Dashboard Admin
export const getDashboardOverview = async (req, res, next) => {
  try {
    const [
      totalProducts,
      totalOrders,
      pendingOrders,
      totalCustomers,
      totalStaff,
      lowStockProducts,
      revenueResult,
      recentOrders
    ] = await Promise.all([
      // Tổng số sản phẩm
      Product.countDocuments(),

      // Tổng đơn hàng
      Order.countDocuments(),

      // Đơn đang chờ xác nhận
      Order.countDocuments({ status: 'pending' }),

      // Tổng khách hàng
      User.countDocuments({ role: 'customer' }),

      // Tổng nhân viên
      User.countDocuments({ role: 'staff' }),

      // Sản phẩm còn ít hàng
      Product.countDocuments({
        isActive: true,
        stock: { $lte: 5 }
      }),

      // Doanh thu từ đơn đã thanh toán
      Order.aggregate([
        {
          $match: {
            paymentStatus: 'paid',
            status: { $ne: 'cancelled' }
          }
        },
        {
          $group: {
            _id: null,
            total: { $sum: '$total' }
          }
        }
      ]),

      // 5 đơn hàng gần nhất
      Order.find()
        .sort({ createdAt: -1 })
        .limit(5)
        .select('code customer.name total status paymentStatus createdAt')
        .lean()
    ]);

    res.json({
      success: true,
      stats: {
        totalProducts,
        totalOrders,
        pendingOrders,
        totalCustomers,
        totalStaff,
        lowStockProducts,
        revenue: revenueResult[0]?.total ?? 0
      },
      recentOrders: recentOrders.map((order) => ({
        id: String(order._id),
        code: order.code,
        customerName: order.customer?.name ?? '',
        total: order.total,
        status: order.status,
        paymentStatus: order.paymentStatus,
        createdAt: order.createdAt
      }))
    });
  } catch (error) {
    next(error);
  }
};
