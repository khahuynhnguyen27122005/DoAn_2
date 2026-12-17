import mongoose from 'mongoose';
import Notification from '../models/Notification.js';

const messages = {
  pending: ['Đặt hàng thành công', code => `Đơn ${code} đang chờ cửa hàng xác nhận.`],
  confirmed: ['Đơn hàng đã được xác nhận', code => `Đơn ${code} đang được chuẩn bị.`],
  shipping: ['Đơn hàng đang giao', code => `Đơn ${code} đã bắt đầu giao đến bạn.`],
  completed: ['Đơn hàng đã hoàn thành', code => `Đơn ${code} đã hoàn thành. Hãy vào lịch sử đơn hàng để đánh giá nước hoa nhé!`],
  cancelled: ['Đơn hàng đã hủy', code => `Đơn ${code} đã được hủy.`],
  paid: ['Đã ghi nhận thanh toán', code => `Cửa hàng đã xác nhận thanh toán đơn ${code}.`],
};

// Gọi trong transaction của đơn hàng. Một sự kiện chỉ có một ID ổn định.
export async function recordOrderNotification(order, type, session) {
  if (!order?.userId) return; // Không có thông báo tài khoản cho đơn vãng lai.
  const template = messages[type];
  if (!template || !session) throw new Error('Invalid notification event/session');
  await Notification.updateOne(
    { _id: `${order._id}:${type}` },
    { $setOnInsert: { userId: order.userId, orderId: order._id, orderCode: order.code, type, title: template[0], message: template[1](order.code), readAt: null, createdAt: new Date(), updatedAt: new Date() } },
    { upsert: true, session, runValidators: true, timestamps: false, setDefaultsOnInsert: false },
  );
}

// Thanh toán cũ dùng findOneAndUpdate; bọc cùng transaction với thông báo.
export async function updateOrderWithNotification(update, type) {
  const session = await mongoose.startSession();
  try {
    let order;
    await session.withTransaction(async () => {
      order = await update(session);
      if (order) await recordOrderNotification(order, type, session);
    });
    return order;
  } finally { await session.endSession(); }
}
