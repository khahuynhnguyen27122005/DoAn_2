import { Routes, Route } from 'react-router-dom';

// Context
import { AuthProvider } from './context/AuthContext';
import { ShopProvider } from './context/ShopContext';

// Layout và các trang khách hàng
import Layout from './components/layout/Layout';
import HomePage from './pages/HomePage';
import ProductsPage from './pages/ProductsPage';
import ProductDetailPage from './pages/ProductDetailPage';
import CartPage from './pages/CartPage';
import CheckoutPage from './pages/CheckoutPage';
import PaymentPage from './pages/PaymentPage';
import OrderHistoryPage from './pages/OrderHistoryPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import AccountPage from './pages/AccountPage';
import FavoritesPage from './pages/FavoritesPage';
import AiFinderPage from './pages/AiFinderPage';
import AboutPage from './pages/AboutPage';
import NotFoundPage from './pages/NotFoundPage';
import ProtectedRoute from './components/auth/ProtectedRoute';

// Admin
import AdminRoute from './components/admin/AdminRoute';
import AdminLayout from './components/admin/AdminLayout';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminProductsPage from './pages/admin/AdminProductsPage';
import AdminOrdersPage from './pages/admin/AdminOrdersPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminReviewsPage from './pages/admin/AdminReviewsPage';
import AdminReportsPage from './pages/admin/AdminReportsPage';

// Staff
import StaffRoute from './components/staff/StaffRoute';
import StaffLayout from './components/staff/StaffLayout';
import StaffDashboardPage from './pages/staff/StaffDashboardPage';
import StaffOrdersPage from './pages/staff/StaffOrdersPage';
import StaffProductsPage from './pages/staff/StaffProductsPage';
import StaffPaymentsPage from './pages/staff/StaffPaymentsPage';
import StaffCustomersPage from './pages/staff/StaffCustomersPage';

function AdminPages() {
  return (
    <Routes>
      <Route index element={<AdminDashboardPage />} />
      <Route path="products" element={<AdminProductsPage />} />
      <Route path="orders" element={<AdminOrdersPage />} />
      <Route path="customers" element={<AdminUsersPage key="customer" view="customer" />} />
      <Route path="staff" element={<AdminUsersPage key="staff" view="staff" />} />
      <Route path="reports" element={<AdminReportsPage />} />
      <Route path="reviews" element={<AdminReviewsPage />} />
      <Route path="*" element={<div className="rounded-xl bg-white p-8">Trang quản trị không tồn tại.</div>} />
    </Routes>
  );
}

function StaffPages() {
  return (
    <Routes>
      <Route index element={<StaffDashboardPage />} />
      <Route path="dashboard" element={<StaffDashboardPage />} />
      <Route path="orders" element={<StaffOrdersPage />} />
      <Route path="products" element={<StaffProductsPage key="products" />} />
      <Route path="inventory" element={<StaffProductsPage key="inventory" inventory />} />
      <Route path="payments" element={<StaffPaymentsPage />} />
      <Route path="customers" element={<StaffCustomersPage />} />
      <Route path="*" element={<div className="rounded-xl bg-white p-8">Trang nhân viên không tồn tại.</div>} />
    </Routes>
  );
}

function StorefrontRoutes() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/products" element={<ProductsPage />} />
        <Route path="/products/:id" element={<ProductDetailPage />} />
        <Route path="/cart" element={<CartPage />} />
        <Route path="/checkout" element={<CheckoutPage />} />
        <Route path="/payment/:orderId" element={<PaymentPage />} />
        <Route path="/orders" element={<OrderHistoryPage />} />
        <Route path="/my-orders" element={<OrderHistoryPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/account" element={<ProtectedRoute><AccountPage /></ProtectedRoute>} />
        <Route path="/ai-finder" element={<AiFinderPage />} />
        <Route path="/about" element={<AboutPage />} />
        <Route path="/favorites" element={<FavoritesPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Layout>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ShopProvider>
        <Routes>
          <Route path="/admin/*" element={
            <AdminRoute><AdminLayout><AdminPages /></AdminLayout></AdminRoute>
          } />
          <Route path="/staff/*" element={
            <StaffRoute><StaffLayout><StaffPages /></StaffLayout></StaffRoute>
          } />
          <Route path="/*" element={<StorefrontRoutes />} />
        </Routes>
      </ShopProvider>
    </AuthProvider>
  );
}
