import mongoose from 'mongoose';
import Order from '../models/Order.js';
import { recordOrderNotification, updateOrderWithNotification } from '../services/orderNotifications.js';
import Product from '../models/Product.js';

const STATUS = ['pending', 'confirmed', 'shipping', 'completed', 'cancelled'];
const TRANSITIONS = {
  pending: ['confirmed', 'cancelled'],
  confirmed: ['shipping', 'cancelled'],
  shipping: ['completed'],
  completed: [],
  cancelled: [],
};

class OrderActionError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

function sendErrorOrNext(error, res, next) {
  if (error instanceof OrderActionError) {
    return res.status(error.statusCode).json({ success: false, message: error.message });
  }
  return next(error);
}

function toOrderDTO(order) {
  const o = order.toObject ? order.toObject() : order;
  return {
    id: String(o._id),
    code: o.code,
    userId: o.userId ? String(o.userId) : null,
    customer: o.customer,
    items: (o.items || []).map((i) => ({
      productId: String(i.productId), sku: i.sku, name: i.name,
      size: i.size, image: i.image, unitPrice: i.unitPrice,
      quantity: i.quantity, lineTotal: i.lineTotal,
    })),
    subtotal: o.subtotal,
    shipping: o.shipping,
    total: o.total,
    status: o.status,
    paymentMethod: o.paymentMethod,
    paymentStatus: o.paymentStatus,
    paidAt: o.paidAt || null,
    bankTransferReference: o.bankTransferReference || '',
    createdAt: o.createdAt,
    updatedAt: o.updatedAt,
  };
}

// GET /api/management/orders?page=1&limit=10&status=pending&q=SC...
export async function listManagementOrders(req, res, next) {
  try {
    const page = Math.max(1, Math.min(100000, Number.parseInt(req.query.page, 10) || 1));
    const limit = Math.max(1, Math.min(30, Number.parseInt(req.query.limit, 10) || 10));
    const status = typeof req.query.status === 'string' ? req.query.status : '';
    const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';

    if (status && !STATUS.includes(status)) {
      return res.status(400).json({ success: false, message: 'Trạng thái lọc không hợp lệ.' });
    }
    if (q.length > 80) {
      return res.status(400).json({ success: false, message: 'Từ khóa tìm kiếm quá dài.' });
    }

    const filter = {};
    if (status) filter.status = status;
    if (q) {
      const safe = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(safe, 'i');
      filter.$or = [
        { code: regex },
        { 'customer.name': regex },
        { 'customer.phone': regex },
      ];
    }

    const [total, orders] = await Promise.all([
      Order.countDocuments(filter),
      Order.find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
    ]);

    return res.json({
      success: true,
      orders: orders.map(toOrderDTO),
      pagination: { page, limit, total, pages: Math.max(1, Math.ceil(total / limit)) },
    });
  } catch (error) {
    next(error);
  }
}

// PATCH /api/management/orders/:id/status { "status": "confirmed" }
// Cho phép: pending -> confirmed -> shipping -> completed.
// Hủy chỉ ở pending hoặc confirmed, và chỉ khi chưa thanh toán.
// Hủy và hoàn tồn kho nằm CÙNG một MongoDB transaction.
export async function changeManagementOrderStatus(req, res, next) {
  let session;
  try {
    const id = req.params.id;
    if (!mongoose.isValidObjectId(id)) {
      throw new OrderActionError(400, 'ID đơn hàng không hợp lệ.');
    }
    const target = req.body?.status;
    if (!req.body || Array.isArray(req.body) || Object.keys(req.body).length !== 1 || !STATUS.includes(target)) {
      throw new OrderActionError(400, 'Trạng thái yêu cầu không hợp lệ.');
    }

    session = await mongoose.startSession();
    let updatedOrder = null;
    await session.withTransaction(async () => {
      const order = await Order.findById(id).session(session);
      if (!order) throw new OrderActionError(404, 'Không tìm thấy đơn hàng.');
      if (!TRANSITIONS[order.status]?.includes(target)) {
        throw new OrderActionError(409, `Không thể chuyển từ ${order.status} sang ${target}.`);
      }
      if (order.paymentMethod === 'BANK_QR' && order.paymentStatus !== 'paid' && ['shipping', 'completed'].includes(target)) {
        throw new OrderActionError(409, 'Đơn chuyển khoản QR phải được đối soát và xác nhận đã thu tiền trước khi giao.');
      }
      if (target === 'cancelled' && order.paymentStatus !== 'unpaid') {
        throw new OrderActionError(409, 'Đơn đã thanh toán: cần quy trình hoàn tiền riêng trước khi hủy.');
      }

      // Điều kiện trạng thái trong câu UPDATE chống gửi lặp / xử lý đồng thời.
      const changed = await Order.findOneAndUpdate(
        { _id: order._id, status: order.status, paymentStatus: order.paymentStatus },
        { $set: { status: target } },
        { new: true, session, runValidators: true },
      );
      if (!changed) throw new OrderActionError(409, 'Đơn vừa được thay đổi. Vui lòng tải lại.');

      if (target === 'cancelled') {
        for (const item of order.items) {
          const result = await Product.updateOne(
            { _id: item.productId },
            { $inc: { stock: item.quantity } },
            { session },
          );
          if (result.matchedCount !== 1) {
            // Rollback cả hủy đơn lẫn các bước hoàn kho trước đó.
            throw new OrderActionError(409, `Không thể hoàn kho cho sản phẩm ${item.sku}. Kiểm tra dữ liệu sản phẩm.`);
          }
        }
      }
      await recordOrderNotification(changed, target, session);
      updatedOrder = changed;
    });

    return res.json({ success: true, message: target === 'cancelled' ? 'Đã hủy đơn và hoàn tồn kho.' : 'Đã cập nhật trạng thái đơn hàng.', order: toOrderDTO(updatedOrder) });
  } catch (error) {
    return sendErrorOrNext(error, res, next);
  } finally {
    if (session) await session.endSession();
  }
}

// PATCH /api/management/orders/:id/collect-cod
// Chỉ đánh dấu 'paid' sau khi đơn hoàn thành và nhân viên xác nhận đã thu tiền COD.
export async function confirmCollectedCOD(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw new OrderActionError(400, 'ID đơn hàng không hợp lệ.');
    }
    const order = await updateOrderWithNotification((session) => Order.findOneAndUpdate(
      {
        _id: req.params.id,
        paymentMethod: 'COD',
        paymentStatus: 'unpaid',
        status: 'completed',
      },
      { $set: { paymentStatus: 'paid', paidAt: new Date(), paidBy: req.user._id } },
      { new: true, runValidators: true, session },
    ), 'paid');
    if (!order) {
      throw new OrderActionError(409, 'Chỉ xác nhận thu COD cho đơn hoàn thành, chưa thanh toán.');
    }
    return res.json({ success: true, message: 'Đã xác nhận thu tiền COD.', order: toOrderDTO(order) });
  } catch (error) {
    return sendErrorOrNext(error, res, next);
  }
}


// PATCH /api/management/orders/:id/confirm-transfer
// Chỉ Admin/Staff sau khi ĐỐI CHIẾU GIAO DỊCH THỰC TẾ mới gọi API này.
// Người mua không có route tự xác nhận và không được gửi trạng thái 'paid' khi đặt hàng.
export async function confirmBankTransfer(req, res, next) {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      throw new OrderActionError(400, 'ID đơn hàng không hợp lệ.');
    }
    if (req.body?.verified !== true) {
      throw new OrderActionError(400, 'Vui lòng xác nhận đã kiểm tra và nhận đủ tiền chuyển khoản.');
    }
    const reference = typeof req.body?.bankTransferReference === 'string'
      ? req.body.bankTransferReference.trim() : '';
    if (reference.length > 0 && (reference.length < 4 || reference.length > 100)) {
      throw new OrderActionError(400, 'Mã giao dịch nếu nhập phải dài 4–100 ký tự.');
    }
    const paymentData = {
      paymentStatus: 'paid',
      paidAt: new Date(),
      paidBy: req.user._id,
    };
    if (reference) {
      paymentData.bankTransferReference = reference;
    }
    const order = await updateOrderWithNotification(
      (session) => Order.findOneAndUpdate(
        {
          _id: req.params.id,
          paymentMethod: 'BANK_QR',
          paymentStatus: 'unpaid',
          status: { $in: ['pending', 'confirmed'] },
        },
        { $set: paymentData },
        { new: true, runValidators: true, session },
      ),
      'paid',
    );
    if (!order) {
      throw new OrderActionError(409, 'Đơn không tồn tại, đã thanh toán hoặc đã hủy. Vui lòng tải lại.');
    }
    return res.status(200).json({
      success: true,
      message: 'Đã xác nhận nhận tiền chuyển khoản QR thành công.',
      order: toOrderDTO(order),
    });
  } catch (error) {
    return sendErrorOrNext(error, res, next);
  }
}
