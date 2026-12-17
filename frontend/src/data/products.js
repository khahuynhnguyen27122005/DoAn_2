// Du lieu demo Giai doan 3. Buoc tiep theo: thay bang API MongoDB Atlas.
export const PRODUCTS = [
  { id: 1, name: 'Scentify Aurora', brand: 'Scentify', gender: 'Nữ', scent: 'Hương hoa', size: '50ml', price: 890000, notes: 'Hoa nhài, hoa hồng, xạ hương', description: 'Hương thơm thanh lịch, nhẹ nhàng, phù hợp sử dụng hằng ngày.', image: '/products/aurora.jpg', bg: 'bg-[#f2e5e2]' },
  { id: 2, name: 'Scentify Ocean', brand: 'Scentify', gender: 'Nam', scent: 'Tươi mát', size: '100ml', price: 1250000, notes: 'Cam bergamot, hương biển, gỗ tuyết tùng', description: 'Hương thơm tươi mát, năng động, phù hợp môi trường công sở.', image: '/products/ocean.jpg', bg: 'bg-[#e3eeeb]' },
  { id: 3, name: 'Maison Aube Rose', brand: 'Maison Aube', gender: 'Nữ', scent: 'Hương hoa', size: '50ml', price: 1590000, notes: 'Hoa hồng, mẫu đơn, vanilla', description: 'Hương hoa nữ tính kết hợp với nét ngọt ngào tinh tế.', image: '/products/rose.jpg', bg: 'bg-[#f3e5e4]' },
  { id: 4, name: 'Atelier Midnight', brand: 'Atelier', gender: 'Nam', scent: 'Gỗ', size: '100ml', price: 2190000, notes: 'Gỗ đàn hương, hổ phách, tiêu đen', description: 'Hương gỗ trầm ấm dành cho phong cách lịch lãm.', image: '/products/midnight.jpg', bg: 'bg-[#e9e3db]' },
  { id: 5, name: 'Scentify Citrus', brand: 'Scentify', gender: 'Unisex', scent: 'Tươi mát', size: '50ml', price: 790000, notes: 'Chanh vàng, cam, trà xanh', description: 'Mùi hương tươi sáng, dễ sử dụng cho mọi phong cách.', image: '/products/citrus.jpg', bg: 'bg-[#f1ebd5]' },
  { id: 6, name: 'Maison Aube Vanilla', brand: 'Maison Aube', gender: 'Nữ', scent: 'Ngọt ngào', size: '75ml', price: 1890000, notes: 'Vanilla, caramel, xạ hương', description: 'Hương thơm ngọt ngào, ấm áp cho những buổi hẹn hò.', image: '/products/vanilla.jpg', bg: 'bg-[#f0e6d6]' },
  { id: 7, name: 'Atelier Forest', brand: 'Atelier', gender: 'Unisex', scent: 'Gỗ', size: '100ml', price: 2350000, notes: 'Gỗ tuyết tùng, rêu sồi, cỏ hương bài', description: 'Mùi hương thiên nhiên với sắc thái gỗ sâu lắng.', image: '/products/forest.jpg', bg: 'bg-[#e1e8de]' },
  { id: 8, name: 'Scentify Blossom', brand: 'Scentify', gender: 'Nữ', scent: 'Hương hoa', size: '50ml', price: 990000, notes: 'Hoa anh đào, lê, xạ hương trắng', description: 'Hương hoa trẻ trung, trong trẻo và tinh tế.', image: '/products/blossom.jpg', bg: 'bg-[#f1e2e6]' },
];

export const formatPrice = (number) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(number);

export const shippingFee = (subtotal) => (subtotal >= 1500000 ? 0 : 30000);
