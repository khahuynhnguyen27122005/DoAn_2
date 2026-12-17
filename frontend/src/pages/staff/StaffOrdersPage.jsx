import AdminOrdersPage from '../admin/AdminOrdersPage';

// Dùng chung màn hình xử lý đơn, nhưng truy cập tại /staff/orders với quyền staff.
export default function StaffOrdersPage() {
  return <AdminOrdersPage staffMode />;
}
