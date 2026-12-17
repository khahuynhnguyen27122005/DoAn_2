import Notification from '../models/Notification.js';
const dto = n => ({ id: n._id, orderId: String(n.orderId), orderCode: n.orderCode, type: n.type, title: n.title, message: n.message, readAt: n.readAt, createdAt: n.createdAt });

export async function listNotifications(req, res, next) {
  try {
    const userId = req.user._id;
    const [rows, unreadCount] = await Promise.all([
      Notification.find({ userId }).sort({ createdAt: -1, _id: -1 }).limit(30).lean(),
      Notification.countDocuments({ userId, readAt: null }),
    ]);
    res.set('Cache-Control', 'no-store');
    return res.json({ notifications: rows.map(dto), unreadCount });
  } catch (error) { next(error); }
}
export async function readNotification(req, res, next) {
  try {
    const id = req.params.id;
    if (!/^[a-f\d]{24}:(pending|confirmed|shipping|completed|cancelled|paid)$/i.test(id)) return res.status(400).json({ message: 'Mã thông báo không hợp lệ.' });
    const filter = { _id: id, userId: req.user._id };
    const result = await Notification.updateOne({ ...filter, readAt: null }, { $set: { readAt: new Date() } });
    if (!result.matchedCount && !await Notification.exists(filter)) return res.status(404).json({ message: 'Không tìm thấy thông báo.' });
    return res.json({ success: true });
  } catch (error) { next(error); }
}
export async function readAllNotifications(req, res, next) {
  try {
    await Notification.updateMany({ userId: req.user._id, readAt: null }, { $set: { readAt: new Date() } });
    return res.json({ success: true });
  } catch (error) { next(error); }
}
