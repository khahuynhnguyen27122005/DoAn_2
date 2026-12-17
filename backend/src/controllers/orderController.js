import crypto from 'node:crypto';
import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Order from '../models/Order.js';
import { recordOrderNotification } from '../services/orderNotifications.js';

class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

const objectIdPattern = /^[a-f\d]{24}$/i;
const shippingFee = (subtotal) => (subtotal >= 1_500_000 ? 0 : 30_000);

function getOrderForClient(order) {
  return {
    id: String(order._id),
    code: order.code,
    createdAt: order.createdAt,
    status: order.status,
    customer: order.customer,
    items: order.items.map((item) => ({
      productId: String(item.productId),
      sku: item.sku,
      name: item.name,
      size: item.size,
      image: item.image,
      price: item.unitPrice,
      quantity: item.quantity,
      lineTotal: item.lineTotal,
    })),
    subtotal: order.subtotal,
    shipping: order.shipping,
    total: order.total,
    paymentMethod: order.paymentMethod,
    paymentStatus: order.paymentStatus,
    paidAt: order.paidAt || null,
    cancellationReason: order.cancellationReason || '',
    cancelledAt: order.cancelledAt || null,
  };
}

function validateInput(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new RequestError(400, 'Dữ liệu đặt hàng không hợp lệ.');
  }
  const { customer, items, paymentMethod = 'COD' } = body;
  if (!['COD', 'BANK_QR'].includes(paymentMethod)) {
    throw new RequestError(400, 'Phương thức thanh toán không hợp lệ.');
  }
  if (!customer || typeof customer !== 'object' || Array.isArray(customer)) {
    throw new RequestError(400, 'Thiếu thông tin người nhận.');
  }
  if (!Array.isArray(items) || items.length < 1 || items.length > 30) {
    throw new RequestError(400, 'Giỏ hàng phải có 1–30 loại sản phẩm.');
  }
  const name = typeof customer.name === 'string' ? customer.name.trim() : '';
  const phone = typeof customer.phone === 'string' ? customer.phone.replace(/\s/g, '') : '';
  const address = typeof customer.address === 'string' ? customer.address.trim() : '';
  const note = typeof customer.note === 'string' ? customer.note.trim() : '';
  if (name.length < 2 || name.length > 100 || !/^0\d{9}$/.test(phone)
      || address.length < 8 || address.length > 300 || note.length > 500) {
    throw new RequestError(400, 'Họ tên, số điện thoại, địa chỉ hoặc ghi chú chưa hợp lệ.');
  }

  const seen = new Set();
  const parsedItems = items.map((item) => {
    const id = typeof item?.id === 'string' ? item.id.trim() : '';
    const quantity = item?.quantity;
    if (!objectIdPattern.test(id) || !Number.isInteger(quantity) || quantity < 1 || quantity > 99) {
      throw new RequestError(400, 'Sản phẩm hoặc số lượng không hợp lệ.');
    }
    if (seen.has(id)) throw new RequestError(400, 'Sản phẩm bị lặp trong giỏ hàng.');
    seen.add(id);
    return { id, quantity };
  });
  return { customer: { name, phone, address, note }, items: parsedItems, paymentMethod };
}

// Mọi đơn mới phải thuộc tài khoản customer đã xác thực.
// Giữ cả hai đường dẫn POST để tương thích client cũ; cả hai đều cần protect.
export async function createOrder(req, res, next) {
  let session;
  try {
    if (!req.user?._id) throw new RequestError(401, 'Vui lòng đăng nhập để đặt hàng.');
    if (req.user.role !== 'customer' || req.user.status === 'blocked') {
      throw new RequestError(403, 'Chỉ tài khoản khách hàng đang hoạt động được đặt hàng.');
    }
    const input = validateInput(req.body);
    const token = crypto.randomBytes(32).toString('hex');
    const lookupTokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const code = `SC${new Date().toISOString().replace(/\D/g, '').slice(0, 14)}${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const userId = req.user._id; // KHÔNG nhận userId từ req.body.

    session = await mongoose.startSession();
    let savedOrder;

    await session.withTransaction(async () => {
      const products = await Product.find({
        _id: { $in: input.items.map((item) => item.id) },
        isActive: true,
      }).session(session).lean();
      if (products.length !== input.items.length) {
        throw new RequestError(400, 'Có sản phẩm không còn kinh doanh. Hãy cập nhật giỏ hàng.');
      }
      const byId = new Map(products.map((product) => [String(product._id), product]));
      const lines = input.items.map(({ id, quantity }) => {
        const product = byId.get(id);
        if (!product || !Number.isSafeInteger(product.price) || product.price < 0) {
          throw new RequestError(400, 'Giá sản phẩm không hợp lệ.');
        }
        if (!Number.isInteger(product.stock) || product.stock < quantity) {
          throw new RequestError(409, `${product.name} không đủ hàng (${product.stock} còn lại).`);
        }
        return {
          productId: product._id,
          sku: product.sku,
          name: product.name,
          size: product.size,
          image: product.image || '',
          unitPrice: product.price,
          quantity,
          lineTotal: product.price * quantity,
        };
      });
      const subtotal = lines.reduce((sum, line) => sum + line.lineTotal, 0);
      if (!Number.isSafeInteger(subtotal)) throw new RequestError(400, 'Tổng tiền không hợp lệ.');
      const shipping = shippingFee(subtotal);

      for (const line of lines) {
        const result = await Product.updateOne(
          { _id: line.productId, isActive: true, stock: { $gte: line.quantity } },
          { $inc: { stock: -line.quantity } },
          { session }
        );
        if (result.modifiedCount !== 1) {
          throw new RequestError(409, `${line.name} vừa hết hàng. Vui lòng thử lại.`);
        }
      }

      const [order] = await Order.create([{
        code,
        userId,
        customer: input.customer,
        items: lines,
        subtotal,
        shipping,
        total: subtotal + shipping,
        paymentMethod: input.paymentMethod,
        paymentStatus: 'unpaid',
        status: 'pending',
        lookupTokenHash,
      }], { session });
      await recordOrderNotification(order, 'pending', session);
      savedOrder = order;
    });

    const response = {
      success: true,
      message: input.paymentMethod === 'BANK_QR'
        ? 'Đã tạo đơn. Vui lòng chuyển khoản đúng số tiền và nội dung, sau đó chờ xác nhận.'
        : 'Đã tạo đơn hàng, đang chờ xác nhận. Chưa thanh toán.',
      order: getOrderForClient(savedOrder),
    };
    // Đơn mới chỉ xem qua tài khoản; giữ hash để tương thích schema hiện tại.
    return res.status(201).json(response);
  } catch (error) {
    if (error instanceof RequestError) {
      return res.status(error.status).json({ success: false, message: error.message });
    }
    next(error);
  } finally {
    if (session) await session.endSession();
  }
}

// MỚI: chỉ lấy đơn của người đang đăng nhập từ JWT cookie.
export async function listMyOrders(req, res, next) {
  try {
    res.set('Cache-Control', 'private, no-store');
    const orders = await Order.find({ userId: req.user._id }).read('primary')
      .sort({ createdAt: -1 })
      .limit(100);
    return res.json({ success: true, orders: orders.map(getOrderForClient) });
  } catch (error) {
    next(error);
  }
}

// Giữ nguyên tra cứu đơn khách bằng secret token đã lưu trên trình duyệt.
export async function getGuestOrder(req, res, next) {
  try {
    if (!objectIdPattern.test(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng.' });
    }
    const token = req.get('X-Order-Token');
    if (!token || !/^[a-f\d]{64}$/i.test(token)) {
      return res.status(403).json({ success: false, message: 'Thiếu mã tra cứu đơn hàng.' });
    }
    const order = await Order.findOne({ _id: req.params.id, userId: null }).select('+lookupTokenHash');
    if (!order) return res.status(404).json({ success: false, message: 'Không tìm thấy đơn hàng.' });
    const supplied = crypto.createHash('sha256').update(token).digest();
    const expected = Buffer.from(order.lookupTokenHash, 'hex');
    if (expected.length !== supplied.length || !crypto.timingSafeEqual(expected, supplied)) {
      return res.status(403).json({ success: false, message: 'Mã tra cứu không hợp lệ.' });
    }
    return res.json({ success: true, order: getOrderForClient(order) });
  } catch (error) {
    next(error);
  }
}


// PATCH /api/orders/:id/cancel — chỉ chủ đơn đã đăng nhập được hủy.
// QR tĩnh: unpaid chỉ nghĩa là chưa được đối soát, không chứng minh chưa chuyển tiền.
export async function cancelMyOrder(req, res, next) {
  let session;
  try {
    if (!req.user?._id || req.user.role !== 'customer' || req.user.status === 'blocked') {
      throw new RequestError(403, 'Chỉ khách hàng đăng nhập được sử dụng chức năng này.');
    }
    const id = req.params.id;
    if (!objectIdPattern.test(id || '')) {
      throw new RequestError(400, 'ID đơn hàng không hợp lệ.');
    }
    const reason = typeof req.body?.reason === 'string' ? req.body.reason.trim() : '';
    if (!reason || reason.length > 300) {
      throw new RequestError(400, 'Vui lòng nhập lý do hủy (1–300 ký tự).');
    }
    session = await mongoose.startSession();
    let updatedOrder;
    await session.withTransaction(async () => {
      const order = await Order.findOne({ _id: id, userId: req.user._id }).session(session);
      if (!order) throw new RequestError(404, 'Không tìm thấy đơn thuộc tài khoản của bạn.');
      if (order.status !== 'pending') {
        throw new RequestError(409, `Không thể hủy đơn: trạng thái hiện tại là ${order.status}. Chỉ đơn chờ xác nhận mới được hủy.`);
      }
      if (order.paymentStatus !== 'unpaid') {
        throw new RequestError(409, 'Đơn đã được ghi nhận thanh toán. Vui lòng liên hệ cửa hàng.');
      }
      if (order.paymentMethod === 'BANK_QR' && req.body?.notTransferred !== true) {
        throw new RequestError(409, 'Nếu đã chuyển khoản hoặc chưa chắc chắn, hãy liên hệ cửa hàng để đối soát.');
      }
      const changed = await Order.findOneAndUpdate(
        { _id: id, userId: req.user._id, status: 'pending', paymentStatus: 'unpaid', paymentMethod: order.paymentMethod },
        { $set: { status: 'cancelled', cancellationReason: reason, cancelledAt: new Date() } },
        { new: true, session, runValidators: true },
      );
      if (!changed) throw new RequestError(409, 'Đơn vừa được thay đổi. Vui lòng tải lại.');
      // Cùng transaction với cập nhật đơn: không hoàn kho nếu hủy thất bại.
      for (const item of order.items) {
        const result = await Product.updateOne(
          { _id: item.productId },
          { $inc: { stock: item.quantity } },
          { session },
        );
        if (result.matchedCount !== 1) {
          throw new RequestError(409, `Không thể hoàn kho cho sản phẩm ${item.sku}. Hãy liên hệ cửa hàng.`);
        }
      }
      await recordOrderNotification(changed, 'cancelled', session);
      updatedOrder = changed;
    });
    return res.json({ success: true, message: 'Đã hủy đơn hàng và hoàn tồn kho.', order: getOrderForClient(updatedOrder) });
  } catch (error) {
    if (error instanceof RequestError) {
      return res.status(error.status).json({ success: false, message: error.message });
    }
    return next(error);
  } finally {
    if (session) await session.endSession();
  }
}
