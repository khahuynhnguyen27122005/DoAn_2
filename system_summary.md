# Scentify — Tài liệu Reverse Engineering & UML

> **Phạm vi và độ tin cậy.** Tài liệu này được lập từ mã nguồn đang có trong workspace tại thời điểm khảo sát, không lấy README hoặc tên file làm bằng chứng duy nhất. Đường dẫn căn cứ là tương đối từ thư mục gốc; `Lx-Ly` là số dòng trong bản đang khảo sát. Tài liệu chỉ mô tả hành vi được chứng minh bởi mã, không khẳng định trạng thái dữ liệu MongoDB đang chạy.
>
> **Giới hạn khảo sát bảo mật:** không đọc nội dung `.env`/`frontend/.env`; không ghi lại bất kỳ giá trị credential nào. Những nhận định cần truy cập cấu hình runtime, MongoDB, tài khoản hoặc hệ thống triển khai thực tế được đánh dấu **UNVERIFIED**. Không đọc `node_modules`, `.git`, `dist` hoặc build output.
>
> **Worktree:** đã có nhiều thay đổi chưa commit trong source và package manifest trước khi tạo tài liệu. Các thay đổi đó được giữ nguyên; phân tích phản ánh trạng thái file hiện tại, không ngụ ý đó là baseline đã phát hành.

## Mục lục

1. [Tổng quan và kiến trúc](#1-tổng-quan-và-kiến-trúc)
2. [Cấu trúc thư mục, file và vai trò](#2-cấu-trúc-thư-mục-file-và-vai-trò)
3. [Tác nhân và ma trận quyền](#3-tác-nhân-và-ma-trận-quyền)
4. [Danh mục chức năng và Use Case](#4-danh-mục-chức-năng-và-use-case)
5. [Đặc tả Use Case](#5-đặc-tả-use-case)
6. [Association / Include / Extend / Generalization](#6-association--include--extend--generalization)
7. [MongoDB Models, schema và quan hệ](#7-mongodb-models-schema-và-quan-hệ)
8. [API inventory](#8-api-inventory)
9. [Luồng tuần tự để vẽ Sequence Diagram](#9-luồng-tuần-tự-để-vẽ-sequence-diagram)
10. [Luồng hoạt động để vẽ Activity Diagram](#10-luồng-hoạt-động-để-vẽ-activity-diagram)
11. [Quy tắc nghiệp vụ](#11-quy-tắc-nghiệp-vụ)
12. [State machine đơn hàng và thanh toán](#12-state-machine-đơn-hàng-và-thanh-toán)
13. [AI tư vấn nước hoa](#13-ai-tư-vấn-nước-hoa)
14. [Xác thực, phân quyền và bảo mật](#14-xác-thực-phân-quyền-và-bảo-mật)
15. [Kiến trúc triển khai](#15-kiến-trúc-triển-khai)
16. [Đề xuất sơ đồ UML cho báo cáo](#16-đề-xuất-sơ-đồ-uml-cho-báo-cáo)
17. [Mã PlantUML](#17-mã-plantuml)
18. [Bảng truy vết](#18-bảng-truy-vết)
19. [Chưa hoàn thiện, lỗi và bất nhất](#19-chưa-hoàn-thiện-lỗi-và-bất-nhất)
20. [Kiểm tra chéo và trạng thái xác minh](#20-kiểm-tra-chéo-và-trạng-thái-xác-minh)

---

## 1. Tổng quan và kiến trúc

### 1.1 Mục tiêu hệ thống quan sát được

Scentify là website bán nước hoa: duyệt danh mục, xem chi tiết, quản lý giỏ và yêu thích, tư vấn theo tiêu chí hoặc chat AI, đặt đơn từ tài khoản Customer, theo dõi/hủy đơn, hướng dẫn chuyển khoản QR tĩnh, quy trình xác nhận COD/chuyển khoản do nhân viên thực hiện, đánh giá sản phẩm, quản lý cửa hàng bằng Admin/Staff. Frontend gọi REST API Express; dữ liệu nghiệp vụ được lưu bằng Mongoose/MongoDB.

### 1.2 Stack theo dependency và mã thực tế

| Tầng | Công nghệ / cách dùng | Bằng chứng |
|---|---|---|
| Web client | React 19, React DOM, React Router 7, Axios, Vite 8, Tailwind CSS 4 và plugin Vite. Không thấy SSR. | `frontend/package.json` (scripts/dependencies); `frontend/vite.config.js:L1-L7`; `frontend/src/main.jsx:L1-L21` |
| API server | Node.js ES modules, Express 5; khởi tạo app, middleware, route và error handlers. | `backend/package.json`; `backend/server.js:L1-L8`; `backend/src/app.js:L1-L160` |
| Database | MongoDB qua Mongoose; schema, validator, index và transaction nằm trong `backend/src/models`, controllers/services. | `backend/src/config/db.js:L1-L14`; `backend/src/models/*.js` |
| Đăng nhập | JWT ký bằng `jsonwebtoken`, lưu trong cookie `httpOnly`, backend lấy token từ cookie. | `backend/src/utils/token.js:L1-L19`; `backend/src/middleware/auth.js:L1-L31` |
| Mật khẩu | `bcryptjs`; hash với cost 12 trong đăng ký/đổi mật khẩu/seed Admin. | `backend/src/controllers/authController.js:L9-L37`; `backend/src/controllers/userController.js:L26-L38`; `backend/src/scripts/seedAdmin.js` |
| AI | Hai luồng: ranking rule-based nội bộ và chat gọi Gemini từ backend, xác minh product ID với MongoDB, fallback rule/local. | `backend/src/controllers/aiController.js:L11-L86`; `backend/src/controllers/aiChatController.js:L1-L223`; `backend/src/services/geminiChatService.js:L1-L183`; `backend/src/services/recommendationEngine.js:L1-L116` |
| Bảo vệ HTTP | Helmet, CORS theo `CLIENT_URL`, JSON parser, cookie-parser, Morgan ngoài production, express-rate-limit. | `backend/src/app.js:L59-L73`; `backend/src/middleware/rateLimiters.js:L1-L9`; từng router có limiter riêng |
| Payment | COD hoặc thông tin chuyển khoản QR tĩnh; xác nhận thu/đối soát được Admin/Staff gọi thủ công. Không có cổng thanh toán, webhook hay tích hợp ngân hàng thể hiện trong source. | `backend/src/models/Order.js:L39-L45`; `backend/src/controllers/managementOrderController.js:L164-L235`; `frontend/src/pages/PaymentPage.jsx` |

### 1.3 Thành phần và biên tin cậy

```text
Browser (React SPA)
  ├─ Axios/fetch, cookie JWT HttpOnly gửi cùng request
  ├─ localStorage: cart; yêu thích guest; các guest-order reference legacy
  └─ UI Customer / Staff / Admin
       │ HTTP JSON, credentials
       ▼
Express API (backend/server.js → src/app.js)
  ├─ Router → protect/authorize/validator/rate limit → controller
  ├─ Service: tính gợi ý, Gemini, thông báo, JWT/public DTO
  └─ Mongoose models / MongoDB
       ├─ transaction đơn hàng + tồn kho + thông báo
       └─ Gemini REST API outbound (chỉ chat)

Static assets: frontend/public (ảnh sản phẩm, hero, QR image)
```

REST prefix được mount tại `backend/src/app.js:L79-L158`. Cookie CORS cần `credentials: true` và origin cấu hình `CLIENT_URL`. Frontend Axios mặc định `VITE_API_URL || http://localhost:5000/api`, bật `withCredentials` trong `frontend/src/services/api.js:L9-L16` và `frontend/src/context/AuthContext.jsx:L4-L8`. Staff fetch tự tính base URL trong `frontend/src/services/staffService.js:L1-L21`.

### 1.4 Bối cảnh và giới hạn

- Dữ liệu sản phẩm nguồn sự thật là MongoDB khi qua API. `frontend/src/data/products.js:L1-L11` còn danh sách demo 8 sản phẩm, nhưng các trang chính như `HomePage`, `ProductsPage`, `ProductDetailPage` gọi `fetchProducts`/`fetchProductById`; không xem export demo này là catalog runtime hiện tại.
- Giỏ được giữ ở localStorage trong `ShopContext`; đơn được tạo từ API trong checkout đang được App import. Giá/tồn kho phía server được đọc lại từ Product, không tin các giá trị trên client.
- Mongoose transaction được dùng trong tạo/hủy đơn và chuyển trạng thái hủy; triển khai MongoDB thực tế phải hỗ trợ transaction. **UNVERIFIED:** chưa đọc trạng thái/replica-set cấu hình của database đang chạy.
- Không có bằng chứng hiện tại về CI/CD, Docker, reverse proxy, cloud hosting, domain, TLS termination, backup/monitoring hoặc production topology.

## 2. Cấu trúc thư mục, file và vai trò

### 2.1 Backend

| Đường dẫn | Trách nhiệm / thành phần thực tế | Căn cứ |
|---|---|---|
| `backend/server.js` | Nạp dotenv, kết nối MongoDB rồi listen cổng `PORT` hoặc 5000. | `L1-L8` |
| `backend/src/app.js` | Tạo Express app; security/CORS/body/cookie/log middleware; mount toàn bộ API; cuối pipeline 404/error. | `L1-L160` |
| `backend/src/config/db.js` | `connectDB`: mongoose.connect; log host hoặc thoát process nếu lỗi. | `L1-L14` |
| `backend/src/models/User.js` | Tài khoản, role, status, preferences, timestamps. | `L1-L30` |
| `backend/src/models/Product.js` | Catalog, giá, tồn kho, trạng thái kinh doanh. | `L1-L20` |
| `backend/src/models/Order.js` | Đơn hàng, embedded customer/items, snapshot giá, status/payment và legacy lookup hash. | `L1-L53` |
| `backend/src/models/Review.js` | Đánh giá theo User/Product/Order; unique một review/user-product. | `L1-L13` |
| `backend/src/models/ReviewReply.js` | Collection phản hồi Admin tách riêng, tối đa một document/review. | `L1-L10` |
| `backend/src/models/Favorite.js` | Cặp User–Product; unique cặp và sort theo thời gian. | `L1-L26` |
| `backend/src/models/Notification.js` | Thông báo theo User/Order/type/read timestamp. | `L1-L15` |
| `backend/src/controllers/authController.js` | register/login/logout/getMe. | `L1-L45` |
| `backend/src/controllers/userController.js` | Chỉnh hồ sơ của mình và đổi password. | `L1-L38` |
| `backend/src/controllers/adminUserController.js` | Tìm, xem, đổi role/status user; cấm tự thao tác chính mình. | `L1-L68` |
| `backend/src/controllers/productController.js` | Public list/detail chỉ trả product active, chuyển DTO cho web. | `L1-L47` |
| `backend/src/controllers/orderController.js` | Validate input, tạo đơn, list tài khoản, legacy guest lookup, khách hủy. | `L1-L275` |
| `backend/src/controllers/managementOrderController.js` | Lọc đơn, transition, xác nhận COD, xác nhận chuyển khoản. | `L1-L239` |
| `backend/src/controllers/favoriteController.js` | CRUD/import yêu thích, giới hạn 200, luôn theo `req.user`. | `L1-L139` |
| `backend/src/controllers/reviewController.js` | Tạo/list/summarize review, danh sách Admin và upsert phản hồi. | `L1-L125` |
| `backend/src/controllers/notificationController.js` | List 30, mark-one, mark-all notifications. | `L1-L32` |
| `backend/src/controllers/aiController.js` | Lấy option catalog; rule recommendations. | `L1-L87` |
| `backend/src/controllers/aiChatController.js` | Validate chat, truy vấn catalog/ref, gọi Gemini, parse/verify, fallback. | `L1-L223` |
| `backend/src/controllers/adminProductController.js` | Validate whitelist product input, Admin CRUD create/list/update, ẩn thay vì xóa. | `L1-L136` |
| `backend/src/controllers/adminDashboardController.js` | Số liệu tổng quan và 5 đơn gần nhất. | `L1-L91` |
| `backend/src/controllers/adminReportController.js` | Khoảng ngày Việt Nam, thống kê doanh thu/top products/low-stock. | `L1-L188` |
| `backend/src/routes/*Routes.js` | Khai báo đường dẫn HTTP, xác thực, authorize, validate và limiter; mapping chi tiết ở §8. | Files dưới `backend/src/routes` |
| `backend/src/routes/staffRoutes.js` | Router tạo bằng factory; inline handlers Staff product list/edit/stock/customers. | `L1-L87` |
| `backend/src/middleware/auth.js` | `protect` JWT cookie + check user/status; `authorize(...roles)`. | `L1-L31` |
| `backend/src/middleware/validate.js` | Chuẩn hóa express-validator thành HTTP 400. | `L1-L14` |
| `backend/src/middleware/rateLimiters.js` | auth limiter: 20 request / 15 phút / IP. | `L1-L10` |
| `backend/src/middleware/errorHandler.js` | notFound 404 và JSON errorHandler, lỗi 500 không lộ chi tiết. | `L1-L16` |
| `backend/src/services/recommendationEngine.js` | Lọc và xếp hạng sản phẩm rule-based; reason text. | `L1-L116` |
| `backend/src/services/geminiChatService.js` | Phân tích ngân sách/intent/preference, ẩn email/phone, prompt, parse output, fetch Gemini timeout. | `L1-L183` |
| `backend/src/services/orderNotifications.js` | Upsert notification idempotent cùng transaction; wrapper update payment+notification. | `L1-L38` |
| `backend/src/utils/token.js` | JWT sign, cookie set/clear options. | `L1-L19` |
| `backend/src/utils/toPublicUser.js` | Public/admin DTO, loại `passwordHash`. | `L1-L20` |
| `backend/src/utils/AppError.js` | Error có `statusCode`. | `L1-L6` |
| `backend/src/validators/authValidators.js` | Rule đăng ký/đăng nhập. | `L1-L20` |
| `backend/src/validators/userValidators.js` | Rule profile/password/admin list và role/status/id. | `L1-L46` |
| `backend/src/scripts/seedAdmin.js` | Tạo admin nếu email chưa tồn tại, bcrypt hash, đánh dấu `mustChangePassword`. | File; `run` |
| `backend/scripts/seedProducts.js` | Seed 8 SKU demo bằng `$setOnInsert`, không sửa bản có sẵn. | File; `demoProducts`, `main` |
| `backend/package.json`, `backend/package-lock.json` | Scripts `dev`, `start`, `seed:admin` và dependency backend. | `backend/package.json` |
| `backend/.env`, `backend/.env.example` | Runtime/local cấu hình. Nội dung không được đọc hoặc trích dẫn. | Tên file từ kiểm kê; giá trị **không khảo sát** |

### 2.2 Frontend source đang được nối từ entry point

`frontend/src/main.jsx:L1-L21` khởi tạo StrictMode, BrowserRouter, ScrollToTop, App và typography. `frontend/src/App.jsx:L1-L114` khai báo route/page tree; Context providers là AuthProvider + ShopProvider.

| Đường dẫn | Vai trò / chức năng |
|---|---|
| `frontend/src/App.jsx` | Router SPA, các nhánh storefront/admin/staff; route map tại §3. |
| `frontend/src/context/AuthContext.jsx` | Restore `/auth/me`; login/register/logout/refreshUser; user state toàn app. |
| `frontend/src/context/ShopContext.jsx` | Giỏ `localStorage`, add/update/remove item; legacy `orders`/`placeOrder` demo. Checkout đang gọi API riêng, không dùng `placeOrder`. |
| `frontend/src/services/api.js` | Axios instance, base URL và cookie credentials. |
| `frontend/src/services/productService.js` | GET catalog/detail. |
| `frontend/src/services/orderService.js` | API active checkout/order history/guest legacy/cancel. |
| `frontend/src/services/aiService.js` | Rule options/recommendation và chat. |
| `frontend/src/services/favoriteService.js` | Favorite CRUD/import endpoint. |
| `frontend/src/services/reviewService.js` | Review mine/create/public product/summary. |
| `frontend/src/services/reviewReplyService.js` | Admin review list/reply. |
| `frontend/src/services/notificationService.js` | Notification list/read-one/read-all. |
| `frontend/src/services/managementOrderService.js` | Staff/Admin order list/status/COD/QR confirmation. |
| `frontend/src/services/adminDashboardService.js` | Admin overview. |
| `frontend/src/services/adminProductService.js` | Admin product list/create/update. |
| `frontend/src/services/adminReportService.js` | Admin report. |
| `frontend/src/services/adminUserService.js` | Admin user list/detail/role/status. |
| `frontend/src/services/staffService.js` | Staff-specific fetch API (`credentials: include`) cho product/stock/customers. |
| `frontend/src/hooks/useFavorites.js`, `remoteFavoritesStore.js` | Chọn storage local guest hoặc Mongo account; nạp/import legacy, chống trạng thái favorite chéo tài khoản. |
| `frontend/src/utils/favoritesStorage.js` | Key/sanitize/dedupe/limit local favorites và custom storage event. |
| `frontend/src/data/products.js` | Mảng demo cũ, formatter tiền và `shippingFee`; không phải nguồn catalog API ở các trang chính. |
| `frontend/src/pages/HomePage.jsx` | Landing page, product spotlight từ API, family links, AI CTA. |
| `frontend/src/pages/ProductsPage.jsx` | Catalog API, tìm kiếm/lọc/sort/pagination hiển thị thêm, quick add, rating summary. |
| `frontend/src/pages/ProductDetailPage.jsx` | Product detail API, quantity/add cart/favorite/reviews. |
| `frontend/src/pages/CartPage.jsx` | Thay đổi giỏ, fee preview và điều hướng checkout. |
| `frontend/src/pages/CheckoutPage.jsx` | Checkout đang được App import: bắt buộc active Customer, gọi createOrder API, COD/QR, clear cart khi có ID. |
| `frontend/src/pages/PaymentPage.jsx` | Đọc đơn từ account hoặc guest reference legacy, hiển thị static QR/hướng dẫn/copy/refresh; không tự xác nhận tiền. |
| `frontend/src/pages/OrderHistoryPage.jsx` | Orders API, hủy account order, review form và polling. |
| `frontend/src/pages/LoginPage.jsx`, `RegisterPage.jsx` | Login/register, redirect theo role và checkout intent. |
| `frontend/src/pages/AccountPage.jsx` | Hồ sơ, mật khẩu, logout/switch account, liên kết lịch sử. |
| `frontend/src/pages/AiFinderPage.jsx` | Chat UI, local history trong component lifetime, product cards, gửi intent/selection. |
| `frontend/src/pages/FavoritesPage.jsx` | Hiển thị/xóa/tìm/sắp xếp favorites, add cart. |
| `frontend/src/pages/AboutPage.jsx`, `NotFoundPage.jsx` | Nội dung giới thiệu và trang 404 SPA. |
| `frontend/src/components/auth/ProtectedRoute.jsx` | UI gate đăng nhập `/account`; không thay thế backend authorization. |
| `frontend/src/components/admin/AdminRoute.jsx`, `AdminLayout.jsx` | UI gate Admin + layout/menu. |
| `frontend/src/components/staff/StaffRoute.jsx`, `StaffLayout.jsx` | UI gate Staff/Admin + menu. |
| `frontend/src/pages/admin/AdminDashboardPage.jsx` | Overview, báo cáo, charts, export daily CSV. |
| `frontend/src/pages/admin/AdminProductsPage.jsx` | Search/filter, create/edit/hide/show product. |
| `frontend/src/pages/admin/AdminOrdersPage.jsx` | Order list/status/QR/COD reconciliation; dùng chung cho StaffOrdersPage. |
| `frontend/src/pages/admin/AdminUsersPage.jsx` | Customer/staff list/detail, đổi role/lock/unlock. |
| `frontend/src/pages/admin/AdminReviewsPage.jsx` | Admin review moderation/reply (không sửa review gốc). |
| `frontend/src/pages/admin/AdminReportsPage.jsx` | Date filter, revenue charts, status, top product, stock. |
| `frontend/src/pages/staff/StaffDashboardPage.jsx` | Staff dashboard từ paginated orders + public catalog API. |
| `frontend/src/pages/staff/StaffOrdersPage.jsx` | Bọc `AdminOrdersPage` ở chế độ Staff. |
| `frontend/src/pages/staff/StaffProductsPage.jsx` | Staff edit tên/mô tả; view inventory đổi stock compare-and-set. |
| `frontend/src/pages/staff/StaffPaymentsPage.jsx` | Lọc đơn, QR manual confirm và COD completed. |
| `frontend/src/pages/staff/StaffCustomersPage.jsx` | Tra cứu danh sách Customer read-only. |
| `frontend/src/components/reviews/*` | ReviewStars, ProductReviews, OrderReviewForm, ReviewReply. |
| `frontend/src/components/notifications/NotificationBell.jsx` | Customer-only notification bell; refresh định kỳ, focus/visibility và mark read. |
| `frontend/src/components/ui/FavoriteButton.jsx` | Toggle favorite UI dùng chung. |
| `frontend/src/components/layout/{Layout,Header,Footer}.jsx` | Khung storefront, nav/menu, footer. |
| `frontend/src/components/{ScrollToTop,motion/*}.jsx` | Scroll reset, reveal/parallax/progress presentation. |
| `frontend/src/styles/VietnameseTypography.css`, `src/index.css`, `src/App.css`, page CSS | Typography, global và giao diện; không chứa domain API thay cho controllers. |
| `frontend/src/assets/*`, `frontend/public/*` | Vite assets, ảnh banner/product, QR tĩnh; không chứa backend model. |
| `frontend/index.html`, `frontend/vite.config.js`, `frontend/eslint.config.js`, `frontend/package.json` | HTML/Vite/lint/dependencies. |

### 2.3 Source legacy, test notes và file ngoài entry point

- `frontend/pages/CheckoutPage.jsx`, `frontend/pages/OrderHistoryPage.jsx` và `frontend/services/orderService.js` (không nằm trong `frontend/src`) là luồng guest-checkout cũ; App hiện import các trang từ `frontend/src/pages`. Bản cũ nhận `lookupToken` và giả định guest creation, trái với endpoint backend hiện hành bắt `protect` + `authorize('customer')`. Không coi đây là route đang hoạt động.
- `frontend/src/pages/ComingSoonPage.jsx` không được dùng trong `App.jsx` hiện tại.
- `frontend/src/data/products.js` export mock `PRODUCTS` nhưng product pages hoạt động đọc API; `ShopContext.placeOrder` là đường demo local, không phải active checkout.
- `docs/api-test.http` là tập HTTP request thủ công. Nó chứa fixture/example data; tài liệu này không trích các giá trị mẫu.
- `frontend/src/pages/admin/HUONG_DAN.txt` là hướng dẫn UI, không phải triển khai nghiệp vụ backend.
- `frontend/.env` và `backend/.env` tồn tại theo kiểm kê nhưng nội dung không được mở. Không kết luận giá trị cấu hình.

## 3. Tác nhân và ma trận quyền

### 3.1 Tập actor

| Actor | Mô hình hóa | Quyền quan sát được |
|---|---|---|
| **Guest** | Người chưa có cookie hợp lệ; không phải role trong User schema. | Xem catalog/detail, AI options/recommendations/chat, thêm cart, favorite local; đọc đơn guest cũ nếu có secret reference. Không thể tạo đơn mới bằng API hiện tại. |
| **Customer** | `User.role === 'customer'`, status active để đặt hàng. | Chức năng Guest; đăng ký/login, hồ sơ/mật khẩu, favorites MongoDB, tạo/list/hủy đơn đủ điều kiện, notification, đánh giá đơn completed. |
| **Staff** | `User.role === 'staff'`; tài khoản blocked bị `protect` từ chối. | `/staff` dashboard, tra cứu/chỉnh tên-mô tả/tồn kho sản phẩm giới hạn, đọc danh sách Customer, xử lý order và xác nhận COD/QR. Không có quyền admin products/users/reports/reviews. |
| **Admin** | `User.role === 'admin'`. | Admin console; quản lý product/users/role/status, reviews/replies, reports/dashboard, xử lý orders/payments; đồng thời được middleware Staff chấp nhận và UI `/staff` cho phép. |

Bằng chứng role/status: `backend/src/models/User.js:L14-L25`; backend auth: `backend/src/middleware/auth.js:L6-L31`; route guards: `backend/src/routes/userRoutes.js:L31-L87`, `managementOrderRoutes.js:L11-L19`, `adminProductRoutes.js:L7-L12`, `adminReportRoutes.js:L6-L10`, `staffRoutes.js:L15-L24`, `notificationRoutes.js:L4-L8`. Frontend gates ở `frontend/src/components/admin/AdminRoute.jsx:L5-L33`, `frontend/src/components/staff/StaffRoute.jsx:L4-L19`.

### 3.2 Ma trận capability server-side

`✓` cho phép; `—` không có quyền/endpoint theo role đó; `N/A` là public hoặc không gắn actor role.

| Capability / API group | Guest | Customer | Staff | Admin | Enforcement quan trọng |
|---|:---:|:---:|:---:|:---:|---|
| Health | ✓ | ✓ | ✓ | ✓ | Public |
| Browse catalog, GET `/products*` | ✓ | ✓ | ✓ | ✓ | Chỉ product `isActive` |
| AI `/ai/options`, `/recommendations`, `/chat` | ✓ | ✓ | ✓ | ✓ | Public; chat rate limit |
| Register/login/logout | ✓ | ✓ | ✓ | ✓ | register/login limiter + validation |
| `/auth/me`, update own profile/password | — | ✓ | ✓ | ✓ | Cookie `protect`; profile whitelist |
| Cart (client state) | ✓ | ✓ | ✓ | ✓ | Local UI; server chỉ nhận item ids khi order |
| Favorites API MongoDB | — | ✓ | ✓ | ✓ | `protect`, mọi role đăng nhập đều được; không chỉ Customer |
| Favorite localStorage | ✓ | N/A | N/A | N/A | FE dùng khi `!user` |
| Tạo order / list `/orders/mine` / hủy | — | ✓ | — | — | `protect, authorize('customer')`; status active check khi create/cancel |
| Tra guest order historic `/orders/:id` | ✓ | ✓ | ✓ | ✓ | Token `X-Order-Token`; query bắt `userId:null` |
| Notification endpoints | — | ✓ | — | — | `protect`, route chỉ role customer |
| Public reviews/read summaries | ✓ | ✓ | ✓ | ✓ | GET public |
| Tạo review / review của mình | — | ✓ | — | — | protect; controller `customerOnly`; completed owned order |
| Admin reviews/reply | — | — | — | ✓ | protect + authorize admin, thêm controller check |
| Management orders/status/COD/QR | — | — | ✓ | ✓ | `authorize('admin','staff')` |
| Staff product search/name-description/stock | — | — | ✓ | ✓ | Inline middleware chấp nhận staff/admin |
| Staff customer lookup | — | — | ✓ | ✓ | Inline middleware chấp nhận staff/admin |
| Admin catalog list/create/update/hide | — | — | — | ✓ | `authorize('admin')` |
| Admin user search/detail/role/status | — | — | — | ✓ | `authorize('admin')` |
| Admin dashboard/reports | — | — | — | ✓ | `authorize('admin')` |

**Lưu ý:** UI ẩn trang không phải enforcement. Kết luận ma trận dựa vào router/controller backend; trường hợp customer/staff/admin dùng chức năng public storefront không làm họ trở thành actor Guest.

## 4. Danh mục chức năng và Use Case

| ID | Use Case | Actor chính | Hệ thống/đầu ra |
|---|---|---|---|
| UC-01 | Duyệt/tìm/lọc catalog và xem chi tiết | Guest, Customer, Staff, Admin | Product API; detail còn review summary/list |
| UC-02 | Lấy gợi ý rule-based theo tiêu chí | Mọi actor | lọc/score catalog MongoDB, tối đa 5 |
| UC-03 | Chat AI tư vấn và chọn chai | Mọi actor | Gemini hoặc fallback; chỉ card product thật |
| UC-04 | Đăng ký tài khoản Customer | Guest | bcrypt + cookie JWT |
| UC-05 | Đăng nhập/đăng xuất/khôi phục phiên | Mọi actor | JWT cookie HttpOnly; `/auth/me` |
| UC-06 | Cập nhật hồ sơ/đổi mật khẩu | Customer, Staff, Admin | chỉ own user |
| UC-07 | Quản lý giỏ client | Mọi actor | localStorage; không reserve hàng |
| UC-08 | Checkout và tạo đơn | Customer active | transaction: validate–price–stock–order–notification |
| UC-09 | Xem lịch sử/trạng thái đơn | Customer; Guest cho order legacy | polling tài khoản; token lookup cho legacy |
| UC-10 | Hủy đơn của mình | Customer | chỉ pending, unpaid; QR phải cam kết chưa chuyển; hoàn kho transaction |
| UC-11 | Quản lý vòng đời đơn | Staff, Admin | transition, filter/search, thông báo |
| UC-12 | Hướng dẫn QR và xác nhận thanh toán | Customer xem trạng thái; Staff/Admin đối soát | QR tĩnh; COD xác nhận sau completed |
| UC-13 | Lưu yêu thích | Guest, mọi account role | guest localStorage; signed-in Favorite collection |
| UC-14 | Đọc/tạo review | mọi actor đọc; Customer tạo | review public; chỉ đơn completed của chính customer |
| UC-15 | Phản hồi review | Admin | Upsert ReviewReply, public display |
| UC-16 | Quản lý catalog đầy đủ | Admin | list/create/patch, hide/show; không hard-delete |
| UC-17 | Tra cứu sản phẩm/tồn kho/khách hàng hạn chế | Staff, Admin | name/description, stock compare-and-set, customer read-only |
| UC-18 | Dashboard và báo cáo | Admin; Staff có dashboard riêng | metrics, revenue, top products, stock, CSV client |
| UC-19 | Theo dõi/đọc notification | Customer | list latest 30, unread count, read one/all |
| UC-20 | Quản lý vai trò và trạng thái tài khoản | Admin | tìm, xem, đổi role/status; self-target bị chặn |

Chi tiết implementation: router map §8; các UC spec và mappings §5, §18.

## 5. Đặc tả Use Case

Các luồng dưới mô tả code path, không mô tả nghiệp vụ giả định ngoài source. Lỗi API nêu theo nhánh có trong controller; những lỗi không được kiểm tra riêng sẽ đi qua middleware/error handler.

### UC-01 — Duyệt catalog, lọc và xem product

- **Actor:** mọi actor.
- **Tiền điều kiện:** không cần login; API reachable.
- **Hậu điều kiện:** không thay đổi dữ liệu.
- **Luồng chính:** trang gọi `productService.fetchProducts()` → `GET /api/products` → `getProducts` tìm `isActive:true`, sort `createdAt:1`, map DTO → frontend lọc keyword, gender/scent/price, sort và tăng số item hiển thị. Detail gọi `fetchProductById(id)` → `GET /api/products/:id` → validate ObjectId và trả product active. Trang detail render thông tin, add-to-cart, favorite, reviews.
- **Thay thế:** danh sách rỗng hiển thị empty state; ảnh hỏng thay fallback; API lỗi có nút retry ở list.
- **Ngoại lệ:** id sai trả 400; product ẩn/không tồn tại trả 404; lỗi query qua `next(error)`.
- **Căn cứ:** `productController.getProducts/getProductById` (`backend/src/controllers/productController.js:L22-L47`); routes (`backend/src/routes/productRoutes.js:L1-L8`); FE `ProductsPage` (`frontend/src/pages/ProductsPage.jsx:L60-L275`), `ProductDetailPage` (`frontend/src/pages/ProductDetailPage.jsx:L10-L341`), `productService.js:L1-L13`.

### UC-02 — Gợi ý theo bộ lọc rule-based

- **Actor:** mọi actor.
- **Tiền điều kiện:** request JSON có gender, scent, occasion, integer budget hợp lệ.
- **Hậu điều kiện:** không persist preference hoặc kết quả.
- **Luồng chính:** lấy options từ distinct scent của sản phẩm active/còn hàng; POST recommendation whitelist field; lọc catalog active + stock > 0 + price ≤ budget, giới tính và scent; `recommendProducts` score + sort + trả tối đa 5 result với reasons.
- **Thay thế:** không có suggestion → message yêu cầu đổi budget/scent.
- **Ngoại lệ:** field lạ, gender/occasion không hợp lệ, scent quá dài, budget sai/ngoài 1..100,000,000 → 400.
- **Căn cứ:** `getAiOptions/getAiRecommendations` (`backend/src/controllers/aiController.js:L11-L86`); `recommendProducts` (`backend/src/services/recommendationEngine.js:L1-L116`); router `aiRoutes.js:L7-L20`; FE service `aiService.js:L1-L20`. `AiFinderPage` hiện sử dụng `/chat`, không gọi flow form recommendation (`frontend/src/pages/AiFinderPage.jsx:L1-L250`).

### UC-03 — Chat AI tư vấn và chọn sản phẩm

- **Actor:** mọi actor.
- **Tiền điều kiện:** message 1–500 chars; history ≤ 12; last product refs ≤ 5; lựa chọn ID hợp lệ.
- **Hậu điều kiện:** chỉ response; chat không lưu ở backend/database, order không tự tạo.
- **Luồng chính:** UI lấy history trước khi thêm message hiện tại, gửi payload `message/history/lastProductIds/selectedProductId`; backend suy budget/preference/intent, đọc candidate và refs từ Product đang active/còn stock; build prompt; gọi Gemini; parse JSON, chấp nhận ID thuộc map và validate price/stock; trả text/product cards. Nếu model tư vấn nhưng không trả cards thì cấp top 3 từ DB khi điều kiện đúng.
- **Thay thế:** Gemini thiếu key/timeout/upstream error/invalid JSON → local rule-based reply, `mode:local-fallback`, notice; không load cả catalog nếu message không phải shopping và không có references. Chat chọn chai chỉ hướng tới detail; prompt cấm tự tuyên bố tạo order/payment.
- **Ngoại lệ:** input/history/ref lỗi → 400; DB error → 500; vượt rate limit trả limiter message.
- **Căn cứ:** `postAiChat` (`backend/src/controllers/aiChatController.js:L140-L223`); preference/parse/call (`backend/src/services/geminiChatService.js:L5-L183`); UI send/choose (`frontend/src/pages/AiFinderPage.jsx:L62-L159`); route `backend/src/routes/aiRoutes.js:L12-L20`.

### UC-04 — Đăng ký tài khoản

- **Actor:** Guest.
- **Tiền điều kiện:** name/email/password pass validation; email chưa dùng.
- **Hậu điều kiện:** User role mặc định customer, password hashed, session cookie trả về, user public response.
- **Luồng chính:** FE gọi AuthContext `register`; `POST /api/auth/register` qua limiter + validators; controller chỉ destructure `name,email,password`, kiểm tra email, bcrypt cost 12, tạo User, sign JWT và set cookie; response 201.
- **Thay thế/ngoại lệ:** email đã tồn tại 409; invalid fields 400; request quá nhiều bị rate limit.
- **Căn cứ:** `authController.register` (`backend/src/controllers/authController.js:L9-L22`); `authRoutes.js:L10-L13`; `authValidators.js:L3-L10`; `AuthContext.jsx:L24-L28`; `RegisterPage.jsx:L5-L72`.

### UC-05 — Đăng nhập, đăng xuất và restore session

- **Actor:** mọi actor.
- **Tiền điều kiện:** đăng nhập có email/password; API hoạt động.
- **Hậu điều kiện:** login set cookie JWT 7 ngày; logout xóa cookie.
- **Luồng chính:** login normalize email ở validator, find User và chọn `+passwordHash`, bcrypt compare, từ chối sai credential cùng message, từ chối blocked, ký token/set cookie, trả `toPublicUser`; khi app mount AuthProvider GET `/auth/me`; logout POST route clear cookie rồi clear state.
- **Thay thế:** redirect theo role; customer có checkout intent được về `/checkout`; admin/staff về console.
- **Ngoại lệ:** login sai 401; blocked 403; token invalid/expired hoặc user bị xóa 401; blocked hiện tại 403 ở protect; invalid body 400.
- **Căn cứ:** `authController.login/logout/getMe` (`backend/src/controllers/authController.js:L24-L45`); `protect` (`backend/src/middleware/auth.js:L6-L24`); `token.js:L1-L19`; FE `AuthContext.jsx:L10-L62`, `LoginPage.jsx:L6-L117`.

### UC-06 — Chỉnh hồ sơ và đổi mật khẩu

- **Actor:** account bất kỳ đã login.
- **Tiền điều kiện:** cookie hợp lệ; chỉ sửa thông tin của user trong `req.user`.
- **Hậu điều kiện:** profile lưu; đổi password cập nhật hash và đặt `mustChangePassword=false`.
- **Luồng chính:** PATCH `/api/users/me` nhận whitelist name/phone/address/preferences, save, trả public DTO; PATCH `/me/password` limiter + validator, đọc hash, compare current password, bcrypt hash new password, save.
- **Thay thế:** các trường không gửi giữ nguyên; preferences chỉ cập nhật các key được loop xử lý.
- **Ngoại lệ:** sai current password 400; rule validate 400; session invalid 401.
- **Căn cứ:** `userController.updateMe/changePassword` (`backend/src/controllers/userController.js:L8-L38`); `userRoutes.js:L31-L52`; `userValidators.js:L6-L27`; FE `AccountPage.jsx:L16-L290`.

### UC-07 — Quản lý giỏ

- **Actor:** mọi actor.
- **Tiền điều kiện:** trình duyệt truy cập storefront.
- **Hậu điều kiện:** cập nhật cart trong React state/localStorage; chưa tạo order, chưa reserve stock.
- **Luồng chính:** `ShopContext.addToCart` gộp item trùng id và cộng quantity; `updateQuantity` ép số nguyên tối thiểu 1; `removeFromCart`; CartPage tính subtotal/ước tính ship và link checkout.
- **Thay thế:** quantity tối đa 99 tại ProductDetail/Cart UI; add-to-cart có thể vẫn dùng dữ liệu giá/stock đã lưu từ catalog trước đó.
- **Ngoại lệ:** checkout backend kiểm tra lại sản phẩm/active/stock/giá và trả lỗi nếu client cart stale.
- **Căn cứ:** `ShopContext.jsx:L6-L75`; `data/products.js:L13-L16`; `CartPage.jsx:L20-L70`; `ProductDetailPage.jsx` (`handleAddToCart`, quantity, từ `L38` trở đi); server validation UC-08.

### UC-08 — Tạo đơn Customer

- **Actor:** Customer đang active.
- **Tiền điều kiện:** login cookie, role customer, cart không rỗng; recipient hợp lệ; 1–30 loại sản phẩm, id hợp lệ và quantity 1–99.
- **Hậu điều kiện thành công:** order `pending`, payment `unpaid`, snapshot product, trừ tồn kho, notification pending; cart FE được xóa sau response có id.
- **Luồng chính:** FE checkout `onSubmit` chống submit lặp, validate recipient, gọi `createOrder(cart,customer,true,paymentMethod)`; backend xác minh role/status, validate payload, tạo code/token/hash, start transaction; query tất cả product active, tính snapshot price/line total/subtotal/shipping/total, conditional decrement tồn kho; tạo Order và notification trong cùng transaction; trả 201 order DTO, không trả guest lookup token.
- **Thay thế:** `BANK_QR` response message hướng dẫn chuyển khoản rồi điều hướng `/payment/:id`; COD điều hướng `/orders`.
- **Ngoại lệ:** chưa đăng nhập 401; role/status không hợp lệ 403; body/id/product/price invalid 400; trùng product 400; không đủ stock 409; không còn kinh doanh 400; cạnh tranh stock 409; lỗi transaction 500 qua middleware.
- **Căn cứ:** `orderController.validateInput/createOrder` (`backend/src/controllers/orderController.js:L15-L178`); `orderRoutes.js:L16-L23`; `recordOrderNotification` (`backend/src/services/orderNotifications.js:L14-L24`); FE `CheckoutPage.jsx:L34-L126`; FE service `frontend/src/services/orderService.js:L1-L10`.

### UC-09 — Xem lịch sử / trạng thái đơn

- **Actor:** Customer; Guest chỉ tra cứu historical guest order.
- **Tiền điều kiện:** customer cookie; hoặc guest order ID + secret lookup token hợp lệ.
- **Hậu điều kiện:** không thay đổi dữ liệu; trả tối đa 100 order account hoặc DTO guest.
- **Luồng chính:** authenticated view calls GET `/orders/mine`, query chỉ `userId=req.user._id`, sort mới trước; UI cập nhật đơn account mỗi 10 giây khi tab visible, focus/visibility và không đang hủy. Với legacy guest references, lấy từ localStorage rồi gọi GET `/orders/:id` header `X-Order-Token`.
- **Thay thế:** ghép danh sách account + guest theo ID, account thắng nếu duplicate; lỗi một bên vẫn hiển thị phần còn lại và cảnh báo.
- **Ngoại lệ:** invalid guest id 404; thiếu/sai token 403; record không tồn tại 404; account cần authenticated customer route.
- **Căn cứ:** `listMyOrders/getGuestOrder` (`backend/src/controllers/orderController.js:L180-L215`); `orderRoutes.js:L16-L23`; FE `OrderHistoryPage.jsx:L1-L372`; `orderService.js:L12-L31`.

### UC-10 — Customer hủy đơn

- **Actor:** Customer.
- **Tiền điều kiện:** đơn thuộc user hiện tại, status pending, paymentStatus unpaid; lý do 1–300 chars; nếu QR phải gửi `notTransferred:true`.
- **Hậu điều kiện:** status cancelled, reason/time lưu, toàn bộ item stock hoàn lại và notification tạo trong transaction.
- **Luồng chính:** UI đọc lại order list trước action; gửi PATCH `/orders/:id/cancel`; controller validate role/id/reason; transaction fetch own order, kiểm tra điều kiện, conditional update status, increment stock từng item, tạo notification; trả updated order.
- **Thay thế:** COD không cần checkbox notTransferred; QR UI yêu cầu xác nhận chưa chuyển. UI không lạc quan đổi trạng thái trước khi API thành công.
- **Ngoại lệ:** order khác chủ/không tồn tại 404; status khác pending hoặc paid 409; QR thiếu xác nhận 409; product không tìm thấy khi hoàn kho 409; stale update 409.
- **Căn cứ:** `cancelMyOrder` (`backend/src/controllers/orderController.js:L218-L275`); `orderRoutes.js:L18`; FE `OrderHistoryPage.jsx:L72-L145` và UI cancel flow `L272-L340`.

### UC-11 — Nhân viên/Admin xử lý trạng thái đơn

- **Actor:** Staff, Admin.
- **Tiền điều kiện:** JWT hợp lệ, role staff/admin; target transition hợp lệ.
- **Hậu điều kiện:** trạng thái mới và notification upsert; khi hủy thì hoàn kho transactionally.
- **Luồng chính:** GET list filter/page/search; PATCH status, controller validate id/body đúng 1 key/status, transition map, QR payment gate, canceled unpaid gate; optimistic conditional update, notification; trả DTO.
- **Thay thế:** UI confirm trước khi đổi trạng thái; filter theo status hoặc search code/customer name/phone.
- **Ngoại lệ:** invalid query/status/body/id 400; không tìm thấy 404; transition không hợp lệ, paid cancel, chưa thu QR trước shipping/completed, race condition hoặc không hoàn được stock 409.
- **Căn cứ:** `managementOrderController.js:L5-L160`; `managementOrderRoutes.js:L11-L19`; Admin UI `AdminOrdersPage.jsx:L61-L321`; Staff gọi cùng component `StaffOrdersPage.jsx:L1-L6`.

### UC-12 — Thanh toán QR tĩnh / COD thủ công

- **Actor:** Customer xem hướng dẫn; Staff/Admin xác nhận nhận tiền.
- **Tiền điều kiện:** QR order còn tồn tại, chưa hủy; xác nhận QR cần đã kiểm tra và nhận đủ tiền; COD cần status completed/unpaid.
- **Hậu điều kiện:** payment status `paid`, paidAt/paidBy được ghi, notification paid. Không có xác nhận tự động.
- **Luồng chính QR:** PaymentPage lấy order account (hoặc historical guest token), hiển thị static `/payment/qr-ngan-hang.png`, total từ DB, code làm nội dung, copy/refresh; Staff/Admin kiểm tra sao kê, POST PATCH `confirm-transfer` với `verified:true`, backend chỉ cho BANK_QR unpaid ở pending/confirmed, ghi paid/paidBy/paidAt/reference tùy chọn.
- **Luồng chính COD:** sau order completed, Staff/Admin gọi `collect-cod`; backend chỉ cập nhật COD unpaid + completed.
- **Thay thế:** API transfer reference có thể rỗng, nếu nhập phải dài 4–100. UI StaffPayments bắt nhập reference; AdminOrders gọi với chuỗi rỗng.
- **Ngoại lệ:** QR chưa verified 400; reference invalid 400; trạng thái payment/order sai 409; COD trước completed 409; API không tự động đọc giao dịch ngân hàng.
- **Căn cứ:** `confirmCollectedCOD/confirmBankTransfer` (`managementOrderController.js:L164-L235`); `orderNotifications.js:L26-L38`; PaymentPage; AdminOrdersPage `collectBankTransfer/collectCOD`; StaffPaymentsPage `collect`.

### UC-13 — Yêu thích

- **Actor:** Guest và mọi account role.
- **Tiền điều kiện:** product id; guest storage browser hoặc account session.
- **Hậu điều kiện:** guest lưu ID local; authenticated lưu Favorite trong MongoDB.
- **Luồng chính:** hook `useFavorites` chọn store theo `user`; guest toggle local; user load Mongo favorites, có thể import legacy IDs của đúng user, rồi `changeRemoteFavorite` gọi list/PUT/DELETE. UI FavoriteButton và FavoritesPage dùng hook.
- **Thay thế:** duplicate add idempotent; import lọc active ID và số slot còn; tối đa 200; favorite có thể lưu sản phẩm hết hàng nếu còn active.
- **Ngoại lệ:** account fetch fail hiển thị lỗi/retry; invalid id 400; product missing/inactive 404; quota 200 đạt 400.
- **Căn cứ:** `favoriteController.js:L10-L138`; `favoriteRoutes.js:L1-L23`; FE `useFavorites.js:L22-L102`, `remoteFavoritesStore.js:L67-L145`, `favoritesStorage.js:L12-L69`.

### UC-14 — Đọc/tạo review

- **Actor:** mọi actor đọc; chỉ Customer tạo.
- **Tiền điều kiện tạo:** đã đăng nhập customer; order owned by user, completed, có product trong items; chưa có review cho cùng user/product.
- **Hậu điều kiện:** Review được lưu và public, `displayName` che bớt tên; review gắn order/product/user.
- **Luồng chính:** GET product review validate active product, tính histogram/average, filter rating, page 10; POST validate rating integer 1..5/comment ≤1000, kiểm tra completed order ownership và product existence, create.
- **Thay thế:** comment rỗng được chấp nhận; FE chỉ mở form cho account order completed, chọn mới nhất theo product.
- **Ngoại lệ:** body sai 400; order không đủ điều kiện 403; product missing 404; duplicate unique index 409.
- **Căn cứ:** `reviewController.js:L22-L79`; `reviewRoutes.js:L7-L12`; `Review.js:L1-L12`; FE `ProductReviews.jsx`, `OrderReviewForm.jsx`, `OrderHistoryPage.jsx:L40-L90`.

### UC-15 — Admin trả lời review

- **Actor:** Admin.
- **Tiền điều kiện:** role Admin và review tồn tại; `text` trim 1–1000 ký tự.
- **Hậu điều kiện:** upsert duy nhất một ReviewReply, cập nhật `adminId` và timestamp; review gốc không bị sửa.
- **Luồng chính:** GET `/reviews/admin` phân trang 20, lấy tên product/customer để trình bày; PUT `/reviews/admin/:reviewId/reply` validate exact field text, upsert reply; public review endpoint trả text + updatedAt.
- **Thay thế:** phản hồi có thể sửa vì upsert.
- **Ngoại lệ:** non-admin 403; bad id/text 400; review missing 404; unique race 409.
- **Căn cứ:** `reviewController.js:L81-L125`; `reviewRoutes.js:L10-L12`; `ReviewReply.js:L1-L12`; AdminReviewsPage/ReviewReply components.

### UC-16 — Admin quản lý catalog

- **Actor:** Admin.
- **Tiền điều kiện:** role admin; input chỉ có trường whitelist.
- **Hậu điều kiện:** tạo mới hoặc patch product; hide bằng `isActive=false`, không hard delete.
- **Luồng chính:** GET admin list gồm active+inactive; POST validate required strings, SKU format, gender, integer price/stock, text limits, image path, active boolean, create; PATCH ObjectId + nonempty whitelist, update validators.
- **Thay thế:** duplicate SKU 409; hide/show dùng cùng PATCH.
- **Ngoại lệ:** id/input/model validation 400; not found 404; duplicate SKU 409.
- **Căn cứ:** `adminProductController.js:L5-L136`; `adminProductRoutes.js:L7-L12`; FE `AdminProductsPage.jsx:L27-L243`.

### UC-17 — Staff quản lý sản phẩm/tồn kho và tra cứu Customer

- **Actor:** Staff, Admin.
- **Tiền điều kiện:** role staff/admin, not blocked.
- **Hậu điều kiện:** list/detail không đổi dữ liệu; PATCH allowed field hoặc compare-and-set stock.
- **Luồng chính:** GET `/staff/products` search name/SKU/brand, filter stock class, paginate 20; PATCH product chỉ `name`/`description`; PATCH stock yêu cầu `{expectedStock,stock}` và cập nhật nếu stock hiện tại khớp; GET customers chỉ role customer, search name/email/phone, paginate.
- **Thay thế:** stale stock → 409, UI refresh và thông báo.
- **Ngoại lệ:** invalid id/body/type/range 400; forbidden field 403; conflict stock 409; missing product 404.
- **Căn cứ:** inline route handlers `backend/src/routes/staffRoutes.js:L15-L85`; route mount `backend/src/app.js:L137-L153`; `StaffProductsPage.jsx`, `StaffCustomersPage.jsx`.

### UC-18 — Dashboard và báo cáo

- **Actor:** Admin; Staff có dashboard vận hành hạn chế.
- **Tiền điều kiện:** Admin auth cho dashboard/report; Staff auth cho `/staff`.
- **Hậu điều kiện:** read-only aggregation; FE có thể export daily report CSV.
- **Luồng chính Admin:** GET overview counts products/orders/pending/customer/staff/low-stock + paid non-cancelled revenue + recent 5. GET report accepts from/to/year; timezone Asia/Ho_Chi_Minh; cap 1–92 ngày; status counts theo order createdAt; revenue/top products chỉ completed + paid, theo createdAt; inventory hiện tại active stock ≤5.
- **Luồng Staff:** gọi listManagementOrders cho all + từng status, lấy public products và tính low stock client-side.
- **Thay thế:** dashboard/report load độc lập; FE báo lỗi riêng.
- **Ngoại lệ:** invalid date/year/range 400; Admin endpoints 401/403; Staff thực chất cần đủ role ở các APIs mà gọi.
- **Căn cứ:** `adminDashboardController.js:L7-L91`; `adminReportController.js:L1-L188`; `adminDashboardRoutes.js`, `adminReportRoutes.js`; `StaffDashboardPage.jsx:L60-L190`; `AdminDashboardPage.jsx`, `AdminReportsPage.jsx`.

### UC-19 — Notification

- **Actor:** Customer.
- **Tiền điều kiện:** customer authenticated; notification chỉ được sinh khi order có userId.
- **Hậu điều kiện:** readAt timestamp được set hoặc notification vẫn unread.
- **Luồng chính:** GET newest 30 + unreadCount; PATCH `/:id/read` chỉ update notification của user hiện tại; PATCH `/read-all`; FE poll 20 giây + focus/visibility và cập nhật optimistic sau response.
- **Thay thế:** order event có stable id `${orderId}:${type}`; upsert tránh duplicate event.
- **Ngoại lệ:** malformed notification ID 400; không tìm thấy notification thuộc mình 404.
- **Căn cứ:** `notificationController.js:L1-L32`; `notificationRoutes.js:L1-L13`; `orderNotifications.js:L1-L38`; `NotificationBell.jsx:L1-L128`.

### UC-20 — Admin quản trị account/role/status

- **Actor:** Admin.
- **Tiền điều kiện:** admin authenticated; ID target hợp lệ.
- **Hậu điều kiện:** list/detail trả safe DTO; role/status update persist.
- **Luồng chính:** GET list page/limit/q/role/status; GET detail; PATCH role với enum `customer|staff|admin`; PATCH status `active|blocked`.
- **Thay thế:** regex query được escape; admin có thể cấp role admin cho account khác trực tiếp API; UI Customer/Staff chỉ đưa ra chuyển Customer↔Staff.
- **Ngoại lệ:** không tìm thấy 404; self role/status update 400; role/status invalid 400 qua validator.
- **Căn cứ:** `adminUserController.js:L1-L68`; `userRoutes.js:L54-L87`; `userValidators.js:L29-L46`; `AdminUsersPage.jsx:L31-L282`.

## 6. Association / Include / Extend / Generalization

### 6.1 Association

Use case association là đường liền giữa actor và chức năng họ thực sự có thể khởi tạo. Public route gắn Guest + các role vì backend không yêu cầu login. Order creation gắn duy nhất Customer vì router áp dụng `protect, authorize('customer')`; admin/staff không thể checkout bằng account role đó.

### 6.2 Include

Chỉ dùng `<<include>>` cho hành vi bắt buộc khi UC cơ sở chạy:

1. **UC-08 Đặt đơn** `<<include>>` validate request + kiểm tra product/stock + tính totals: tất cả order đều phải qua `validateInput`, đọc product/giá/stock và tính total tại `createOrder`.
2. **UC-08 Đặt đơn** `<<include>>` reserve/decrement stock transactionally: với mọi đơn được tạo, stock bị trừ trong transaction.
3. **UC-11 Cập nhật order status** `<<include>>` ghi notification khi User-bound order: ghi notification là hành vi chung sau successful status update; service bỏ qua nếu legacy order không có `userId`.
4. **UC-12 Xác nhận payment** `<<include>>` notification paid: wrapper `updateOrderWithNotification` thực hiện cùng transaction khi cập nhật thành công; bỏ qua với order không có user.

Mũi tên UML: nét đứt `..>` có nhãn `<<include>>`, hướng **UC bao gồm → UC được include**. Notification condition `order.userId` được ghi như guard trong use case, không mở rộng thành hành vi được bảo đảm cho guest.

### 6.3 Extend

1. **UC-10 Hủy order Customer** `<<extend>>` **UC-09 Xem lịch sử order** — thao tác hủy là optional, chỉ xuất hiện với account order pending+unpaid của customer. Arrow từ UC-10 tới UC-09.
2. **UC-15 Admin phản hồi review** không phải `extend` UC-14 trên cùng màn hình actor; đây là chức năng riêng có route/authorization riêng. Có thể truy cập sau khi xem review, nhưng không biểu diễn `extend` nếu không mô hình hóa điểm mở rộng theo điều kiện trong use-case text.
3. **UC-03 Chat fallback** là nhánh lỗi nội bộ trong UC-03, không phải actor-initiated optional use case; không dùng `extend`.

Mũi tên UML: nét đứt `..>` với `<<extend>>`, hướng **UC mở rộng (extension) → UC cơ sở (base)**. Hạn chế QR cancel checkbox là guard/alternative flow của UC-10, không là một UC `extend`.

### 6.4 Generalization

`Admin --|> Staff`: Admin được chấp nhận bởi `staffRoutes` và `StaffRoute` (`role === 'admin'` được vào khu vực Staff), ngoài use case Admin riêng. UML generalization là đường liền, tam giác rỗng hướng về actor tổng quát **Staff**. Đây là quan hệ khả năng sử dụng của actor, không nói role database kế thừa hay Admin bị giới hạn ở quyền Staff.

Không vẽ Guest→Customer generalization: Guest không phải role/account model; việc đăng ký làm thay đổi trạng thái đăng nhập. Không vẽ Customer→Staff/Admin, vì quyền khác nhau.

## 7. MongoDB Models, schema và quan hệ

### 7.1 `User`

`backend/src/models/User.js:L3-L30`; export Mongoose model ở `L30`.

| Thuộc tính | Kiểu / ràng buộc | Ghi chú |
|---|---|---|
| `_id` | ObjectId (Mongoose default) | khóa document |
| `name` | String required, trim, max 100 | |
| `email` | String required, unique, lowercase, trim | unique index |
| `passwordHash` | String required, `select:false` | bcrypt hash; không trả public DTO |
| `role` | String enum customer/staff/admin, default customer | |
| `phone`, `address` | String trim | optional |
| `preferences` | embedded object: `budgetMax:Number`, `fragranceFamilies:[String]`, `occasions:[String]` | không có schema con riêng/ràng buộc Mongo được khai báo |
| `status` | enum active/blocked, default active | |
| `mustChangePassword` | Boolean default false | seed Admin đặt true; không thấy middleware bắt buộc đổi |
| `createdAt`, `updatedAt` | Date timestamps | |

Custom schema method/static/virtual không thấy khai báo; `toPublicUser` là mapper JS riêng (`backend/src/utils/toPublicUser.js:L2-L20`).

### 7.2 `Product`

`backend/src/models/Product.js:L3-L20`.

`sku:String` required unique trim; `name:String` required trim; `brand:String` required trim; `gender:String` required enum `Nam|Nữ|Unisex`; `scent:String` required; `size:String` required; `price:Number` required min 0; `notes:String=''`; `description:String=''`; `image:String=''`; `bg:String='bg-[#f2e5e2]'`; `stock:Number=0, min 0`; `isActive:Boolean=true`; timestamps.

Admin controller có thêm validation input (không phải schema): SKU uppercase/3–50 `[A-Z0-9_-]`, limits các field, price integer ≤1e10 và stock integer ≤1e6, image path `/products/...` (`adminProductController.js:L5-L72`). Schema chỉ tự bảo đảm những rule nêu trong model.

### 7.3 `Order` và embedded values

`backend/src/models/Order.js:L3-L53`.

**Embedded `OrderItem`** schema `_id:false`: `productId:ObjectId ref Product required`, `sku:String required`, `name:String required`, `size:String required`, `image:String=''`, `unitPrice:Number required min0`, `quantity:Number required min1`, `lineTotal:Number required min0`.

**Embedded `customer`:** `name:String required trim`, `phone:String required trim`, `address:String required trim`, `note:String=''`.

**Order root:** `code:String required unique`; `userId:ObjectId ref User default null index`; `items` array không rỗng theo custom validator; `subtotal/shipping/total:Number required min0`; `status` enum pending/confirmed/shipping/completed/cancelled, default pending; `paymentMethod` enum COD/BANK_QR default COD; `paymentStatus` enum unpaid/paid default unpaid; `cancellationReason:String trim max300 default ''`; `cancelledAt:Date|null`; `paidAt:Date|null`; `paidBy:ObjectId ref User|null`; `bankTransferReference:String trim max100 default ''`; `lookupTokenHash:String required select:false`; timestamps; compound index `{userId:1,createdAt:-1}`.

**Snapshot:** items copy giá/tên/SKU/size/image khi order tạo; bản ghi Product có thể thay sau nhưng order line vẫn giữ dữ liệu order. `lookupTokenHash` phục vụ lookup legacy; code tạo đơn hiện tại không trả raw token.

Không có custom order schema method/static/virtual.

### 7.4 `Review`

`backend/src/models/Review.js:L2-L12`: `userId:ObjectId ref User required`; `productId:ObjectId ref Product required`; `orderId:ObjectId ref Order required`; `displayName:String required max40`; `rating:Number required min1 max5 integer`; `comment:String trim max1000 default ''`; timestamps; unique compound `{userId,productId}` và index `{productId,createdAt:-1,_id:-1}`. Unique constraint giới hạn một đánh giá cho user–product, dù user có nhiều order chứa product đó.

### 7.5 `ReviewReply`

`backend/src/models/ReviewReply.js:L3-L10`: `reviewId:ObjectId required unique index`; `text:String required trim max1000`; `adminId:ObjectId required select:false`; timestamps. **Không khai báo `ref:'Review'` hoặc `ref:'User'`** cho hai ID; liên kết được controller tự thực hiện theo ObjectId, không phải populate-enforced relation.

### 7.6 `Favorite`

`backend/src/models/Favorite.js:L4-L26`: `user:ObjectId ref User required index`; `product:ObjectId ref Product required`; timestamps; unique compound `{user:1,product:1}`; sort index `{user:1,createdAt:-1}`.

### 7.7 `Notification`

`backend/src/models/Notification.js:L3-L15`: `_id:String required` (dạng `${orderId}:${type}` do service); `userId:ObjectId ref User required`; `orderId:ObjectId ref Order required`; `orderCode:String required`; `type` enum pending/confirmed/shipping/completed/cancelled/paid; title/message required strings; `readAt:Date|null`; timestamps; indexes `{userId:1,createdAt:-1,_id:-1}` và `{userId:1,readAt:1}`.

### 7.8 Các liên kết database và bội số mô hình

| Nguồn → đích | Multiplicity logic | Cơ chế/giới hạn |
|---|---:|---|
| User → Order | User `0..*`; Order `0..1` User | optional `Order.userId`; legacy guest null; ref không phải Mongo FK |
| Order → OrderItem | Order `1..*` (validation nonempty); item thuộc đúng 1 Order | embedded array, composition |
| Order → customer snapshot | Order `1`; embedded value | embedded document, không User ref |
| Product → OrderItem | Product `0..*`; item có 1 `productId` | ref + denormalized snapshot; historical item không tự mất khi product đổi |
| User → Review | User `0..*`; Review có 1 User | `ref`; review controller |
| Product → Review | Product `0..*`; Review có 1 Product | `ref`; unique user/product |
| Order → Review | Order `0..*`; Review ghi 1 order | ref; một review/product/user không enforce 1 per order |
| User → Favorite | User `0..*`; Favorite có 1 User | unique user/product pair |
| Product → Favorite | Product `0..*`; Favorite có 1 Product | ref |
| User → Notification | User `0..*`; Notification có 1 User | ref; chỉ sinh nếu order.userId có giá trị |
| Order → Notification | Order có `0..*` event types; Notification gắn 1 Order | ref; stable ID mỗi `type` |
| Review → ReviewReply | Review `0..1`; reply trỏ 1 reviewId | unique `reviewId`, không khai báo `ref` |
| User → ReviewReply | Admin User logic `0..*`; reply ghi 1 adminId | không khai báo `ref:'User'`; `select:false` |
| User → preferences | User `1`; embedded preference `0..1` | value object, không collection riêng |

Không có cascade delete/foreign-key enforcement được khai báo. Không thấy `populate`; controller tự lấy map tên user/product ở admin reviews.

### 7.9 Class diagram: cách đọc

- UML domain entity `OrderItem`/`CustomerSnapshot` là **lớp nghiệp vụ** được mô hình từ embedded schemas; chúng không export thành top-level Mongoose model.
- `User`, `Product`, `Order`, `Review`, `ReviewReply`, `Favorite`, `Notification` là model Mongoose thực tế. Controller/service/React component là class/module/function JS, không tự động xem thành entity.
- Aggregation: các ID reference User/Product/Order/ReviewReply là liên kết yếu; deletion policy chưa có.
- Composition: embedded Order–OrderItem và Order–CustomerSnapshot có vòng đời gắn document Order.
- Dependency: controller → models/services; frontend pages → service modules/API. Đây là code dependency, không phải persistent association.
- Generalization giữa các role actor **không** là kế thừa schema class `User`; role là enum field.

## 8. API inventory

Base path là `/api`; mount cụ thể tại `backend/src/app.js:L79-L158`. API không được đánh dấu công khai theo suy đoán: cột Auth lấy từ router; “public” nghĩa không có `protect` ở route. Body/response chỉ nêu field do controller dùng/trả. `next(error)` cuối pipeline xử lý theo `errorHandler`.

### 8.1 Health, auth, user, catalog

| Method + path | Request | Response thành công / lỗi chính | Middleware | Handler |
|---|---|---|---|---|
| `GET /api/health` | none | `{success,status,database,time}`; 200 nếu DB ready, 503 nếu chưa | none | `healthRoutes` inline |
| `POST /api/auth/register` | `{name,email,password}` | 201 `{success:true,user}`; email duplicate 409 | `authLimiter`, `registerRules`, `validate` | `authController.register` |
| `POST /api/auth/login` | `{email,password}` | `{success:true,user}`; invalid credential 401, blocked 403 | `authLimiter`, `loginRules`, `validate` | `authController.login` |
| `POST /api/auth/logout` | none | `{success:true,message}` | none | `authController.logout` |
| `GET /api/auth/me` | cookie `token` | `{success:true,user}` | `protect` | `authController.getMe` |
| `PATCH /api/users/me` | `{name?,phone?,address?,preferences?}` | `{success:true,user}` | Router-wide `protect`; `updateProfileRules`, `validate` | `userController.updateMe` |
| `PATCH /api/users/me/password` | `{currentPassword,newPassword}` | `{success:true,message}` | `protect`, `authLimiter`, password rules, validate | `userController.changePassword` |
| `GET /api/users?page&limit&q&role&status` | query optional | `{success,users,pagination:{page,limit,total,totalPages}}` | `protect`, `authorize('admin')`, list rules | `adminUserController.listUsers` |
| `GET /api/users/:id` | path ObjectId | `{success,user}` | `protect`, admin, id rule | `getUserById` |
| `PATCH /api/users/:id/role` | `{role}` | `{success,user}` | `protect`, admin, id+role rules | `updateUserRole` |
| `PATCH /api/users/:id/status` | `{status}` | `{success,user}` | `protect`, admin, id+status rules | `updateUserStatus` |
| `GET /api/products` | none | `{success:true,products:[client product DTO]}` | none | `productController.getProducts` |
| `GET /api/products/:id` | ObjectId path | `{success:true,product}`; id invalid 400 / missing 404 | none | `productController.getProductById` |

### 8.2 Orders, payments, favorites

| Method + path | Request | Response thành công / lỗi chính | Middleware | Handler |
|---|---|---|---|---|
| `GET /api/orders/mine` | cookie JWT | `{success:true,orders:[order DTO]}`; private no-store | `protect`, customer | `listMyOrders` |
| `POST /api/orders/account` | `{customer:{name,phone,address,note?},items:[{id,quantity}],paymentMethod?}` | 201 `{success,message,order}`; validation 400/409; unauthorized 401/403 | `protect`, customer, order limiter | `createOrder` |
| `POST /api/orders` | body trên | tương tự `/account`; legacy client compatibility, **vẫn login customer bắt buộc** | `protect`, customer, order limiter | `createOrder` |
| `GET /api/orders/:id` | header `X-Order-Token` 64 hex | `{success:true,order}` nếu `userId:null`; lỗi 403/404 | order limiter; không bắt login | `getGuestOrder` |
| `PATCH /api/orders/:id/cancel` | `{reason,notTransferred?}` | `{success,message,order}`; lỗi 400/403/404/409 | `protect`, customer, order limiter | `cancelMyOrder` |
| `GET /api/management/orders?page&limit&status&q` | filter/pagination | `{success,orders,pagination:{page,limit,total,pages}}` | router `protect`, `authorize('admin','staff')` | `listManagementOrders` |
| `PATCH /api/management/orders/:id/status` | `{status}` | `{success,message,order}`; invalid/conflict 400/404/409 | same management guard | `changeManagementOrderStatus` |
| `PATCH /api/management/orders/:id/collect-cod` | none | `{success,message,order}`; chỉ completed+COD+unpaid, else 409 | same | `confirmCollectedCOD` |
| `PATCH /api/management/orders/:id/confirm-transfer` | `{verified:true,bankTransferReference?}` | `{success,message,order}`; not verified 400; stale/ineligible 409 | same | `confirmBankTransfer` |
| `GET /api/favorites` | cookie | `{success,userId,ids}` | router-wide `protect` | `listFavorites` |
| `POST /api/favorites/import` | `{ids:[productId...]}` ≤200 | `{success,userId,ids}` | `protect` | `importFavorites` |
| `PUT /api/favorites/:productId` | path product ID | `{success,userId,ids}`; invalid 400/missing inactive 404/quota 400 | `protect` | `addFavorite` |
| `DELETE /api/favorites/:productId` | path product ID | `{success,userId,ids}` | `protect` | `deleteFavorite` |
| `DELETE /api/favorites` | none | `{success,userId,ids:[]}` | `protect` | `clearFavorites` |

### 8.3 Reviews, notifications, AI

| Method + path | Request | Response thành công / lỗi chính | Middleware | Handler |
|---|---|---|---|---|
| `GET /api/reviews/mine` | cookie | `{reviews:[review DTO]}`; no-store | `protect`; controller customerOnly | `listMine` |
| `GET /api/reviews/summary?ids=id,id` | ≤100 comma separated ObjectIds | `{summaries:{id:{average,count}}}` | none | `listSummaries` |
| `GET /api/reviews/product/:productId?page&rating` | product ID, page 1..10000, rating 0..5 | `{summary:{average,count,distribution},reviews,page,total,hasMore}` | none | `listProduct` |
| `POST /api/reviews` | `{productId,orderId,rating,comment?}` | 201 `{review,message}`; 400/403/404/409 | `protect`, review limiter; controller Customer-only | `createReview` |
| `GET /api/reviews/admin?page` | page | `{reviews,pagination}`; no-store | `protect`, admin | `listAdminReviews` |
| `PUT /api/reviews/admin/:reviewId/reply` | `{text}` | `{message,adminReply}`; 400/403/404/409 | `protect`, admin, review limiter | `saveAdminReply` |
| `GET /api/notifications` | cookie | `{notifications:[latest 30],unreadCount}`; no-store | `protect`, role customer | `listNotifications` |
| `PATCH /api/notifications/read-all` | none | `{success:true}` | `protect`, customer | `readAllNotifications` |
| `PATCH /api/notifications/:id/read` | notification composite ID | `{success:true}`; invalid 400/not found 404 | `protect`, customer | `readNotification` |
| `GET /api/ai/options` | none | `{success,genders,scents,occasions}` | none | `getAiOptions` |
| `POST /api/ai/recommendations` | `{gender,scent,occasion,budgetMax}` | `{success,mode:'rule-based',message,suggestions}` | none | `getAiRecommendations` |
| `POST /api/ai/chat` | `{message,history?,lastProductIds?,selectedProductId?}` | `{success,mode,reply,products,notice?}`; 400 invalid input, 500 DB | AI limiter 20/15min/IP | `postAiChat` |

### 8.4 Admin catalog, report, Staff

| Method + path | Request | Response thành công / lỗi chính | Middleware | Handler |
|---|---|---|---|---|
| `GET /api/admin/dashboard/overview` | none | `{success,stats,recentOrders}` | `protect`, admin | `getDashboardOverview` |
| `GET /api/admin/products` | none | `{success,products}` gồm cả inactive | `protect`, admin | `listAdminProducts` |
| `POST /api/admin/products` | product field whitelist | 201 `{success,product}`; SKU duplicate 409 | `protect`, admin | `createAdminProduct` |
| `PATCH /api/admin/products/:id` | non-empty changes whitelist | `{success,product}`; 400/404/409 | `protect`, admin | `updateAdminProduct` |
| `GET /api/admin/reports?from&to&year` | date period; `from/to` max 92 ngày | `{success,period,summary,statusCounts,dailyRevenue,monthlyRevenue,topProducts,lowStockProducts}` | `protect`, admin | `getAdminReport` |
| `GET /api/staff/products?q&stock&page` | filter/page, limit fixed 20 | `{success,products,pagination}` | `protect`; Staff factory guard accepts staff/admin; no-store | Inline `createStaffRouter` |
| `PATCH /api/staff/products/:id` | `{name?,description?}` only | `{success,product,message}` | same Staff guard | Inline handler |
| `PATCH /api/staff/products/:id/stock` | `{expectedStock,stock}` | `{success,product,message}`; stale 409 | same | Inline handler |
| `GET /api/staff/customers?q&page` | search + page, limit 20 | `{success,customers,pagination}` | same | Inline handler |

**Middleware dùng chung:** `protect` chỉ nhận cookie `token`, verify JWT và query User; blocked không qua. `authorize` kiểm tra role exact allowlist. Các router xác định quyền; validators chỉ được áp dụng ở route đã nêu. `errorHandler` mặc định 500 response message generic.

### 8.5 API response boundaries và mismatch

- Public product DTO (`productController.toClient`) không trả sku/isActive/createdAt; Admin/Staff DTO có các field khác nhau.
- Order customer DTO (`getOrderForClient`) có payment/cancel fields, không có `userId`, bankTransferReference hoặc raw lookup token. Management DTO có userId/bankTransferReference.
- Customer `/orders/mine` giới hạn 100, management pagination limit max 30; FE management service mặc định limit 10.
- `GET /reviews/summary` FE chia IDs theo chunk 100; endpoint từ chối list rỗng, quá 100 hoặc invalid ID.
- API test file là ví dụ manual, không bằng chứng rằng các request đã được chạy.

## 9. Luồng tuần tự để vẽ Sequence Diagram

### 9.1 Đặt order và QR

Participants: Customer, CheckoutPage, `orderService.createOrder`, Axios, Express Router, `protect`, `createOrder`, Product, MongoDB session, Order, notification service.

1. Customer submit → `CheckoutPage.onSubmit(event)`.
2. UI guard `submitting.current || completed.current || authLoading`, `customerAllowed`, cart length và validate name/phone/address. Nếu fail: set error; không gọi API.
3. Gọi `createOrder(cart, customer, true, paymentMethod)`; service chỉ serialize `{id,quantity}` từ cart items; chọn `/orders/account`.
4. Axios gửi POST cookie credential; Express route chạy protect → authorize customer → orderLimiter.
5. Controller kiểm tra user role/status, `validateInput`, sinh order code và random token/hash, start session.
6. `session.withTransaction`:
   - query toàn bộ product `_id in request` và `isActive:true`;
   - nếu số product không khớp → throw RequestError 400;
   - loop mỗi input item: lookup product map, validate price/stock, tạo snapshot item + line total;
   - reduce subtotal; tính shipping (subtotal ≥ 1,500,000 → 0, còn lại 30,000);
   - loop snapshot lines: conditional `Product.updateOne(stock >= quantity, $inc stock:-quantity)`; nếu không modify 1 row → conflict;
   - create Order (`pending`,`unpaid`) với `userId=req.user._id`;
   - `recordOrderNotification(order,'pending',session)`.
7. Commit → trả 201 `{success,message,order}`. Error transaction → rollback; RequestError trả status/messaging; lỗi khác `next(error)`. `finally` endSession.
8. FE xác nhận `order.id`, mark completed; xóa từng cart item.
9. `alt paymentMethod`:
   - `[BANK_QR]` → navigate `/payment/:id`; PaymentPage truy vấn `/orders/mine` và tìm id, render ảnh QR tĩnh + `order.total`/`order.code`.
   - `[COD]` → navigate `/orders`.
10. Customer không có message/API xác nhận thanh toán; chờ Staff/Admin đối soát.

**Căn cứ:** `backend/src/controllers/orderController.js:L84-L178`; `backend/src/routes/orderRoutes.js:L16-L23`; `backend/src/services/orderNotifications.js:L14-L24`; `frontend/src/pages/CheckoutPage.jsx:L34-L126`; `frontend/src/services/orderService.js:L1-L10`; `frontend/src/pages/PaymentPage.jsx`.

### 9.2 Hủy order Customer

1. `OrderHistoryPage` thấy `user.role==='customer'`, `source==='account'`, `status==='pending'`, `paymentStatus==='unpaid'`; button mở lý do.
2. `alt paymentMethod`:
   - `[BANK_QR]`: yêu cầu Customer tick `notTransferred`; chưa tick thì không cho submit.
   - `[COD]`: không cần flag.
3. `handleCancel` trước tiên gọi `getMyOrders()` đọc lại; nếu order không đủ điều kiện thì refresh và không gửi mutation.
4. gọi `cancelMyOrder(id, reason, notTransferred)` → PATCH, protect/customer/limiter.
5. backend validates role/id/reason; transaction query `{_id,userId}`; check pending/unpaid/QR flag; `findOneAndUpdate` có state guard → cancelled.
6. loop items: increment stock; nếu bất kỳ product missing → throw, rollback cancel/stock trước đó.
7. `recordOrderNotification(changed,'cancelled',session)`, commit và trả DTO.
8. `alt success/failure`: success FE chỉ cập nhật nếu response có đúng id + status cancelled; lỗi reload.

**Căn cứ:** `orderController.js:L218-L275`; `OrderHistoryPage.jsx:L72-L145`, `L272-L340`.

### 9.3 Quản lý trạng thái và thanh toán

1. Staff/Admin console gọi `listManagementOrders({page,status,q})` → GET list + pagination.
2. User chọn hành động → UI confirm (hủy/QR delivery/COD).
3. `alt action`:
   - `[status change]`: PATCH `/:id/status`; server kiểm tra transition. Với QR chưa paid, target shipping/completed bị từ chối; cancelled yêu cầu unpaid. Transaction update + hoàn stock nếu cancel + notification.
   - `[QR confirm]`: PATCH `/:id/confirm-transfer` `{verified:true, bankTransferReference}`; server chỉ BANK_QR unpaid pending/confirmed.
   - `[COD confirm]`: PATCH `/:id/collect-cod`; server chỉ COD unpaid completed.
4. Payment helpers dùng `updateOrderWithNotification`; update thành công thì upsert paid event trong cùng transaction; trả DTO; FE reload list.
5. `alt error`: 400 invalid; 404 missing; 409 trạng thái đã thay đổi/không đủ điều kiện; server 500 generic.

**Căn cứ:** `managementOrderController.js:L55-L239`; `orderNotifications.js:L26-L38`; `AdminOrdersPage.jsx:L61-L175`; `StaffPaymentsPage.jsx:L10-L48`.

### 9.4 Chat AI

1. Customer/Guest nhập câu → FE cắt history gần nhất 12 turn trước khi append current user turn.
2. `sendAiChat` POST `/ai/chat` timeout Axios 35s; limiter 20/15 phút/IP.
3. backend validate request; derive budget từ latest user turn/message; infer preferences; detect shopping; collect ref IDs.
4. `par` queries: shopping thì fetch catalog active+stock>0+budget cap tối đa 200; refs query song song; chào hỏi không tải catalog.
5. filter/sort products; build candidate catalog tối đa 18; redact email/phone trong prompt; build Gemini JSON prompt.
6. `try`: call Gemini REST, parse JSON; chỉ chấp nhận product IDs trong map, unique, active, stock>0, <=budget; tối đa 3 cards; return mode gemini.
7. `alt catch Gemini`: warn mã lỗi/status, local fallback response built from DB; return mode local-fallback + notice.
8. `alt DB/outer failure`: return 500.
9. FE render reply/cards; `chooseProduct` lưu selected ID rồi gửi chat message; không tự tạo cart/order.

**Căn cứ:** `aiChatController.js:L140-L223`; `geminiChatService.js:L5-L206`; `AiFinderPage.jsx:L62-L159`; `aiRoutes.js:L12-L20`.

### 9.5 Tạo review và trả lời

1. UI render review form chỉ cho account order completed và chọn order mới nhất cho product; gửi `{orderId,productId,rating,comment}`.
2. POST review route protect + limiter → `customerOnly` → validate input.
3. Query `Order.exists` theo id/userId/completed/items.productId; nếu false return 403; sau đó kiểm tra Product exists.
4. dựng display name masked từ phần cuối `req.user.name`; create Review; unique collision → 409.
5. `alt Admin` GET `/reviews/admin` đọc review/product/user maps; PUT reply route protect/admin/limiter → validate body và review exists → upsert ReviewReply.
6. Public GET product reviews load reply map; trả reply text + updatedAt; không trả adminId.

**Căn cứ:** `reviewController.js:L22-L125`; `Review.js:L1-L12`; `ReviewReply.js:L1-L12`; `reviewRoutes.js:L7-L12`.

### 9.6 Xác thực và favorites

**Auth:** App mount `AuthProvider` → `restoreSession` GET `/auth/me`; `protect` đọc `req.cookies.token`, verify, fetch User, block-check → `req.user`; `authorize` role check; FE `ProtectedRoute/AdminRoute/StaffRoute` chỉ route guard bổ trợ. Login/register set cookie; logout clear cookie sau response thành công.

**Favorites:** `useFavorites` derive userId; `alt !user` local storage toggle; `alt user` call `loadRemoteFavorites` một lần, GET favorites, kiểm tra returned userId, import old per-account keys nếu có, chỉ xóa local old keys sau import thành công; mutation PUT/DELETE; unique index xử lý concurrent duplicate; state cache được clear khi logout.

**Căn cứ:** `AuthContext.jsx:L10-L62`; `auth.js:L6-L32`; `favoritesStorage.js:L12-L69`; `useFavorites.js:L22-L102`; `remoteFavoritesStore.js:L67-L145`.

## 10. Luồng hoạt động để vẽ Activity Diagram

### 10.1 Swimlanes

Đề xuất swimlanes phù hợp với actual responsibility:

1. **Customer / Browser** — nhập request, UI validation, confirm/checkbox, hiển thị kết quả.
2. **React Frontend** — pages/contexts/services/local storage.
3. **Express API / Middleware** — route, role, rate limit, validate.
4. **Business Controller / Service** — use case logic.
5. **MongoDB / Mongoose** — read/write/session/transaction.
6. **Gemini** — chỉ activity chat generation, có fallback.

### 10.2 Activity tạo đơn

```text
Initial
→ Customer chọn product → sửa cart local
→ Mở checkout
→ [Auth loading?] yes: chờ; no → [active customer?]
   no → login/register gate → [đăng nhập customer?] no: quay lại/thoát; yes: tiếp tục
→ [cart rỗng?] yes: hiển thị empty → Final
→ Nhập customer info + payment method
→ [FE input hợp lệ?] no: hiện validation error → nhập lại
→ POST order
→ protect JWT → authorize customer → rate limit
→ [Auth/role/rate/input hợp lệ?] no: trả lỗi → giữ cart → Final/error state
→ Begin Mongo transaction
→ query active products
→ [đủ product?] no: rollback → trả 400
→ loop item input:
     đọc product → [price valid & stock >= quantity?]
     no: rollback toàn transaction → lỗi 400/409
     yes: snapshot item + lineTotal
→ tính subtotal/shipping/total
→ loop item: compare stock và decrement
     [đúng một record modified?] no: rollback tất cả → 409
→ tạo Order pending/unpaid
→ upsert pending Notification nếu userId
→ commit
→ [response có order id?] no: không xóa cart, cảnh báo kiểm tra history
   yes: xóa cart
→ [paymentMethod=BANK_QR?] yes: PaymentPage QR/manual wait
   no: OrderHistory
→ Final
```

Loop có căn cứ: `items.map` validate/build và `for...of` decrement trong `orderController.createOrder`; guard/các nhánh transaction tại `backend/src/controllers/orderController.js:L84-L178`. Không có retry loop do client trong code.

### 10.3 Activity hủy đơn

```text
Initial
→ Customer mở OrderHistory
→ [Customer account order pending + unpaid?] no: không hiển thị action → Final
→ Chọn Hủy → nhập/chọn reason
→ [QR?] yes → tick xác nhận chưa chuyển?
                 no → disable submit
→ UI GET latest orders
→ [vẫn pending + unpaid?] no → refresh + error → Final
→ PATCH cancel
→ protect + customer + limiter
→ [reason/id/ownership/state/QR guard hợp lệ?] no → trả lỗi → Final
→ Begin transaction → conditional update cancel
→ loop items, increment inventory
→ [mọi product tồn tại?] no → rollback toàn bộ
→ tạo notification → commit
→ [API success?] yes update UI / no reload server state
→ Final
```

### 10.4 Activity xử lý Staff/Admin

```text
Initial → authenticate role Staff/Admin → GET filtered orders
→ chọn một order/action
→ [target=confirmed/shipping/completed/cancelled?]
   transition map check
   → [legal?] no 409
   → [target shipping/completed và QR unpaid?] yes 409
   → [target cancelled và paid?] yes 409
   → conditional state update
   → [cancelled?] yes loop item stock increment trong transaction
   → notification event
   → commit
→ [payment confirmation action?]
   QR: [verified?] → DB update nếu BANK_QR/unpaid/pending|confirmed
   COD: DB update nếu COD/unpaid/completed
→ trả response → refresh view
→ Final
```

Transition map chính xác: pending→confirmed/cancelled; confirmed→shipping/cancelled; shipping→completed; completed/cancelled không có bước tiếp (`managementOrderController.js:L5-L12`).

### 10.5 Activity chat AI

```text
Initial → FE validate message ≤500 → assemble history ≤12, refs ≤5
→ POST chat → limiter → backend validate
→ [invalid?] yes 400 → render error
→ derive budget/preferences/intent
→ [shopping or has refs?] → DB query catalog/ref; otherwise skip catalog query
→ build candidates/prompt (PII email/phone redaction)
→ call Gemini
→ [Gemini response ok?]
   yes → parse JSON → [IDs exist/unique/active/stock/budget?]
          accept valid cards (max 3) → render Gemini answer
   no → local rule-based fallback using MongoDB products → render notice
→ [database error?] yes 500
→ Final
```

## 11. Quy tắc nghiệp vụ

### Catalog / cart

1. Public catalog/detail chỉ đọc Product `isActive:true`; Admin list thấy cả inactive. `productController.js:L22-L48`, `adminProductController.js:L99-L105`.
2. Giá/stock trong cart chỉ preview; backend nhận product ID và quantity rồi lấy price/name/stock authoritative từ MongoDB (`orderController.js:L100-L151`).
3. Shipping là 30,000 VND khi subtotal dưới 1,500,000; miễn phí khi đạt ngưỡng, được server tính lại (`orderController.js:L15`, `L130-L131`; FE `data/products.js:L16`).
4. Mỗi request order có 1–30 dòng khác nhau; quantity 1–99; duplicate product ID bị từ chối; không đặt sản phẩm inactive hoặc thiếu stock (`orderController.js:L35-L81`).
5. Admin ẩn/hiện bằng `isActive`; không có hard-delete admin product API. Staff chỉ sửa name/description và stock; stock update compare-and-set để tránh ghi đè thay đổi đồng thời (`adminProductController.js:L112-L136`; `staffRoutes.js:L41-L75`).
6. Favorites tối đa 200 ID mỗi user/client; unique Mongo pair; danh sách lấy product info mới từ public API, không snapshot giá/tên (`favoriteController.js:L7-L8`, `L36-L70`, `Favorite.js:L1-L27`).

### Order, inventory, payment

7. Order mới chỉ tài khoản customer tạo; `userId` lấy từ verified cookie, không từ request body (`orderController.js:L84-L95`; `orderRoutes.js:L16-L21`).
8. Order khởi tạo pending/unpaid; payment method chỉ COD/BANK_QR (`Order.js:L35-L40`; `orderController.js:L152-L155`).
9. Mọi line item giữ snapshot sku/name/size/image/unitPrice/quantity/lineTotal; inventory decrement và order insert cùng transaction (`orderController.js:L109-L158`).
10. Customer chỉ hủy order của mình ở pending + unpaid; lý do bắt buộc 1–300 char; QR yêu cầu tuyên bố chưa chuyển; hủy hoàn stock cùng transaction (`orderController.js:L218-L270`).
11. Staff/Admin có thể hủy ở pending hoặc confirmed theo transition map, nhưng chỉ khi unpaid; backend hoàn kho cùng transaction (`managementOrderController.js:L5-L12`, `L104-L160`).
12. QR phải được mark paid trước shipping/completed; manual confirmation chỉ cho BANK_QR unpaid đang pending/confirmed. Mã giao dịch có thể rỗng theo backend; nếu nhập thì 4–100 chars (`managementOrderController.js:L124-L126`, `L194-L235`).
13. COD paid chỉ sau khi status completed và Staff/Admin xác nhận đã thu tiền (`managementOrderController.js:L164-L188`).
14. Paid order không có refund/cancel flow; management cancel paid bị từ chối 409. Không có external payment webhook/provider trong source.
15. Order status và payment status là hai thuộc tính độc lập; ví dụ QR có thể paid khi order pending/confirmed, COD chỉ được paid lúc completed. PaymentPage không ghi nhận payment.
16. Read customer history private/no-store, tối đa 100; manager search limit max 30 (`orderController.js:L180-L190`; `managementOrderController.js:L55-L101`).

### Review / notification / account

17. Review chỉ Customer có thể tạo; order phải owned + completed + chứa product; 1 unique review/user/product; rating integer 1..5; comment optional max1000 (`reviewController.js:L31-L47`, `Review.js:L3-L11`).
18. Public display che tên dạng phần cuối + `***`; Admin listing mới lấy tên đầy đủ; public reply không trả adminId (`reviewController.js:L31-L47`, `L81-L125`).
19. Mỗi review có thể có tối đa một reply, sửa reply bằng upsert; không thay đổi rating/comment review gốc (`ReviewReply.js:L3-L8`; controller `L101-L125`).
20. Notifications là in-app collection, event types pending/confirmed/shipping/completed/cancelled/paid; không thấy email/SMS/push/websocket transport. Notification không tạo cho order `userId:null` (`orderNotifications.js:L1-L24`).
21. Notification list tối đa 30; mark-one/all chỉ trên `userId` của cookie; UI bell chỉ render Customer (`notificationRoutes.js:L4-L8`; `notificationController.js:L4-L29`; FE `NotificationBell.jsx:L111-L118`).
22. Đăng ký không cho client set role; role mặc định Customer; Admin seed mới đặt role admin (`authController.js:L9-L22`; `seedAdmin.js`).
23. Account profile endpoint không nhận role/status/email; public mapper không trả password hash (`userController.js:L8-L24`; `toPublicUser.js:L1-L20`).

### Analytics

24. Dashboard overview revenue: mọi order có paymentStatus paid và status không cancelled; không giới hạn completed (`adminDashboardController.js:L41-L56`).
25. Report revenue/top-products: chỉ status completed + paymentStatus paid; lọc theo **createdAt** trong khoảng ngày Việt Nam vì model không có paidAt được dùng làm mốc aggregation (`adminReportController.js:L47-L118`, response note `L148-L149`).
26. Report summary statusCounts / totalOrders gồm tất cả trạng thái được tạo trong kỳ; active/low stock là trạng thái hiện tại, không phụ thuộc khoảng ngày (`adminReportController.js:L51-L55`, `L107-L115`, `L119-L161`).
27. Không có cost/margin/refund nên report là tiền đã thu/revenue, không có căn cứ tính lợi nhuận.

## 12. State machine đơn hàng và thanh toán

### 12.1 Order status

```text
[Initial] → pending
pending   → confirmed | cancelled
confirmed → shipping  | cancelled
shipping  → completed
completed → [Final]
cancelled → [Final]
```

Mũi tên `pending → cancelled`/`confirmed → cancelled` chỉ cho phép nếu `paymentStatus==='unpaid'`. Customer API chỉ cho hủy `pending`; management API cho phép hủy `pending|confirmed` theo TRANSITIONS. QR `unpaid` không được đưa sang shipping/completed. Căn cứ: `backend/src/controllers/managementOrderController.js:L5-L12`, `L121-L129`; customer cancel `backend/src/controllers/orderController.js:L237-L248`.

### 12.2 Payment status

```text
new order → unpaid
unpaid -- QR: manual verify + pending|confirmed --> paid
unpaid -- COD: order completed + staff confirms --> paid
paid → không có payment transition tiếp theo trong source
```

Không tự chuyển `paid` khi khách gửi order hoặc xem QR. `paidAt` và `paidBy` chỉ set ở reconciliation endpoints. QR reference optional ở backend. **Không mô hình hóa** `refunded`, `failed`, `processing` vì schema không có.

### 12.3 Product + inventory lifecycle liên quan

Create order transaction: stock -= quantity. Cancel order transaction: stock += quantity. Delivery/completion không thay đổi stock. Staff stock edit là một PATCH compare-and-set riêng, không transaction chung với order lifecycle; conflict guard so sánh `expectedStock`.

## 13. AI tư vấn nước hoa

### 13.1 Endpoint rule-based

`GET /api/ai/options` trả gender options `Bất kỳ|Nam|Nữ|Unisex`, occasion `Không quan trọng|Hằng ngày|Đi làm|Hẹn hò|Dự tiệc|Làm quà`, scents distinct từ Product active + stock > 0. `POST /recommendations` chỉ nhận gender/scent/occasion/budgetMax và chặn extra fields; budget integer 1..100m.

`recommendationEngine.validForPreference` loại inactive, invalid/negative price, out-of-stock, over-budget, scent mismatch; gender Nam/Nữ nhận cùng gender hoặc Unisex; lựa chọn Unisex chỉ nhận Unisex. `scoreOne` bắt đầu 20; scent đã chọn +45; gender match +12 hoặc unisex +7; occasion family +17 và matched description/notes keyword + tối đa 15; sort score desc, price asc, name vi; topK clamp 1..5. Evidence: `backend/src/services/recommendationEngine.js:L4-L116`.

### 13.2 Generative chat implementation

- Controller limit `MAX_HISTORY=12`, `MAX_REFERENCE=5`, DB `QUERY_LIMIT=200`, prompt catalog `PROMPT_CATALOG_LIMIT=18` (`aiChatController.js:L5-L10`).
- Gemini default model constant `gemini-3.5-flash-lite`; environment variables được đọc tại runtime nhưng giá trị không được trích dẫn (`geminiChatService.js:L3`, `L144-L150`).
- `latestBudget` duyệt user messages từ mới nhất; hiểu pattern “triệu/tr”, “nghìn/k”, số có dấu ngăn, và cap 100m (`geminiChatService.js:L10-L34`).
- PII redaction hiện có regex email và số điện thoại trước khi build prompt; message/history vẫn có thể chứa nội dung cá nhân không match regex. Controller ghi log mã lỗi, không log prompt/message/key ở fallback (`geminiChatService.js:L36-L40`, `L84-L98`; `aiChatController.js:L197-L215`).
- Hệ thống chọn MongoDB products trước; Gemini chỉ tạo conversational reply/reason/card IDs. Parser bỏ IDs không có trong candidate map, duplicate, inactive, out of stock, vượt budget; output tối đa 3 products (`geminiChatService.js:L100-L142`).
- Gemini request outbound qua fetch, API key header, timeout bounded 6–20s (default request 14s), JSON response mode, không retry 429/503 (`geminiChatService.js:L144-L205`).
- Nếu Gemini fail, `fallbackReply` dùng DB `best`/`refs` để chào hỏi, hỏi rõ chai chốt, tư vấn tối đa ba sản phẩm thực; không tạo order (`aiChatController.js:L60-L138`).
- Chat conversation state chỉ ở React component; reload trang mất lịch sử. Không có collection conversation.

### 13.3 Phân biệt “AI” trong giao diện

`AiFinderPage` đang dùng Gemini chat API (`sendAiChat`). Rule-based `/recommendations` endpoint vẫn có nhưng không được trang chat gọi. Sản phẩm hiển thị trong fallback/generative đều được kiểm chứng từ MongoDB ở backend; nội dung tư vấn tự nhiên từ model không được kiểm chứng tính đúng của lời mô tả ngoài product IDs/prices/stock.

## 14. Xác thực, phân quyền và bảo mật

### Hiện có trong code

- JWT payload `{id:userId}`, expiry 7 days; cookie `httpOnly`; `secure` production; `sameSite:none` production / `lax` otherwise; `maxAge` 7 ngày (`backend/src/utils/token.js:L1-L19`).
- `protect` yêu cầu cookie, verify với JWT secret runtime, query User mỗi request, check tài khoản tồn tại và blocked; `authorize` allowlist role (`backend/src/middleware/auth.js:L6-L31`).
- Password hash bcrypt cost 12, hash không được select mặc định; public DTO allowlist không trả hash (`authController.js:L18-L32`; `User.js:L14`; `toPublicUser.js:L1-L20`).
- Register chỉ nhận 3 trường, không nhận role; email unique; login dùng generic message cho sai email/password; auth limiter 20/15m/IP (`authController.js:L9-L37`; `authValidators.js`; `rateLimiters.js`).
- Helmet; CORS allow origin từ configured Client URL + credentials; Morgan chỉ nonproduction; error handler 500 generic (`app.js:L59-L73`, `L159-L160`; `errorHandler.js:L6-L15`).
- Admin product input whitelist; user profile whitelist; staff update whitelist; regex queries escape user input; order price/stock luôn đọc DB; inventory atomic conditional update; notification ownership filter.
- Review only completed owned orders; favorites/order/notification query scoped to requester where applicable.
- Gemini key không nằm ở frontend; backend chuyển prompt qua outbound API. Frontend copy cảnh báo không gửi mật khẩu/OTP/payment info.

### Rủi ro/giới hạn kiểm chứng từ code

- `mustChangePassword` được seed true và reset false khi đổi password, nhưng không thấy auth middleware/API/UI enforcement bắt đổi trước khi dùng app. Tên field không chứng minh tính cưỡng chế.
- `updateUserRole` validator cho phép `admin`; UI chỉ cấp/bỏ staff; backend chặn tự đổi quyền của mình, nhưng không chặn Admin cấp quyền admin cho tài khoản khác.
- CSRF strategy không được khai báo rõ (không thấy CSRF token middleware); cookie production `SameSite=None` nếu cross-site. **Không kết luận có thể khai thác** chỉ từ quan sát này; deployment/origin/browser config cần kiểm chứng.
- Không thấy refresh token/revoke list; logout xóa cookie client-side, token đã copy có hiệu lực tới expiry trừ khi JWT secret đổi/subject blocked.
- Không thấy audit log cho thay đổi role/stock/order/payment confirmation.
- Guest historical order bearer secret được giữ ở localStorage trong legacy FE; endpoint hash SHA-256 + timingSafeEqual, nhưng không có chức năng tạo guest order mới hiện tại.
- Không thấy automated payment proof verification, bank webhook, refund workflow, notification transport ngoài DB.
- Content-security policy, request-size cap, logging retention, deployment TLS, MongoDB encryption/backup, Gemini privacy/retention **UNVERIFIED**.
- `.env` tồn tại nhưng không được đọc; không đưa giá trị hoặc phỏng đoán secret vào tài liệu.

## 15. Kiến trúc triển khai

### 15.1 Có thể khẳng định từ repository

1. Browser tải SPA entry từ `frontend/index.html`, Vite config chỉ đăng ký React và Tailwind plugins (`frontend/index.html:L1-L19`, `frontend/vite.config.js:L1-L7`).
2. Frontend build/dev scripts là Vite (`frontend/package.json`); Backend scripts là nodemon dev, node start (`backend/package.json`).
3. API Node/Express mở port `process.env.PORT || 5000`; start đợi `connectDB()` rồi `app.listen` (`backend/server.js:L1-L8`).
4. DB URI và JWT secret được lấy từ process env; client API URL từ `VITE_API_URL`; Staff có tùy chọn `VITE_STAFF_API_URL`; CORS origin từ `CLIENT_URL`; Gemini dùng env key/model/timeout. Tên biến là cấu hình, không ghi giá trị (`db.js:L4-L11`, `token.js:L3-L7`, `app.js:L61-L65`, `api.js:L9-L16`, `staffService.js:L1-L4`, `geminiChatService.js:L144-L150`).
5. Product image/QR image dùng public static path; Express static middleware không thấy trong `app.js`, nên hình ảnh được host cùng frontend static assets, không phải API image controller.
6. Backend gọi Gemini API trực tiếp từ server qua HTTPS fetch; browser chỉ gọi backend `/api/ai/chat`.

### 15.2 Không thể xác minh

**UNVERIFIED:** deployment domain, frontend host/CDN, backend host, MongoDB Atlas/replica-set status, VPC/network, reverse proxy, HTTPS termination, scaling, containerization, CI/CD, migration process, monitoring, log destination, backup/restore. Repository không có cấu hình deployment nhận diện được trong kiểm kê ngoài Vite/package files. Không vẽ topology hạ tầng cụ thể như thể đã triển khai.

## 16. Đề xuất sơ đồ UML cho báo cáo

Báo cáo web bán thuốc BVTV là **mẫu tham khảo cách trình bày**, không phải thiết kế để chép nguyên sang Scentify. Scentify là cửa hàng nước hoa dùng React/Express/MongoDB, có hai luồng tư vấn (rule-based và chat Gemini), không có chức năng nhận diện bệnh cây hay huấn luyện mô hình phân loại ảnh. Vì vậy, ưu tiên các sơ đồ nghiệp vụ, dữ liệu và luồng thực tế dưới đây.

### 16.1 Đối chiếu loại sơ đồ trong báo cáo tham khảo

| Nhóm trong báo cáo tham khảo | Áp dụng cho Scentify? | Cách thể hiện đúng với hệ thống |
|---|---|---|
| BFD / phân rã chức năng | **Nên vẽ** | Phân rã thành storefront & tài khoản, catalog/yêu thích/tư vấn, giỏ & đơn hàng, đánh giá/thông báo, vận hành Staff, quản trị Admin. Chỉ đưa chức năng có trong §4 và chỉ rõ quyền theo §3. |
| Use Case | **Nên vẽ** | Một sơ đồ tổng quát và hai sơ đồ phân rã Customer/storefront, Staff/Admin. Dùng actor và quyền ở §3, chức năng ở §4; không biểu diễn Guest như một role trong User schema. |
| DFD ngữ cảnh, mức 1, mức 2 | **Nên vẽ** | Ngữ cảnh: một tiến trình Scentify, các actor và dịch vụ Gemini bên ngoài; mức 1: nhóm xử lý catalog/tài khoản, order/payment, review/favorite/notification, AI; mức 2: phân rã riêng xử lý tạo đơn/kiểm tra kho/giao dịch. Chỉ vẽ kho dữ liệu và luồng có căn cứ trong API/model; không biến QR tĩnh thành cổng thanh toán. |
| CDM / ERD / mô hình dữ liệu logic | **Nên vẽ, điều chỉnh theo MongoDB** | Có thể trình bày CDM các khái niệm User, Product, Order, Review, Favorite, Notification. Sơ đồ logic cần phân biệt collection tham chiếu ObjectId với dữ liệu nhúng trong Order; thể hiện snapshot sản phẩm và bội số ở §7.8. Ghi rõ đây là mô hình hóa quan hệ, không phải ràng buộc khóa ngoại SQL. |
| Lược đồ CSDL vật lý | **Có thể vẽ giản lược** | Nếu yêu cầu báo cáo cần phần vật lý, mô tả các Mongoose collection/field/index được khai báo ở §7; không tự thêm bảng, foreign key, index runtime hoặc cấu hình MongoDB chưa xác minh. |
| Sơ đồ lớp | **Nên vẽ** | Dùng domain class diagram ở §7.9/§17.3; phân biệt model top-level với embedded value `OrderItem`, `CustomerSnapshot` và `preferences`. Không coi controller/service là entity dữ liệu. |
| Sequence / Activity | **Nên vẽ** | Chọn tạo đơn, hủy đơn, xử lý trạng thái/thanh toán và AI chat + fallback. Các luồng có PlantUML tại §17.4–§17.7; các luồng còn lại có căn cứ tại §9–§10. |
| Sơ đồ huấn luyện/đánh giá mô hình AI | **Không áp dụng như báo cáo mẫu** | Không có pipeline huấn luyện, tập dữ liệu gán nhãn hay đánh giá phân loại trong source. Nếu cần mô tả AI, vẽ kiến trúc/sequence chat Gemini và nhánh fallback; không đưa confusion matrix, độ chính xác mô hình hoặc quy trình nhận diện bệnh. |

### 16.2 Bộ sơ đồ ưu tiên để hoàn thiện báo cáo

**Nên hoàn thành trước (bộ cốt lõi):**

1. **BFD / phân rã chức năng:** cho thấy phạm vi các nhóm chức năng của Scentify; đối chiếu với Use Case để không bỏ sót hoặc tự thêm chức năng.
2. **Use Case tổng quát + sơ đồ phân rã:** tổng quát cho Guest/Customer/Staff/Admin; phân rã Customer/storefront và Staff/Admin. Các bản PlantUML tổng quát và phân rã đã có tại §17.1–§17.2.
3. **DFD ngữ cảnh + mức 1 + mức 2 cho tạo đơn:** thể hiện actor, xử lý, luồng dữ liệu, MongoDB và Gemini (nơi có dùng). Mức 2 nên tập trung kiểm tra request/sản phẩm/tồn kho, tạo Order và commit/rollback transaction.
4. **Mô hình dữ liệu:** CDM ngắn gọn, sau đó là sơ đồ document/collection logic chi tiết với embedded documents, ObjectId references, field/index quan trọng. Đây là phần tương đương mục CDM/ERD/lược đồ dữ liệu của báo cáo mẫu nhưng phải giữ đúng đặc trưng MongoDB.
5. **Class Diagram domain:** bản mẫu hiện có tại §17.3; rà soát cùng §7 trước khi đưa vào báo cáo.
6. **Sequence Diagram tạo đơn** và **Activity Diagram checkout:** cả hai luồng mẫu tại §17.4 và §17.7; giữ nhánh hết hàng, rollback, và khác biệt COD/QR.

**Bổ sung nếu báo cáo cần chiều sâu nghiệp vụ/thiết kế:** sequence hủy đơn và AI chat (§17.5–§17.6), activity hủy đơn/quản lý thanh toán (§10), state machine đơn hàng và thanh toán (§12), component diagram (§15.1). Deployment diagram chỉ nên là sơ đồ kiến trúc khái niệm; ghi **UNVERIFIED** cho host/vị trí triển khai chưa biết (§15.2).

**Thứ tự làm thực tế:** BFD → Use Case → DFD → mô hình dữ liệu → Class → Sequence/Activity → State/Component (nếu cần). Sau khi vẽ, đối chiếu từng tên chức năng, actor và data flow với §3–§12 và bảng truy vết §18. PlantUML tại §17 hiện đã bao gồm Use Case, Class, ba Sequence và một Activity; BFD, DFD và sơ đồ dữ liệu cần được bổ sung riêng.

UML 2.5.1 semantics áp dụng: include/extend là dependency nét đứt với direction đúng; actor generalization hollow triangle về actor cha; class composition diamond đen ở composite; aggregation diamond trắng chỉ khi lifetime độc lập; dependency nét đứt từ consumer tới supplier. Không dùng `alt/loop/opt` trong Sequence Diagram nếu không có condition/iteration đã nêu; mỗi nhánh PlantUML dưới đây ghi rõ guard thực tế.

## 17. Mã PlantUML

### 17.1 Use Case tổng quát

```plantuml
@startuml
left to right direction
actor Guest
actor Customer
actor Staff
actor Admin
Admin --|> Staff

rectangle "Scentify" {
  usecase "UC-01\nDuyệt catalog / detail" as UC01
  usecase "UC-02\nGợi ý rule-based" as UC02
  usecase "UC-03\nChat tư vấn AI" as UC03
  usecase "UC-04\nĐăng ký" as UC04
  usecase "UC-05\nĐăng nhập / đăng xuất" as UC05
  usecase "UC-06\nHồ sơ / mật khẩu" as UC06
  usecase "UC-07\nQuản lý giỏ local" as UC07
  usecase "UC-08\nTạo đơn" as UC08
  usecase "UC-09\nXem lịch sử đơn" as UC09
  usecase "UC-10\nHủy đơn của mình" as UC10
  usecase "UC-11\nXử lý trạng thái đơn" as UC11
  usecase "UC-12\nXem hướng dẫn QR /\nđối soát thanh toán" as UC12
  usecase "UC-13\nYêu thích" as UC13
  usecase "UC-14\nĐọc / tạo đánh giá" as UC14
  usecase "UC-15\nPhản hồi đánh giá" as UC15
  usecase "UC-16\nQuản lý catalog Admin" as UC16
  usecase "UC-17\nTra sản phẩm / kho /\nkhách hàng Staff" as UC17
  usecase "UC-18\nDashboard / báo cáo" as UC18
  usecase "UC-19\nĐọc thông báo" as UC19
  usecase "UC-20\nQuản lý user/role/status" as UC20
  usecase "Kiểm tra input, giá,\nstock và tính totals" as INC01
  usecase "Giảm tồn kho + tạo Order\ntrong transaction" as INC02
  usecase "Ghi notification event\nkhi có userId" as INC03
}

Guest --> UC01
Customer --> UC01
Staff --> UC01
Admin --> UC01
Guest --> UC02
Customer --> UC02
Staff --> UC02
Admin --> UC02
Guest --> UC03
Customer --> UC03
Staff --> UC03
Admin --> UC03
Guest --> UC04
Guest --> UC05
Customer --> UC05
Staff --> UC05
Admin --> UC05
Customer --> UC06
Staff --> UC06
Admin --> UC06
Guest --> UC07
Customer --> UC07
Staff --> UC07
Admin --> UC07
Customer --> UC08
Customer --> UC09
Customer --> UC10
Staff --> UC11
Admin --> UC11
Customer --> UC12
Staff --> UC12
Admin --> UC12
Guest --> UC13
Customer --> UC13
Staff --> UC13
Admin --> UC13
Guest --> UC14
Customer --> UC14
Staff --> UC14
Admin --> UC14
Admin --> UC15
Admin --> UC16
Staff --> UC17
Admin --> UC17
Admin --> UC18
Staff --> UC18
Customer --> UC19
Admin --> UC20

UC08 ..> INC01 : <<include>>
UC08 ..> INC02 : <<include>>
UC11 ..> INC03 : <<include>>
UC12 ..> INC03 : <<include>>\n(đối soát thành công)
UC10 ..> UC09 : <<extend>>\n[pending, unpaid, own order]
note bottom of UC08
  UC-08 chỉ Customer active.
  POST /orders vẫn có protect + authorize(customer).
end note
note bottom of UC12
  QR là ảnh tĩnh; không có auto-payment.
  Customer chỉ xem, Staff/Admin xác nhận thủ công.
end note
@enduml
```

**Chú thích quyền:** Dashboard Staff ở `/staff`; Admin-only overview/report là use case UC-18 phần Admin. Use case diagram trên coi Staff dashboard là một capability riêng trong UC-18, không gán Staff quyền gọi admin report API.

### 17.2 Use Case phân rã (Storefront + Operations)

```plantuml
@startuml
left to right direction
actor Guest
actor Customer
actor Staff
actor Admin
Admin --|> Staff

rectangle "Storefront / Customer" {
  usecase "UC-01 Browse/search/filter product" as BROWSE
  usecase "UC-02 Nhập preferences → recommendation" as REC
  usecase "UC-03 Chat → xem/chọn product card" as CHAT
  usecase "UC-04 Register" as REG
  usecase "UC-05 Login/logout/restore session" as AUTH
  usecase "UC-06 Update profile/password" as PROFILE
  usecase "UC-07 Add/update/remove cart" as CART
  usecase "UC-08 Checkout (COD/QR)" as CHECKOUT
  usecase "UC-09 List account orders /\nlookup historical guest order" as HISTORY
  usecase "UC-10 Cancel own eligible order" as CANCEL
  usecase "UC-12 Display static QR instructions" as QRVIEW
  usecase "UC-13 Toggle/list/remove favorites" as FAV
  usecase "UC-14 List rating / create verified review" as REVIEW
  usecase "UC-19 List/read notifications" as NOTIFY
}
rectangle "Staff operations" {
  usecase "UC-11 Search/list/change status" as OPS
  usecase "UC-12 Reconcile QR / confirm COD" as PAY
  usecase "UC-17 Edit name/description,\ncompare-set stock" as STAFFPRODUCT
  usecase "UC-17 Search customers read-only" as STAFFCUSTOMER
  usecase "UC-18 Staff dashboard" as STAFFDASH
}
rectangle "Admin operations" {
  usecase "UC-15 Read/reply reviews" as ADMINREVIEW
  usecase "UC-16 List/create/update/hide product" as ADMINPRODUCT
  usecase "UC-18 Admin overview/report" as REPORT
  usecase "UC-20 Search/detail/update user role/status" as USERADMIN
}

Guest --> BROWSE
Customer --> BROWSE
Staff --> BROWSE
Admin --> BROWSE
Guest --> REC
Customer --> REC
Staff --> REC
Admin --> REC
Guest --> CHAT
Customer --> CHAT
Staff --> CHAT
Admin --> CHAT
Guest --> REG
Guest --> AUTH
Customer --> AUTH
Staff --> AUTH
Admin --> AUTH
Customer --> PROFILE
Staff --> PROFILE
Admin --> PROFILE
Guest --> CART
Customer --> CART
Staff --> CART
Admin --> CART
Customer --> CHECKOUT
Customer --> HISTORY
Customer --> CANCEL
Customer --> QRVIEW
Staff --> PAY
Admin --> PAY
Guest --> FAV
Customer --> FAV
Staff --> FAV
Admin --> FAV
Guest --> REVIEW
Customer --> REVIEW
Staff --> REVIEW
Admin --> REVIEW
Customer --> NOTIFY
Staff --> OPS
Admin --> OPS
Staff --> STAFFPRODUCT
Admin --> STAFFPRODUCT
Staff --> STAFFCUSTOMER
Admin --> STAFFCUSTOMER
Staff --> STAFFDASH
Admin --> ADMINREVIEW
Admin --> ADMINPRODUCT
Admin --> REPORT
Admin --> USERADMIN

CANCEL ..> HISTORY : <<extend>>\n[own account order pending+unpaid]
note right of REVIEW
  Read review endpoints public.
  Create allowed only customer with own completed order.
  Admin reply is separate UC-15.
end note
note right of PAY
  Transfer confirmation requires verified=true;
  COD only completed+unpaid.
end note
@enduml
```

### 17.3 Class Diagram domain + service dependencies

```plantuml
@startuml
skinparam classAttributeIconSize 0

class User <<Mongoose Model>> {
  +name: String
  +email: String
  -passwordHash: String
  +role: customer|staff|admin
  +phone: String
  +address: String
  +preferences: Preference?
  +status: active|blocked
  +mustChangePassword: Boolean
  +createdAt: Date
  +updatedAt: Date
}
class Preference <<embedded value>> {
  +budgetMax: Number
  +fragranceFamilies: String[]
  +occasions: String[]
}
class Product <<Mongoose Model>> {
  +sku: String
  +name: String
  +brand: String
  +gender: Nam|Nữ|Unisex
  +scent: String
  +size: String
  +price: Number
  +notes: String
  +description: String
  +image: String
  +bg: String
  +stock: Number
  +isActive: Boolean
  +createdAt: Date
  +updatedAt: Date
}
class Order <<Mongoose Model>> {
  +code: String
  +userId: ObjectId?
  +customer: CustomerSnapshot
  +items: OrderItem[1..*]
  +subtotal: Number
  +shipping: Number
  +total: Number
  +status: OrderStatus
  +paymentMethod: COD|BANK_QR
  +paymentStatus: unpaid|paid
  +cancellationReason: String
  +cancelledAt: Date?
  +paidAt: Date?
  +paidBy: ObjectId?
  +bankTransferReference: String
  -lookupTokenHash: String
  +createdAt: Date
  +updatedAt: Date
}
class OrderItem <<embedded subdocument, _id:false>> {
  +productId: ObjectId
  +sku: String
  +name: String
  +size: String
  +image: String
  +unitPrice: Number
  +quantity: Number
  +lineTotal: Number
}
class CustomerSnapshot <<embedded value>> {
  +name: String
  +phone: String
  +address: String
  +note: String
}
class Review <<Mongoose Model>> {
  +userId: ObjectId
  +productId: ObjectId
  +orderId: ObjectId
  +displayName: String
  +rating: Integer
  +comment: String
  +createdAt: Date
  +updatedAt: Date
}
class ReviewReply <<Mongoose Model>> {
  +reviewId: ObjectId
  +text: String
  -adminId: ObjectId
  +createdAt: Date
  +updatedAt: Date
}
class Favorite <<Mongoose Model>> {
  +user: ObjectId
  +product: ObjectId
  +createdAt: Date
  +updatedAt: Date
}
class Notification <<Mongoose Model>> {
  +_id: String
  +userId: ObjectId
  +orderId: ObjectId
  +orderCode: String
  +type: NotificationType
  +title: String
  +message: String
  +readAt: Date?
  +createdAt: Date
  +updatedAt: Date
}
enum OrderStatus {
  pending
  confirmed
  shipping
  completed
  cancelled
}
enum NotificationType {
  pending
  confirmed
  shipping
  completed
  cancelled
  paid
}

User "1" *-- "0..1" Preference : embedded
Order "1" *-- "1..*" OrderItem : items
Order "1" *-- "1" CustomerSnapshot : customer
User "0..1" <-- "0..*" Order : userId / guest null
User "0..1" <-- "0..*" Order : paidBy (independent ref)
Product "1" <-- "0..*" OrderItem : productId ref + snapshot
User "1" <-- "0..*" Review : userId
Product "1" <-- "0..*" Review : productId
Order "1" <-- "0..*" Review : orderId
Review "1" <-- "0..1" ReviewReply : reviewId unique
User "1" <-- "0..*" Favorite : user
Product "1" <-- "0..*" Favorite : product
User "1" <-- "0..*" Notification : userId
Order "1" <-- "0..*" Notification : orderId
User "1" <-- "0..*" ReviewReply : adminId (no schema ref)

class orderController <<JS module>>
class managementOrderController <<JS module>>
class reviewController <<JS module>>
class recommendationEngine <<JS service>>
class geminiChatService <<JS service>>
orderController ..> Product : query/decrement
orderController ..> Order : create/read/cancel
orderController ..> Notification : via service
managementOrderController ..> Order
managementOrderController ..> Product : restore stock
reviewController ..> Review
reviewController ..> ReviewReply
reviewController ..> Order : eligibility
reviewController ..> Product
recommendationEngine ..> Product : input records
geminiChatService ..> Product : candidate catalog via controller
@enduml
```

`*--` composition được dùng riêng cho embedded structures. ObjectId relation dùng association; `ReviewReply.reviewId/adminId` không có Mongoose `ref`, nên nhãn note “no schema ref” quan trọng. Nếu UML strict về dangling references, multiplicity 1 là kỳ vọng nghiệp vụ/controller chứ MongoDB không enforce.

### 17.4 Sequence Diagram — create order và QR

```plantuml
@startuml
actor Customer
participant "CheckoutPage" as FE
participant "orderService.createOrder" as SVC
participant "Express /orders/account" as ROUTE
participant "protect + authorize" as AUTH
participant "orderController.createOrder" as CTRL
database "MongoDB session" as DB
participant "Product" as PRODUCT
participant "Order" as ORDER
participant "orderNotifications" as NOTIFY
participant "PaymentPage" as PAY

Customer -> FE : submit(form, paymentMethod)
FE -> FE : guard auth/cart/input
alt input invalid or not active customer
  FE --> Customer : show error / checkout gate
else valid
  FE -> SVC : createOrder(cart, customer, true, paymentMethod)
  SVC -> ROUTE : POST {customer, items, paymentMethod} + cookie
  ROUTE -> AUTH : protect(req)
  AUTH --> ROUTE : req.user
  ROUTE -> ROUTE : authorize(customer), orderLimiter
  ROUTE -> CTRL : createOrder(req,res,next)
  CTRL -> CTRL : validateInput + generate code/hash
  CTRL -> DB : startSession + withTransaction
  CTRL -> PRODUCT : find active products by submitted IDs
  PRODUCT --> CTRL : product records
  alt missing product / invalid price / insufficient stock
    CTRL -> DB : abort transaction
    CTRL --> FE : 400/409
    FE --> Customer : retain cart and show error
  else valid products
    loop each request item
      CTRL -> CTRL : create order-line snapshot
    end
    CTRL -> CTRL : subtotal, shipping, total
    loop each order item
      CTRL -> PRODUCT : updateOne(active && stock>=qty, stock -= qty)
      PRODUCT --> CTRL : modifiedCount
      alt modifiedCount != 1
        CTRL -> DB : abort transaction
        CTRL --> FE : 409 stock changed
      end
    end
    CTRL -> ORDER : create pending/unpaid order (session)
    ORDER --> CTRL : saved order
    CTRL -> NOTIFY : recordOrderNotification(order,pending,session)
    NOTIFY --> CTRL : upsert or skip if userId absent
    CTRL -> DB : commit
    CTRL --> FE : 201 {order}
    FE -> FE : remove cart items
    alt paymentMethod == BANK_QR
      FE -> PAY : navigate /payment/:orderId
      PAY --> Customer : static QR + DB total/code + manual wait
    else paymentMethod == COD
      FE --> Customer : navigate /orders
    end
  end
end
@enduml
```

### 17.5 Sequence Diagram — hủy đơn

```plantuml
@startuml
actor Customer
participant "OrderHistoryPage" as FE
participant "orderService" as SVC
participant "Express /orders/:id/cancel" as ROUTE
participant "protect + authorize" as AUTH
participant "orderController.cancelMyOrder" as CTRL
database "MongoDB transaction" as DB
participant "Order" as ORDER
participant "Product" as PRODUCT
participant "orderNotifications" as NOTIFY

Customer -> FE : click cancel, give reason
opt paymentMethod == BANK_QR
  FE -> FE : require notTransferred checkbox
end
FE -> SVC : getMyOrders()
SVC -> ROUTE : GET /orders/mine
ROUTE --> FE : latest order state
alt order missing / no longer pending+unpaid
  FE --> Customer : refresh + error
else eligible
  FE -> SVC : cancelMyOrder(id, reason, notTransferred)
  SVC -> ROUTE : PATCH /orders/:id/cancel
  ROUTE -> AUTH : protect + customer + limiter
  AUTH --> CTRL : req.user
  CTRL -> DB : startSession + transaction
  CTRL -> ORDER : find own order
  ORDER --> CTRL : current order
  alt guard fails (status/payment/QR/reason/owner)
    CTRL -> DB : abort
    CTRL --> FE : 400/403/404/409
  else guard passes
    CTRL -> ORDER : findOneAndUpdate(status=pending,unpaid)
    ORDER --> CTRL : cancelled order
    loop each item
      CTRL -> PRODUCT : updateOne($inc stock:+quantity)
      PRODUCT --> CTRL : matchedCount
      alt product missing
        CTRL -> DB : abort all changes
        CTRL --> FE : 409
      end
    end
    CTRL -> NOTIFY : record cancelled event
    CTRL -> DB : commit
    CTRL --> FE : {success,order}
    FE --> Customer : update row and show success
  end
end
@enduml
```

### 17.6 Sequence Diagram — AI chat và fallback

```plantuml
@startuml
actor Visitor
participant "AiFinderPage" as FE
participant "aiService.sendAiChat" as SVC
participant "Express /ai/chat" as ROUTE
participant "aiChatController.postAiChat" as CTRL
database "MongoDB Product" as DB
participant "geminiChatService" as GEMINI
participant "Gemini API" as API

Visitor -> FE : submit message
FE -> FE : history before current turn; refs
FE -> SVC : sendAiChat(payload)
SVC -> ROUTE : POST /ai/chat
ROUTE -> ROUTE : aiChatLimiter
ROUTE -> CTRL : postAiChat
CTRL -> CTRL : validate payload; infer prefs/budget
alt invalid request
  CTRL --> FE : 400
else valid
  par catalog candidate query
    CTRL -> DB : find active/in-stock products if shopping
    DB --> CTRL : candidates
  else product-reference query
    CTRL -> DB : find referenced IDs if supplied
    DB --> CTRL : refs
  end
  CTRL -> GEMINI : buildGeminiInput(redacted)
  GEMINI -> API : HTTPS generateContent (timeout)
  alt valid Gemini response
    API --> GEMINI : JSON content
    GEMINI --> CTRL : raw answer
    CTRL -> CTRL : parse + verify candidate IDs/budget/stock
    CTRL --> FE : mode=gemini-generative, reply, products
  else missing key / timeout / upstream / parse failure
    API --> GEMINI : error (or no call if missing key)
    GEMINI --> CTRL : error code/status
    CTRL -> CTRL : fallbackReply from DB candidates
    CTRL --> FE : mode=local-fallback + notice
  end
end
FE --> Visitor : render response/product cards
note over FE,CTRL
  No chat persistence and no order/payment side effect.
end note
@enduml
```

### 17.7 Activity Diagram — checkout

```plantuml
@startuml
|Customer|
start
:Chọn product và cập nhật cart;
:Mở checkout;
|React Frontend|
if (Auth restore complete?) then (no)
  :Hiển thị đang xác thực;
  stop
else (yes)
endif
if (active Customer?) then (no)
  :Hiển thị login/register/account gate;
  stop
else (yes)
endif
if (cart empty?) then (yes)
  :Hiển thị empty cart;
  stop
else (no)
endif
:Validate recipient + chống submit lặp;
if (Form valid?) then (no)
  :Hiển thị lỗi;
  stop
else (yes)
endif
:POST order;
|Express / Middleware|
:protect JWT;
if (cookie/role valid?) then (no)
  :401 / 403;
  stop
else (yes)
endif
:rate limit + validate input;
|Order Controller|
:Bắt đầu Mongo transaction;
|MongoDB|
:Tìm products active;
|Order Controller|
if (đủ products và stock?) then (no)
  |MongoDB|
  :Rollback;
  |React Frontend|
  :Giữ cart, hiển thị lỗi;
  stop
else (yes)
endif
while (Còn item?) is (yes)
  |Order Controller|
  :Tạo snapshot item;
endwhile (no)
:Tính subtotal/shipping/total;
while (Còn order item?) is (yes)
  |MongoDB|
  :Conditional decrement stock;
endwhile (no)
|Order Controller|
:Tạo Order pending/unpaid;
:Upsert pending notification;
|MongoDB|
:Commit transaction;
|React Frontend|
:Xóa cart sau response có order ID;
if (BANK_QR?) then (yes)
  :Đi tới PaymentPage;
  :Hiển thị static QR / total / code;
else (no)
  :Đi tới OrderHistory;
endif
stop
@enduml
```

Activity dùng `while` để thể hiện loops thực tế của map/for-of trong controller; nhánh commit/rollback theo transaction.

## 18. Bảng truy vết

| UC | Frontend chức năng/page | API | Controller/service | Model | Business rule chính | Mã nguồn làm căn cứ |
|---|---|---|---|---|---|---|
| UC-01 | Home, Products, ProductDetail | GET products, GET products/:id, GET reviews/product | `getProducts`, `getProductById`; productService | Product, Review | chỉ active; detail ObjectId hợp lệ | `productController.js:L1-L48`; `productRoutes.js:L1-L8`; `ProductsPage.jsx:L60-L275`; `ProductDetailPage.jsx:L10-L341` |
| UC-02 | Service/API legacy; chưa dùng trong chat UI | GET ai/options; POST ai/recommendations | `getAiOptions`, `getAiRecommendations`, `recommendProducts` | Product | stock active; gender/scent/budget; max 5 | `aiController.js:L11-L86`; `recommendationEngine.js:L1-L116` |
| UC-03 | `AiFinderPage`, `aiService` | POST ai/chat | `postAiChat`, `geminiChatService` | Product | verify ID, stock, price; fallback; no order | `aiChatController.js:L140-L223`; `geminiChatService.js:L5-L206`; `AiFinderPage.jsx:L62-L159` |
| UC-04 | RegisterPage/AuthContext | POST auth/register | `register`, validators, `signToken` | User | default customer; ignores client role; hash password | `authController.js:L9-L22`; `authRoutes.js:L10-L13`; `authValidators.js:L3-L10` |
| UC-05 | LoginPage/AuthContext | POST login/logout; GET me | `login/logout/getMe`, protect | User | HttpOnly JWT; blocked denied; generic invalid credential | `authController.js:L24-L45`; `auth.js:L6-L31`; `token.js:L1-L19` |
| UC-06 | AccountPage | PATCH users/me, users/me/password | `updateMe`, `changePassword` | User | whitelist profile; old password required; bcrypt cost12 | `userController.js:L8-L39`; `userRoutes.js:L31-L52`; `userValidators.js:L6-L27` |
| UC-07 | ShopContext, CartPage, ProductDetail | none until checkout | `addToCart/updateQuantity/removeFromCart` | localStorage only | no reservation; server recalculates | `ShopContext.jsx:L6-L75`; `CartPage.jsx:L20-L70` |
| UC-08 | CheckoutPage, orderService | POST orders/account (POST orders alias) | `createOrder`, `recordOrderNotification` | Order, Product, Notification | customer-only; transaction; shipping threshold | `orderController.js:L84-L178`; `orderRoutes.js:L16-L23`; `CheckoutPage.jsx:L34-L126` |
| UC-09 | OrderHistoryPage, PaymentPage | GET orders/mine; GET orders/:id | `listMyOrders`, `getGuestOrder` | Order | account owner; legacy guest hash token; limit100 | `orderController.js:L180-L215`; `orderService.js:L12-L31`; `OrderHistoryPage.jsx:L130-L240` |
| UC-10 | OrderHistoryPage | PATCH orders/:id/cancel | `cancelMyOrder` | Order, Product, Notification | own pending/unpaid; QR notTransferred; restock txn | `orderController.js:L218-L275`; `OrderHistoryPage.jsx:L72-L145` |
| UC-11 | AdminOrdersPage/StaffOrdersPage | management GET/PATCH status | `listManagementOrders`, `changeManagementOrderStatus` | Order, Product, Notification | transition map, QR paid before ship, cancel restock | `managementOrderController.js:L5-L160`; `managementOrderRoutes.js:L11-L19`; `AdminOrdersPage.jsx:L61-L321` |
| UC-12 | PaymentPage, AdminOrders, StaffPayments | confirm-transfer, collect-cod | `confirmBankTransfer`, `confirmCollectedCOD`; wrapper | Order, Notification | manual bank check; COD completed only | `managementOrderController.js:L164-L235`; `PaymentPage.jsx`; `StaffPaymentsPage.jsx:L10-L48` |
| UC-13 | FavoriteButton, FavoritesPage, useFavorites | GET/PUT/DELETE favorites, POST import | favorite controller + remote store | Favorite, Product, User | max200, unique, owner scoped | `favoriteController.js:L10-L138`; `favoriteRoutes.js:L1-L23`; `remoteFavoritesStore.js:L67-L145` |
| UC-14 | ProductReviews, OrderReviewForm, OrderHistory | GET mine/product/summary; POST review | `listMine`, `listProduct`, `createReview` | Review, Order, Product, ReviewReply | owned completed purchase; unique user/product; rating 1..5 | `reviewController.js:L22-L79`; `Review.js:L1-L12`; `OrderReviewForm.jsx` |
| UC-15 | AdminReviewsPage, ReviewReply | GET reviews/admin; PUT reply | `listAdminReviews`, `saveAdminReply` | Review, ReviewReply, Product, User | Admin only; upsert one reply | `reviewController.js:L81-L125`; `ReviewReply.js:L1-L12`; `AdminReviewsPage.jsx` |
| UC-16 | AdminProductsPage | GET/POST/PATCH admin/products | `listAdminProducts/createAdminProduct/updateAdminProduct` | Product | whitelist; SKU unique; hide not delete | `adminProductController.js:L5-L136`; `adminProductRoutes.js:L7-L12` |
| UC-17 | StaffProducts, StaffCustomers | GET/PATCH staff products/customers | inline factory handlers | Product, User | staff/admin; name/desc only; CAS stock | `staffRoutes.js:L15-L85`; `StaffProductsPage.jsx`; `StaffCustomersPage.jsx` |
| UC-18 | AdminDashboard/AdminReports; StaffDashboard | admin overview/report; management list; public products | `getDashboardOverview`, `getAdminReport` | Order, Product, User | dashboard/reports use different paid filters; VNT createdAt reports | `adminDashboardController.js:L7-L91`; `adminReportController.js:L47-L188`; FE dashboards |
| UC-19 | NotificationBell | GET notifications, PATCH read/read-all | notification controller + order notification service | Notification, Order, User | customer-only; latest30; unread count; stable ID | `notificationController.js:L4-L29`; `orderNotifications.js:L1-L38`; `NotificationBell.jsx:L1-L128` |
| UC-20 | AdminUsersPage | GET users, GET users/:id, PATCH role/status | `adminUserController` | User | admin-only; cannot target self; can set admin via API | `adminUserController.js:L1-L68`; `userRoutes.js:L54-L87`; `userValidators.js:L29-L46` |

## 19. Chưa hoàn thiện, lỗi và bất nhất

### 19.1 Có bằng chứng trực tiếp / hành vi khác nhau

1. **Guest checkout bị vô hiệu hóa ở backend nhưng source legacy còn sót.** Current `/orders` và `/orders/account` đều có `protect` + `authorize('customer')`; active checkout `frontend/src/pages/CheckoutPage.jsx` bắt login và truyền `true`. Trái lại `frontend/pages/CheckoutPage.jsx` (ngoài src, không được App import) và `frontend/services/orderService.js` legacy giả định guest create + `lookupToken` trả về. `orderController.createOrder` hiện không trả `lookupToken`. Guest order model/lookup route chỉ còn tương thích record cũ; schema vẫn yêu cầu `lookupTokenHash`.
2. **AccountPage copy lỗi thời:** dòng nội dung nói lịch sử là guest-only, liên kết tài khoản ở bước sau; nhưng active `OrderHistoryPage` gọi `/orders/mine` và order create gắn `userId`. Căn cứ `frontend/src/pages/AccountPage.jsx` phần cuối; `frontend/src/pages/OrderHistoryPage.jsx:L130-L190`; `orderController.js:L91-L95`, `L180-L190`.
3. **URL nhóm hương từ Home không áp dụng filter.** Home link `/products?scent=...`, nhưng `ProductsPage` khởi tạo scent `'all'` bằng state và không đọc `useSearchParams`; query `scent` không được áp dụng khi mở URL. `HomePage.jsx` family links; `ProductsPage.jsx:L60-L130`.
4. **Report response/UI label lỗi:** `adminReportController` query `paidAndCompleted={status:'completed',paymentStatus:'paid'}` nhưng `period.revenueBasis` ghi “đã hoàn thành và xác nhận thu COD”; UI AdminReports cũng nói “đã thu COD”. Backend cho phép QR paid và report không lọc method, nên QR paid cũng được tính. `adminReportController.js:L54-L55`, `L148-L149`; `AdminReportsPage.jsx` descriptive labels.
5. **Admin dashboard overview và report định nghĩa revenue khác nhau.** Overview tính mọi paid và `status != cancelled`, kể cả chưa completed; report chỉ completed+paid. Cả hai được gọi trong AdminDashboardPage và cần giải thích khi đối chiếu số (`adminDashboardController.js:L41-L56`; `adminReportController.js:L54-L55`).
6. **StaffPayments QR action có thể hiển thị trạng thái không hợp API.** UI `canPay` cho BANK_QR mọi order không cancelled/unpaid, gồm `shipping`/`completed`; backend `confirmBankTransfer` chỉ match `status in ['pending','confirmed']`, nên một số request UI cho phép sẽ bị 409. `StaffPaymentsPage.jsx` `canPay`; `managementOrderController.js:L216-L229`.
7. **Static QR không tự điền/giao dịch không tự động xác nhận.** PaymentPage cảnh báo QR tĩnh; staff/admin phải đối soát. Không có bank provider/webhook/service trong source. Tên ảnh là cấu hình asset, không chứng minh account nhận tiền đang đúng.
8. **`mustChangePassword` không được thực thi.** Seed Admin đặt true, đổi mật khẩu set false; chưa thấy route guard hoặc bắt đổi password (`seedAdmin.js`; `userController.js:L26-L38`; kiểm kê auth middleware/routes).
9. **Model `ReviewReply` IDs thiếu Mongoose `ref`.** `reviewId`/`adminId` lưu ObjectId; controller tra reply bằng ID thủ công; không có populate hoặc FK (`ReviewReply.js:L3-L8`).
10. **`Health` response success field luôn true kể cả HTTP 503 DB disconnected.** Health controller đặt status theo readyState nhưng payload `success:true,status:'ok'` không thay đổi (`healthRoutes.js:L7-L15`).
11. **Cart storage và server catalog có thể stale.** cart serialize cả product object; checkout chỉ gửi ID/quantity, nên server vẫn chuẩn giá, nhưng UI estimate có thể cũ đến khi reload; unavailable/stock race chỉ lộ khi submit (`ShopContext.jsx:L6-L29`; `orderService.js:L1-L10`; `orderController.js:L109-L151`).
12. **Dashboard Staff lấy total/status bằng nhiều request** (1 all + 5 status requests) do management API paginated; đây là cách triển khai đọc, không phải aggregation endpoint riêng (`StaffDashboardPage.jsx:L77-L91`).
13. **Product recommendation rule-based còn endpoint nhưng chat UI dùng generative chat.** Không gộp thành một pipeline hay khẳng định form preferences đang hiện ở page route.
14. **Admin UI chỉ chuyển Customer/Staff**, nhưng backend role validator cho phép Admin; quyền cấp Admin khác biệt cần ghi rõ, tránh mô tả UI là ràng buộc server (`userValidators.js:L2-L3`, `L33-L35`; `adminUserController.js:L49-L56`; `AdminUsersPage.jsx:L90-L114`).
15. **Review uniqueness là theo user+product, không theo order.** UI chỉ chọn order completed mới nhất để hiển thị form; API/Mongo unique ngăn review thứ hai cho cùng product (`Review.js:L10`; `OrderHistoryPage.jsx` `selectReviewOrders`).

### 19.2 Chưa có hoặc chưa thể xác minh

- Refund, cancel after paid, payment-provider/automated bank reconciliation, email/SMS/push notifications, guest new checkout: không có backend feature trong source hiện tại.
- Review edit/delete/report/moderation workflow: không thấy endpoint.
- Reset password/email verification/MFA/session revocation: không thấy endpoint.
- API request execution, build/test success, live DB constraints/index creation, production environment: **UNVERIFIED**. Không chạy test trong phạm vi tài liệu này; không khẳng định đã test.
- `PRODUCTS` static demo/export, `ShopContext.placeOrder` và duplicate frontend root-level legacy files tồn tại, nhưng các trang không nằm trong active App routes không được coi là hành vi runtime.

## 20. Kiểm tra chéo và trạng thái xác minh

- Router mount trong `backend/src/app.js` đã đối chiếu với từng `routes/*Routes.js`; admin/staff/customer guards được tách khỏi quyền UI.
- Order checkout/cancel/status/payment được đối chiếu giữa frontend services/pages, route guards, controller transactions, schema status fields và notification service.
- QR UI được đối chiếu với backend confirm endpoint: ảnh QR chỉ hướng dẫn, không phải tích hợp thanh toán.
- Review eligibility/unique indexes/reply ownership được đối chiếu giữa review routes, controller và schemas.
- AI endpoint/UI/service đã đối chiếu: rule recommendation và Gemini chat là hai flow riêng; database product verification và fallback không tạo order.
- Mọi dòng `UNVERIFIED` có nghĩa repository chưa đủ chứng cứ; không lấy tên sản phẩm, trang UI hay chú thích cũ làm bằng chứng triển khai.
- File này là tài liệu phân tích; không thay đổi chức năng website. Chưa chạy automated test/build; không có tuyên bố test pass.

