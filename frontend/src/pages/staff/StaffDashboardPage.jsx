import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listManagementOrders } from '../../services/managementOrderService';
import { fetchProducts } from '../../services/productService';
import '../admin/AdminDashboardPage.css';

const statuses = [
  ['pending', 'Chờ xác nhận', '#bd8a41', '◷', 'Đơn cần xử lý'],
  ['confirmed', 'Đã xác nhận', '#647ea0', '✓', 'Chuẩn bị giao hàng'],
  ['shipping', 'Đang giao', '#7967a5', '⇢', 'Đang vận chuyển'],
  ['completed', 'Hoàn thành', '#41816b', '☑', 'Giao hàng thành công'],
  ['cancelled', 'Đã hủy', '#b96a65', '×', 'Đơn đã hủy'],
];
const num = v => v == null ? '—' : new Intl.NumberFormat('vi-VN').format(v);
const money = v => v == null ? '—' : `${num(v)} ₫`;
const dateTime = v => v ? new Date(v).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }) : '—';
const statusLabel = v => statuses.find(s => s[0] === v)?.[1] || v || '—';
const errorText = e => e?.response?.status === 401 ? 'Phiên đăng nhập đã hết hạn.' : e?.response?.status === 403 ? 'Nhân viên chưa được cấp quyền truy cập dữ liệu này.' : e?.response?.data?.message || e?.message || 'Không tải được dữ liệu. Hãy kiểm tra Backend.';

function Metric({ icon, title, value, note, accent }) {
  return (
    <article className={`sd2-metric ${accent ? 'sd2-metric-accent' : ''}`}>
      <div className="sd2-metric-top"><span>{title}</span><span className="sd2-symbol" aria-hidden="true">{icon}</span></div>
      <strong>{value}</strong><small>{note}</small>
    </article>
  );
}

function StatusChart({ counts }) {
  const total = statuses.reduce((n, [key]) => n + counts[key], 0);
  let position = 0;
  const segments = statuses.map(([key, , color]) => {
    const start = position;
    position += total ? counts[key] / total * 100 : 0;
    return `${color} ${start}% ${position}%`;
  });
  return (
    <>
      <div className="sd2-donut" style={{ background: total ? `conic-gradient(${segments.join(',')})` : '#eee7de' }}>
        <div><strong>{num(total)}</strong><small>Tổng đơn hàng</small></div>
      </div>
      <div className="sd2-legend">
        {statuses.map(([key, label, color]) => (
          <div key={key}><span className="sd2-dot" style={{ background: color }} /><span>{label}</span><b>{num(counts[key])}</b></div>
        ))}
      </div>
    </>
  );
}

// API quản lý đơn hàng đang có phân trang; dùng tổng của từng bộ lọc.
function getTotal(data) {
  const total = data?.pagination?.total;
  if (total == null || !Number.isInteger(Number(total)) || Number(total) < 0) {
    throw new Error('API chưa trả về tổng số đơn hàng hợp lệ.');
  }
  return Number(total);
}

export default function StaffDashboardPage() {
  const [overview, setOverview] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [stockError, setStockError] = useState('');
  const [updated, setUpdated] = useState(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setStockError('');
    setOverview(null);
    setProducts([]);
    setUpdated(null);

    async function loadDashboard() {
      const results = await Promise.allSettled([
        Promise.resolve().then(async () => {
          const [all, ...filtered] = await Promise.all([
            listManagementOrders({ page: 1, status: '', q: '' }),
            ...statuses.map(([status]) => listManagementOrders({ page: 1, status, q: '' })),
          ]);
          if (!Array.isArray(all?.orders)) throw new Error('API chưa trả danh sách đơn hàng hợp lệ.');
          return {
            orders: all.orders,
            total: getTotal(all),
            counts: Object.fromEntries(statuses.map(([key], i) => [key, getTotal(filtered[i])])),
          };
        }),
        Promise.resolve().then(() => fetchProducts()),
      ]);
      if (!active) return;
      const [orderResult, productResult] = results;
      if (orderResult.status === 'fulfilled') {
        setOverview(orderResult.value);
        setUpdated(new Date());
      } else {
        setError(errorText(orderResult.reason));
      }
      if (productResult.status === 'fulfilled' && Array.isArray(productResult.value)) {
        setProducts(productResult.value);
      } else {
        setStockError(productResult.status === 'rejected' ? errorText(productResult.reason) : 'API chưa trả danh sách sản phẩm hợp lệ.');
      }
      setLoading(false);
    }
    loadDashboard();
    return () => { active = false; };
  }, [reload]);

  const hasStock = p => p.stock != null && p.stock !== '' && Number.isFinite(Number(p.stock)) && Number(p.stock) >= 0;
  const lowStock = products.filter(p => hasStock(p) && Number(p.stock) <= 5).sort((a, b) => Number(a.stock) - Number(b.stock));
  const unknownStock = products.filter(p => !hasStock(p)).length;
  const recentOrders = [...(overview?.orders || [])].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 6);

  return (
    <main className="sd2-dashboard">
      <section className="sd2-hero">
        <div>
          <p className="sd2-eyebrow">SCENTIFY / STAFF CONSOLE</p>
          <h1>Tổng quan công việc</h1>
          <p>Theo dõi hoạt động bán hàng, xử lý đơn hàng và quản lý hàng tồn kho.</p>
          <small>{updated ? `Cập nhật tổng quan: ${dateTime(updated)}` : 'Dữ liệu từ hệ thống MongoDB'}</small>
        </div>
        <div className="sd2-hero-actions">
          <button type="button" disabled={loading} onClick={() => setReload(v => v + 1)} className="sd2-button sd2-button-light">{loading ? 'Đang tải…' : '↻ Làm mới'}</button>
          <Link to="/staff/orders" className="sd2-button sd2-button-outline">Xử lý đơn hàng →</Link>
        </div>
      </section>

      {error && <p role="alert" className="sd2-error">Đơn hàng: {error}</p>}
      <div className="sd2-section-heading"><h2>Chỉ số công việc</h2><span>Dữ liệu toàn hệ thống đơn hàng</span></div>
      {loading && <div className="sd2-metrics" role="status" aria-label="Đang tải tổng quan">{[1, 2, 3, 4, 5, 6].map(i => <div className="sd2-skeleton" key={i} />)}</div>}
      {overview && (
        <section className="sd2-metrics">
          <Metric icon="▤" title="Tổng đơn hàng" value={num(overview.total)} note="Tất cả trạng thái" accent />
          {statuses.map(([key, label, , icon, note]) => <Metric key={key} icon={icon} title={label} value={num(overview.counts[key])} note={note} />)}
        </section>
      )}
      {!loading && (
        <div className="sd2-split">
          {overview && <section className="sd2-panel"><p className="sd2-kicker">ORDERS</p><h2>Trạng thái đơn hàng</h2><StatusChart counts={overview.counts} /></section>}
          <section className="sd2-panel">
            <div className="sd2-panel-head"><div><p className="sd2-kicker">INVENTORY</p><h2>Cảnh báo tồn kho</h2></div></div>
            {stockError ? <p role="alert" className="sd2-error">{stockError}</p> : (
              <>
                <p className="sd2-stock-total">{products.length && unknownStock === products.length ? '—' : num(lowStock.length)} <span>sản phẩm còn ≤ 5 chai</span></p>
                <p className="sd2-footnote">Tính trên danh mục sản phẩm cửa hàng đã tải.</p>
                {unknownStock > 0 && <p className="sd2-footnote">Có {num(unknownStock)} sản phẩm chưa có dữ liệu tồn kho hợp lệ.</p>}
                <div className="sd2-stock-list">
                  {!lowStock.length && <p className="sd2-empty">{unknownStock ? 'Chưa tìm thấy sản phẩm sắp hết trong dữ liệu tồn kho hợp lệ.' : 'Không tìm thấy sản phẩm sắp hết trong danh mục đã tải.'}</p>}
                  {lowStock.slice(0, 8).map(p => (
                    <div key={p.id || p._id || p.sku}>
                      <span><b>{p.name}</b><small>{[p.sku, p.size].filter(Boolean).join(' · ')}</small></span>
                      <span className={`sd2-stock-pill ${Number(p.stock) === 0 ? 'sd2-out' : ''}`}>{Number(p.stock) === 0 ? 'Hết hàng' : `${num(p.stock)} chai`}</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>
        </div>
      )}
      {overview && (
        <section className="sd2-panel">
          <div className="sd2-panel-head"><div><p className="sd2-kicker">RECENT ACTIVITY</p><h2>Đơn hàng gần đây</h2></div><Link to="/staff/orders" className="sd2-link">Quản lý đơn →</Link></div>
          {recentOrders.length ? (
            <div className="sd2-table-scroll"><table>
              <thead><tr><th>Mã đơn / Thời gian</th><th>Khách hàng</th><th>Tổng tiền</th><th>Trạng thái</th></tr></thead>
              <tbody>{recentOrders.map(o => (
                <tr key={o.id || o._id || o.code}>
                  <td><b>{o.code}</b><small>{dateTime(o.createdAt)}</small></td>
                  <td>{o.customerName || o.customer?.name || '—'}</td>
                  <td>{money(o.total)}</td>
                  <td><span className={`sd2-order-pill sd2-status-${o.status}`}>{statusLabel(o.status)}</span></td>
                </tr>
              ))}</tbody>
            </table></div>
          ) : <p className="sd2-empty">Chưa có đơn hàng.</p>}
        </section>
      )}
      <footer className="sd2-footer">SCENTIFY · STAFF CONSOLE <span>Hệ thống quản lý nhân viên</span></footer>
    </main>
  );
}
