// Xử lý lỗi tập trung, trả JSON thống nhất:
export const notFound = (req, res) => {
  res.status(404).json({ success: false, message: `Không tìm thấy: ${req.originalUrl}` });
};

export const errorHandler = (err, req, res, next) => {
  const status = err.statusCode || 500;
  console.error(err);
  res.status(status).json({
    success: false,
    // Không trả chi tiết lỗi nội bộ ra client
    message: status === 500 ? 'Lỗi máy chủ' : err.message,
  });
};