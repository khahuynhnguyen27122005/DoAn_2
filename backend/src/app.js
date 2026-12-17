
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';

// API hệ thống
import healthRoutes from './routes/healthRoutes.js';

// API xác thực và người dùng
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';

// API cửa hàng
import productRoutes from './routes/productRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import favoriteRoutes from './routes/favoriteRoutes.js';

// API đánh giá
import reviewRoutes from './routes/reviewRoutes.js';

// API thông báo
import notificationRoutes from './routes/notificationRoutes.js';

// API AI
import aiRoutes from './routes/aiRoutes.js';

// API quản lý đơn hàng
import managementOrderRoutes from './routes/managementOrderRoutes.js';

// API Admin
import adminDashboardRoutes from './routes/adminDashboardRoutes.js';
import adminProductRoutes from './routes/adminProductRoutes.js';
import adminReportRoutes from './routes/adminReportRoutes.js';

// API Staff
import createStaffRouter from './routes/staffRoutes.js';

// Models
import Product from './models/Product.js';
import User from './models/User.js';

// Middleware xác thực
import { protect } from './middleware/auth.js';

// Middleware xử lý lỗi
import {
  notFound,
  errorHandler
} from './middleware/errorHandler.js';

const app = express();

// ==========================================
// 1. MIDDLEWARE
// ==========================================

app.use(helmet());

app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true
  })
);

app.use(express.json());
app.use(cookieParser());

if (process.env.NODE_ENV !== 'production') {
  app.use(morgan('dev'));
}

// ==========================================
// 2. API HỆ THỐNG
// ==========================================

app.use('/api/health', healthRoutes);

// ==========================================
// 3. API XÁC THỰC VÀ TÀI KHOẢN
// ==========================================

app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);

// ==========================================
// 4. API CỬA HÀNG
// ==========================================

app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/favorites', favoriteRoutes);

// ==========================================
// 5. API ĐÁNH GIÁ
// ==========================================

app.use('/api/reviews', reviewRoutes);

// ==========================================
// 6. API THÔNG BÁO
// ==========================================

app.use('/api/notifications', notificationRoutes);

// ==========================================
// 7. API AI TƯ VẤN
// ==========================================

app.use('/api/ai', aiRoutes);

// ==========================================
// 8. API QUẢN LÝ ĐƠN HÀNG
// ==========================================

app.use(
  '/api/management/orders',
  managementOrderRoutes
);

// ==========================================
// 9. API ADMIN
// ==========================================

app.use(
  '/api/admin/dashboard',
  adminDashboardRoutes
);

app.use(
  '/api/admin/products',
  adminProductRoutes
);

app.use(
  '/api/admin/reports',
  adminReportRoutes
);

// ==========================================
// 10. API STAFF
// ==========================================

app.use(
  '/api/staff',
  createStaffRouter({
    protect,
    Product,
    User
  })
);

// ==========================================
// 11. XỬ LÝ LỖI
// ==========================================

app.use(notFound);
app.use(errorHandler);

export default app;
