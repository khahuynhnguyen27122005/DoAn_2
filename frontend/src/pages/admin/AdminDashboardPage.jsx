import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { getAdminDashboardOverview } from '../../services/adminDashboardService';
import { getAdminReport } from '../../services/adminReportService';
import './AdminDashboardPage.css';

const num = v => new Intl.NumberFormat('vi-VN').format(Number(v) || 0);
const money = v => `${num(Math.round(Number(v) || 0))} ₫`;
const todayVN = () => new Date(Date.now() + 7 * 3600000).toISOString().slice(0, 10);
const statuses = [
  ['pending', 'Chờ xác nhận', '#bd8a41'], ['confirmed', 'Đã xác nhận', '#647ea0'],
  ['shipping', 'Đang giao', '#7967a5'], ['completed', 'Hoàn thành', '#41816b'],
  ['cancelled', 'Đã hủy', '#b96a65'],
];
const statusLabel = v => statuses.find(s => s[0] === v)?.[1] || v || '—';
const dateTime = v => v ? new Date(v).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short', timeStyle: 'short' }) : '—';
const errorText = err => err?.response?.status === 401 ? 'Phiên đăng nhập đã hết hạn.' : err?.response?.status === 403 ? 'Bạn không có quyền Admin.' : err?.response?.data?.message || 'Không tải được dữ liệu. Hãy kiểm tra Backend.';
function filtersFor(days, year) {
  const to = todayVN();
  const from = new Date(Date.parse(`${to}T00:00:00Z`) - (days - 1) * 86400000).toISOString().slice(0, 10);
  return { from, to, year: String(year) };
}
function Metric({ icon, title, value, note, accent }) {
  return <article className={`sd2-metric ${accent ? 'sd2-metric-accent' : ''}`}><div className="sd2-metric-top"><span>{title}</span><span className="sd2-symbol" aria-hidden="true">{icon}</span></div><strong>{value}</strong><small>{note}</small></article>;
}
function RevenueChart({ rows, monthly }) {
  const [selected, setSelected] = useState(null);
  const maximum = Math.max(1, ...rows.map(r => Number(r.revenue) || 0));
  const label = row => monthly ? `Tháng ${row.month}` : row.day?.split('-').slice(1).reverse().join('/');
  const active = rows.find(r => (monthly ? r.month : r.day) === selected);
  const sum = rows.reduce((n, r) => n + (Number(r.revenue) || 0), 0);
  return <>
    <div className="sd2-chart-total"><strong>{money(sum)}</strong><span>{active ? `${label(active)}: ${money(active.revenue)} · ${num(active.paidOrders)} đơn` : 'Chọn một cột để xem chi tiết'}</span></div>
    <div className="sd2-chart-scroll" aria-label="Biểu đồ doanh thu">
      <div className="sd2-chart" style={{ gridTemplateColumns: `repeat(${Math.max(1, rows.length)}, minmax(${rows.length > 12 ? 35 : 30}px, 1fr))` }}>
        {rows.map(r => { const key = monthly ? r.month : r.day; const value = Math.max(0, Number(r.revenue) || 0); return <button type="button" key={key} className={`sd2-bar-button ${selected === key ? 'sd2-selected' : ''}`} onClick={() => setSelected(key)} aria-pressed={selected === key} aria-label={`${label(r)}: ${money(value)}, ${num(r.paidOrders)} đơn`} title={`${label(r)}: ${money(value)}`}><span className="sd2-bar-track"><span className="sd2-bar" style={{ height: `${value / maximum * 100}%` }} /></span><span className="sd2-bar-label">{monthly ? `T${r.month}` : label(r)}</span></button>; })}
      </div>
    </div>
    {sum === 0 && <p className="sd2-empty">Chưa có doanh thu đủ điều kiện trong kỳ này.</p>}
  </>;
}
function StatusChart({ counts = {} }) {
  const total = statuses.reduce((n, [key]) => n + (Number(counts[key]) || 0), 0);
  let position = 0;
  const segments = statuses.map(([key, , color]) => { const start = position; position += total ? (Number(counts[key]) || 0) / total * 100 : 0; return `${color} ${start}% ${position}%`; });
  return <><div className="sd2-donut" style={{ background: total ? `conic-gradient(${segments.join(',')})` : '#eee7de' }}><div><strong>{num(total)}</strong><small>Đơn trong kỳ</small></div></div><div className="sd2-legend">{statuses.map(([key, label, color]) => <div key={key}><span className="sd2-dot" style={{ background: color }} /><span>{label}</span><b>{num(counts[key])}</b></div>)}</div></>;
}
function exportCSV(report) {
  const quote = v => { let s = String(v ?? ''); if (/^[\s]*[=+\-@\t\r]/.test(s)) s = "'" + s; return `"${s.replace(/"/g, '""')}"`; };
  const lines = [['Ngày tạo đơn', 'Doanh thu (VND)', 'Số đơn hoàn thành đã thanh toán'], ...(report.dailyRevenue || []).map(r => [r.day, r.revenue, r.paidOrders])];
  const blob = new Blob(['\ufeff', lines.map(row => row.map(quote).join(',')).join('\r\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = `scentify-doanh-thu-${report.period?.from || 'bao-cao'}.csv`; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export default function AdminDashboardPage() {
  const [overview, setOverview] = useState(null);
  const [report, setReport] = useState(null);
  const [overviewBusy, setOverviewBusy] = useState(true);
  const [reportBusy, setReportBusy] = useState(true);
  const [overviewError, setOverviewError] = useState('');
  const [reportError, setReportError] = useState('');
  const [days, setDays] = useState(30);
  const [year, setYear] = useState(() => Number(todayVN().slice(0, 4)));
  const [mode, setMode] = useState('daily');
  const [reload, setReload] = useState(0);
  const [updated, setUpdated] = useState(null);
  useEffect(() => {
    let live = true;
    setOverviewBusy(true); setOverviewError(''); setOverview(null);
    getAdminDashboardOverview().then(data => { if (live) { if (!data?.stats) throw new Error('Invalid overview'); setOverview(data); setUpdated(new Date()); } }).catch(err => { if (live) setOverviewError(errorText(err)); }).finally(() => { if (live) setOverviewBusy(false); });
    return () => { live = false; };
  }, [reload]);
  useEffect(() => {
    let live = true;
    setReportBusy(true); setReportError(''); setReport(null);
    getAdminReport(filtersFor(days, year)).then(data => { if (live) { if (!data?.summary || !Array.isArray(data.dailyRevenue) || !Array.isArray(data.monthlyRevenue)) throw new Error('Invalid report'); setReport(data); } }).catch(err => { if (live) setReportError(errorText(err)); }).finally(() => { if (live) setReportBusy(false); });
    return () => { live = false; };
  }, [days, year, reload]);
  const stats = overview?.stats;
  const orders = Array.isArray(overview?.recentOrders) ? overview.recentOrders : [];
  const currentYear = Number(todayVN().slice(0, 4));
  const busy = overviewBusy || reportBusy;
  return <main className="sd2-dashboard">
    <section className="sd2-hero"><div><p className="sd2-eyebrow">SCENTIFY / ADMIN CONSOLE</p><h1>Tổng quan kinh doanh</h1><p>Theo dõi hoạt động cửa hàng, doanh thu và hàng tồn kho từ dữ liệu thực tế.</p><small>{updated ? `Cập nhật tổng quan: ${dateTime(updated)}` : 'Dữ liệu MongoDB'}</small></div><div className="sd2-hero-actions"><button type="button" disabled={busy} onClick={() => setReload(v => v + 1)} className="sd2-button sd2-button-light">{busy ? 'Đang tải…' : '↻ Làm mới'}</button><Link to="/admin/reports" className="sd2-button sd2-button-outline">Báo cáo chi tiết →</Link></div></section>
    {overviewError && <p role="alert" className="sd2-error">Tổng quan: {overviewError}</p>}
    {overviewBusy && <div className="sd2-metrics" role="status" aria-label="Đang tải tổng quan">{[1,2,3,4,5,6].map(i => <div className="sd2-skeleton" key={i}/>)}</div>}
    {stats && <><div className="sd2-section-heading"><h2>Chỉ số toàn hệ thống</h2><span>Không giới hạn theo kỳ</span></div><section className="sd2-metrics">
      <Metric icon="₫" title="Doanh thu đã thanh toán" value={money(stats.revenue)} note="Đơn đã thanh toán, không hủy · gồm phí giao hàng" accent />
      <Metric icon="▤" title="Tổng đơn hàng" value={num(stats.totalOrders)} note="Tất cả trạng thái" />
      <Metric icon="◷" title="Chờ xác nhận" value={num(stats.pendingOrders)} note="Cần xử lý" />
      <Metric icon="◇" title="Tổng sản phẩm" value={num(stats.totalProducts)} note="Danh mục nước hoa" />
      <Metric icon="♙" title="Khách hàng" value={num(stats.totalCustomers)} note="Tài khoản customer" />
      <Metric icon="♧" title="Nhân viên" value={num(stats.totalStaff)} note="Tài khoản staff" />
    </section></>}
    <div className="sd2-section-heading sd2-period-heading"><div><h2>Phân tích theo thời gian</h2><p>Đơn hoàn thành và đã thanh toán; doanh thu phân theo ngày tạo đơn.</p></div><div className="sd2-segment" aria-label="Khoảng thời gian">{[7,30,90].map(n => <button type="button" key={n} aria-pressed={days===n} className={days===n?'sd2-active':''} onClick={() => setDays(n)}>{n} ngày</button>)}</div></div>
    {reportError && <p role="alert" className="sd2-error">Báo cáo: {reportError}</p>}
    {reportBusy && <div className="sd2-skeleton sd2-skeleton-large" role="status" aria-label="Đang tải báo cáo"/>}
    {report && <>
      <div className="sd2-period-meta"><span>{report.period?.from} — {report.period?.to} · Giờ Việt Nam</span><button type="button" className="sd2-text-button" onClick={() => exportCSV(report)}>↓ Xuất CSV theo ngày</button></div>
      <div className="sd2-mini-metrics"><Metric icon="₫" title="Doanh thu đủ điều kiện" value={money(report.summary.revenue)} note="Trong khoảng đã chọn"/><Metric icon="✓" title="Đơn đã thu và hoàn thành" value={num(report.summary.paidOrders)} note="Trong khoảng đã chọn"/><Metric icon="∅" title="Giá trị đơn trung bình" value={money(report.summary.averagePaidOrder)} note="Trên đơn đủ điều kiện"/></div>
      <div className="sd2-split"><section className="sd2-panel"><div className="sd2-panel-head"><div><p className="sd2-kicker">REVENUE</p><h2>Biểu đồ doanh thu</h2></div><div className="sd2-segment"><button type="button" className={mode==='daily'?'sd2-active':''} aria-pressed={mode==='daily'} onClick={() => setMode('daily')}>Ngày</button><button type="button" className={mode==='monthly'?'sd2-active':''} aria-pressed={mode==='monthly'} onClick={() => setMode('monthly')}>Tháng</button></div></div>{mode==='monthly' && <label className="sd2-year">Năm <select value={year} onChange={e=>setYear(Number(e.target.value))}>{Array.from({length: Math.max(1, Math.min(10,currentYear-2019))},(_,i)=>currentYear-i).map(y=><option key={y}>{y}</option>)}</select></label>}<RevenueChart key={`${mode}-${days}-${year}-${reload}`} rows={mode==='daily'?report.dailyRevenue:report.monthlyRevenue} monthly={mode==='monthly'}/><small className="sd2-footnote">{mode==='daily'?'Theo khoảng ngày đã chọn.':`Cả năm ${year}, độc lập bộ lọc ngày.`} Chỉ tính đơn hoàn thành và đã thanh toán, gồm phí giao hàng.</small></section><section className="sd2-panel"><p className="sd2-kicker">ORDERS</p><h2>Trạng thái đơn hàng</h2><StatusChart counts={report.statusCounts}/></section></div>
      <div className="sd2-split"><section className="sd2-panel"><div className="sd2-panel-head"><div><p className="sd2-kicker">BEST SELLERS</p><h2>Top 5 nước hoa bán chạy</h2></div><Link className="sd2-link" to="/admin/reports">Chi tiết →</Link></div><p className="sd2-footnote">Theo số chai bán từ đơn hoàn thành, đã thanh toán trong kỳ.</p>{!(report.topProducts || []).length ? <p className="sd2-empty">Chưa có sản phẩm đủ điều kiện thống kê.</p> : <div className="sd2-ranking">{report.topProducts.map((p,i)=><div className="sd2-rank" key={p.productId}><span className="sd2-rank-no">{String(i+1).padStart(2,'0')}</span><div><b>{p.name}</b><small>{p.size} · {money(p.salesValue)}</small><div className="sd2-rank-track"><span style={{width:`${Math.max(0, Math.min(100, (Number(p.quantity)||0)/Math.max(1,Number(report.topProducts[0]?.quantity)||0)*100))}%`}}/></div></div><strong>{num(p.quantity)} chai</strong></div>)}</div>}</section><section className="sd2-panel"><div className="sd2-panel-head"><div><p className="sd2-kicker">INVENTORY</p><h2>Cảnh báo tồn kho</h2></div><Link className="sd2-link" to="/admin/products">Quản lý →</Link></div><p className="sd2-stock-total">{num(report.summary.lowStockTotal)} <span>sản phẩm còn ≤ 5 chai</span></p><p className="sd2-footnote">Tồn kho hiện tại, không phụ thuộc khoảng ngày. Hiển thị tối đa 12 sản phẩm.</p>{!(report.lowStockProducts || []).length ? <p className="sd2-empty">Không có sản phẩm sắp hết hàng.</p> : <div className="sd2-stock-list">{report.lowStockProducts.map(p=><div key={p.id}><span><b>{p.name}</b><small>{p.sku} · {p.size}</small></span><span className={`sd2-stock-pill ${Number(p.stock)===0?'sd2-out':''}`}>{Number(p.stock)===0?'Hết hàng':`${num(p.stock)} chai`}</span></div>)}</div>}</section></div>
    </>}
    {overview && <section className="sd2-panel"><div className="sd2-panel-head"><div><p className="sd2-kicker">RECENT ACTIVITY</p><h2>Đơn hàng gần đây</h2></div><Link to="/admin/orders" className="sd2-link">Quản lý đơn →</Link></div>{orders.length ? <div className="sd2-table-scroll"><table><thead><tr><th>Mã đơn / Thời gian</th><th>Khách hàng</th><th>Tổng tiền</th><th>Trạng thái</th></tr></thead><tbody>{orders.map(o=><tr key={o.id}><td><b>{o.code}</b><small>{dateTime(o.createdAt)}</small></td><td>{o.customerName || '—'}</td><td>{money(o.total)}</td><td><span className={`sd2-order-pill sd2-status-${o.status}`}>{statusLabel(o.status)}</span></td></tr>)}</tbody></table></div>:<p className="sd2-empty">Chưa có đơn hàng.</p>}</section>}
    <footer className="sd2-footer">SCENTIFY · QUẢN TRỊ KINH DOANH <span>Không sử dụng số liệu giả</span></footer>
  </main>;
}
