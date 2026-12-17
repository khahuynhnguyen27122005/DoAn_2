// Chạy tại thư mục backend: node scripts/seedProducts.js
import 'dotenv/config';
import mongoose from 'mongoose';
import Product from '../src/models/Product.js';

const demoProducts = [
  { sku: 'SC-AURORA-50', name: 'Scentify Aurora', brand: 'Scentify', gender: 'Nữ', scent: 'Hương hoa', size: '50ml', price: 890000, notes: 'Hoa nhài, hoa hồng, xạ hương', description: 'Hương thơm thanh lịch, nhẹ nhàng, phù hợp sử dụng hằng ngày.', image: '/products/aurora.jpg', bg: 'bg-[#f2e5e2]', stock: 30 },
  { sku: 'SC-OCEAN-100', name: 'Scentify Ocean', brand: 'Scentify', gender: 'Nam', scent: 'Tươi mát', size: '100ml', price: 1250000, notes: 'Cam bergamot, hương biển, gỗ tuyết tùng', description: 'Hương thơm tươi mát, năng động, phù hợp môi trường công sở.', image: '/products/ocean.jpg', bg: 'bg-[#e3eeeb]', stock: 20 },
  { sku: 'MA-ROSE-50', name: 'Maison Aube Rose', brand: 'Maison Aube', gender: 'Nữ', scent: 'Hương hoa', size: '50ml', price: 1590000, notes: 'Hoa hồng, mẫu đơn, vanilla', description: 'Hương hoa nữ tính kết hợp với nét ngọt ngào tinh tế.', image: '/products/rose.jpg', bg: 'bg-[#f3e5e4]', stock: 25 },
  { sku: 'AT-MID-100', name: 'Atelier Midnight', brand: 'Atelier', gender: 'Nam', scent: 'Gỗ', size: '100ml', price: 2190000, notes: 'Gỗ đàn hương, hổ phách, tiêu đen', description: 'Hương gỗ trầm ấm dành cho phong cách lịch lãm.', image: '/products/midnight.jpg', bg: 'bg-[#e9e3db]', stock: 12 },
  { sku: 'SC-CITRUS-50', name: 'Scentify Citrus', brand: 'Scentify', gender: 'Unisex', scent: 'Tươi mát', size: '50ml', price: 790000, notes: 'Chanh vàng, cam, trà xanh', description: 'Mùi hương tươi sáng, dễ sử dụng cho mọi phong cách.', image: '/products/citrus.jpg', bg: 'bg-[#f1ebd5]', stock: 40 },
  { sku: 'MA-VAN-75', name: 'Maison Aube Vanilla', brand: 'Maison Aube', gender: 'Nữ', scent: 'Ngọt ngào', size: '75ml', price: 1890000, notes: 'Vanilla, caramel, xạ hương', description: 'Hương thơm ngọt ngào, ấm áp cho những buổi hẹn hò.', image: '/products/vanilla.jpg', bg: 'bg-[#f0e6d6]', stock: 15 },
  { sku: 'AT-FOREST-100', name: 'Atelier Forest', brand: 'Atelier', gender: 'Unisex', scent: 'Gỗ', size: '100ml', price: 2350000, notes: 'Gỗ tuyết tùng, rêu sồi, cỏ hương bài', description: 'Mùi hương thiên nhiên với sắc thái gỗ sâu lắng.', image: '/products/forest.jpg', bg: 'bg-[#e1e8de]', stock: 18 },
  { sku: 'SC-BLOSSOM-50', name: 'Scentify Blossom', brand: 'Scentify', gender: 'Nữ', scent: 'Hương hoa', size: '50ml', price: 990000, notes: 'Hoa anh đào, lê, xạ hương trắng', description: 'Hương hoa trẻ trung, trong trẻo và tinh tế.', image: '/products/blossom.jpg', bg: 'bg-[#f1e2e6]', stock: 22 },
];

async function main() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error('Thiếu MONGODB_URI trong backend/.env');

  await mongoose.connect(uri);
  console.log('Đã kết nối database:', mongoose.connection.name);
  if (mongoose.connection.name === 'test') {
    throw new Error('Database đang là test. Hãy sửa MONGODB_URI để dùng database scentify (hoặc tên database bạn đã chọn).');
  }

  // Chỉ tạo SKU chưa tồn tại, không xóa/sửa dữ liệu đã có.
  const actions = demoProducts.map((item) => ({
    updateOne: {
      filter: { sku: item.sku },
      update: { $setOnInsert: item },
      upsert: true,
    },
  }));
  const result = await Product.bulkWrite(actions);
  console.log(`Đã thêm ${result.upsertedCount} sản phẩm mới. Tổng bản ghi có thể xem: ${await Product.countDocuments()}`);
}

try {
  await main();
} catch (error) {
  console.error('Không seed được:', error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
