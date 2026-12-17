import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getAdminReport } from '../../services/adminReportService';

const currency = (value) => `${new Intl.NumberFormat('vi-VN').format(Math.round(Number(value) || 0))} ₫`;
const number = (value) => new Intl.NumberFormat('vi-VN').format(Number(value) || 0);
const statusList = [
  ['pending', 'Chờ xác nhận'],
  ['confirmed', 'Đã xác nhận'],
  ['shipping', 'Đang giao'],
  ['completed', 'Hoàn thành'],
  ['cancelled', 'Đã hủy'],
];

function currentVnDate() {
  // Scentify chạy trong múi giờ Việt Nam (UTC+7).
  return new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

function initialFilters() {
  const today = currentVnDate();
  return { from: `${today.slice(0, 7)}-01`, to: today, year: today.slice(0, 4) };
}

function SummaryCard({ label, value, note }) {
  return (
    <div className="rounded-2xl border border-[#e9dfd3] bg-white p-5 shadow-sm">
      <p className="text-sm text-[#8a7767]">{label}</p>
      <p className="mt-3 break-words font-serif text-3xl font-semibold text-[#211b17]">{value}</p>
      <p className="mt-2 text-xs leading-5 text-[#938173]">{note}</p>
    </div>
  );
}

// Biểu đồ CSS thuần: không cần Recharts/Chart.js hay cài thêm thư viện.
function RevenueBars({ rows, getKey, getLabel, yearMode = false }) {
  const max = Math.max(0, ...rows.map((row) => Number(row.revenue) || 0));
  return (
    <div className="overflow-x-auto pb-2" role="region" aria-label={yearMode ? 'Biểu đồ doanh thu 12 tháng' : 'Biểu đồ doanh thu theo ngày'}>
      <div className="flex min-w-max items-end gap-3 px-2 pt-3">
        {rows.map((row) => {
          const value = Number(row.revenue) || 0;
          const height = max > 0 ? Math.max(value > 0 ? 5 : 2, (value / max) * 100) : 2;
          const label = getLabel(row);
          return (
            <div key={getKey(row)} className="flex w-12 shrink-0 flex-col items-center gap-2 text-xs">
              <div className="flex h-44 w-full items-end justify-center border-b border-[#dcd0c2]">
                <div
                  className={`w-7 rounded-t-md transition-all ${value > 0 ? 'bg-[#a17b4e] hover:bg-[#735536]' : 'bg-[#ded3c5]'}`}
                  style={{ height: `${height}%` }}
                  title={`${label}: ${currency(value)} · ${number(row.paidOrders)} đơn đã thu`}
                  aria-label={`${label}: ${currency(value)}`}
                />
              </div>
              <span className="whitespace-nowrap text-[#7b6d60]">{label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function StatusBars({ counts = {}, total = 0 }) {
  return (
    <div className="space-y-4">
      {statusList.map(([key, label]) => {
        const count = Number(counts[key]) || 0;
        const percent = total > 0 ? (count / total) * 100 : 0;
        return (
          <div key={key}>
            <div className="mb-1.5 flex justify-between gap-3 text-sm">
              <span>{label}</span>
              <strong className="tabular-nums">{number(count)} đơn</strong>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[#efe7de]">
              <div className="h-full rounded-full bg-[#9a7954]" style={{ width: `${percent}%` }} />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function AdminReportsPage() {
  const [draft, setDraft] = useState(initialFilters);
  const [filters, setFilters] = useState(initialFilters);
  const [reload, setReload] = useState(0);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    getAdminReport(filters)
      .then((data) => { if (active) setResult(data); })
      .catch((err) => {
        if (!active) return;
        setResult(null);
        const status = err?.response?.status;
        setError(status === 401 ? 'Bạn cần đăng nhập lại.'
          : status === 403 ? 'Tài khoản không có quyền Admin.'
            : err?.response?.data?.message || 'Không tải được báo cáo. Kiểm tra Backend, MongoDB và CORS.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [filters, reload]);

  const annualRevenue = useMemo(
    () => (result?.monthlyRevenue || []).reduce((sum, row) => sum + (Number(row.revenue) || 0), 0),
    [result]
  );

  function applyFilter(event) {
    event.preventDefault();
    setError('');
    if (!draft.from || !draft.to || draft.from > draft.to) {
      setError('Ngày bắt đầu không được sau ngày kết thúc.');
      return;
    }
    setFilters({ ...draft });
  }

  const summary = result?.summary;
  const statuses = result?.statusCounts || {};
  const topProducts = result?.topProducts || [];
  const inventory = result?.lowStockProducts || [];
  const yearChoices = Array.from({ length: Math.max(1, Number(currentVnDate().slice(0, 4)) - 2019 + 1) }, (_, i) => Number(currentVnDate().slice(0, 4)) + 1 - i);

  return (
    <main className="space-y-7 text-[#211b17]">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#98764c]">Scentify · Báo cáo kinh doanh</p>
          <h1 className="mt-2 font-serif text-4xl">Thống kê doanh thu</h1>
          <p className="mt-2 text-sm text-[#7d6c5e]">Thống kê trực tiếp từ MongoDB Atlas, không dùng dữ liệu mẫu.</p>
        </div>
        <button type="button" onClick={() => setReload((n) => n + 1)} disabled={loading}
          className="rounded-full border border-[#dbcab5] bg-white px-5 py-2.5 text-sm hover:bg-[#f4eee7] disabled:opacity-50">
          {loading ? 'Đang tải...' : '↻ Làm mới số liệu'}
        </button>
      </header>

      <form onSubmit={applyFilter} className="grid items-end gap-4 rounded-2xl border border-[#e8ddcf] bg-white p-5 shadow-sm sm:grid-cols-2 xl:grid-cols-[1fr_1fr_1fr_auto]">
        <label className="text-sm font-medium">
          Từ ngày (giờ Việt Nam)
          <input type="date" required min="2020-01-01" max="2099-12-31" value={draft.from}
            onChange={(e) => setDraft((x) => ({ ...x, from: e.target.value }))}
            className="mt-2 w-full rounded-lg border border-[#dbcdbd] bg-white px-3 py-3 outline-none focus:border-[#ab8860]" />
        </label>
        <label className="text-sm font-medium">
          Đến ngày
          <input type="date" required min="2020-01-01" max="2099-12-31" value={draft.to}
            onChange={(e) => setDraft((x) => ({ ...x, to: e.target.value }))}
            className="mt-2 w-full rounded-lg border border-[#dbcdbd] bg-white px-3 py-3 outline-none focus:border-[#ab8860]" />
        </label>
        <label className="text-sm font-medium">
          Năm của biểu đồ 12 tháng
          <select value={draft.year} onChange={(e) => setDraft((x) => ({ ...x, year: e.target.value }))}
            className="mt-2 w-full rounded-lg border border-[#dbcdbd] bg-white px-3 py-3 outline-none focus:border-[#ab8860]">
            {yearChoices.map((year) => <option value={year} key={year}>{year}</option>)}
          </select>
        </label>
        <button type="submit" disabled={loading}
          className="rounded-xl bg-[#211b17] px-6 py-3 text-sm font-semibold text-white hover:bg-[#44372e] disabled:opacity-50">
          Xem báo cáo
        </button>
        <p className="text-xs text-[#8c7d70] sm:col-span-2 xl:col-span-4">
          Lọc ngày tối đa 92 ngày; biểu đồ tháng xem cả năm đã chọn. Kỳ doanh thu tính theo <strong>ngày tạo đơn</strong> đã hoàn thành và xác nhận thu tiền, vì dữ liệu hiện chưa lưu ngày thu COD.
        </p>
      </form>

      {error && <p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">{error}</p>}
      {loading && <p role="status" className="rounded-xl bg-white p-7 text-sm text-[#74675c]">Đang tải thống kê...</p>}

      {!loading && !error && summary && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard label="Doanh thu đã thu trong kỳ" value={currency(summary.revenue)} note="Đơn hoàn thành + COD đã thu, gồm phí vận chuyển" />
            <SummaryCard label="Đơn hàng tạo trong kỳ" value={number(summary.totalOrders)} note="Tất cả trạng thái đơn hàng" />
            <SummaryCard label="Đơn hoàn thành và đã thu" value={number(summary.paidOrders)} note="Chỉ các đơn được tính vào doanh thu" />
            <SummaryCard label="Giá trị trung bình đơn đã thu" value={currency(summary.averagePaidOrder)} note="Doanh thu / số đơn đã thu" />
          </div>

          <div className="grid gap-5 xl:grid-cols-2">
            <section className="rounded-2xl border border-[#e8ddcf] bg-white p-6 shadow-sm">
              <h2 className="font-serif text-2xl">Doanh thu theo ngày</h2>
              <p className="mt-1 text-xs text-[#8a7767]">Từ {result.period.from} đến {result.period.to} · rê chuột vào cột để xem số tiền</p>
              <div className="mt-5"><RevenueBars rows={result.dailyRevenue || []} getKey={(x) => x.day} getLabel={(x) => x.day.slice(8)} /></div>
            </section>
            <section className="rounded-2xl border border-[#e8ddcf] bg-white p-6 shadow-sm">
              <h2 className="font-serif text-2xl">Doanh thu 12 tháng · {result.period.year}</h2>
              <p className="mt-1 text-xs text-[#8a7767]">Tổng cả năm: <strong>{currency(annualRevenue)}</strong></p>
              <div className="mt-5"><RevenueBars rows={result.monthlyRevenue || []} yearMode getKey={(x) => x.month} getLabel={(x) => `T${x.month}`} /></div>
            </section>
          </div>

          <div className="grid gap-5 xl:grid-cols-[1.05fr_1fr]">
            <section className="rounded-2xl border border-[#e8ddcf] bg-white p-6 shadow-sm">
              <h2 className="font-serif text-2xl">Đơn hàng theo trạng thái</h2>
              <p className="mt-1 text-xs text-[#8a7767]">Tính theo ngày tạo đơn trong kỳ lọc.</p>
              <div className="mt-6"><StatusBars counts={statuses} total={summary.totalOrders} /></div>
            </section>
            <section className="rounded-2xl border border-[#e8ddcf] bg-white p-6 shadow-sm">
              <h2 className="font-serif text-2xl">Cơ cấu số tiền đã thu</h2>
              <p className="mt-1 text-xs text-[#8a7767]">Chỉ gồm đơn hoàn thành và đã thu COD.</p>
              <div className="mt-6 space-y-4 text-sm">
                <div className="flex justify-between gap-4"><span>Tiền sản phẩm</span><strong>{currency(summary.productRevenue)}</strong></div>
                <div className="flex justify-between gap-4"><span>Phí giao hàng</span><strong>{currency(summary.shippingRevenue)}</strong></div>
                <div className="flex justify-between gap-4 border-t border-[#eee2d5] pt-4 text-lg"><strong>Tổng đã thu</strong><strong>{currency(summary.revenue)}</strong></div>
              </div>
              <p className="mt-6 rounded-xl bg-[#f6f0e8] p-3 text-xs leading-5 text-[#766657]">
                Chưa tính tiền vốn, chi phí vận hành hoặc hoàn tiền, vì vậy số tiền này là <strong>doanh thu đã thu, không phải lợi nhuận</strong>.
              </p>
            </section>
          </div>

          <section className="rounded-2xl border border-[#e8ddcf] bg-white shadow-sm">
            <div className="border-b border-[#eee3d7] px-6 py-5">
              <h2 className="font-serif text-2xl">Top 5 nước hoa bán chạy</h2>
              <p className="mt-1 text-xs text-[#8a7767]">Theo số lượng trong các đơn hoàn thành, đã thu COD trong kỳ.</p>
            </div>
            {topProducts.length === 0 ? (
              <p className="p-7 text-sm text-[#8a7767]">Chưa có sản phẩm từ đơn đã thu tiền trong khoảng thời gian này.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[690px] text-left text-sm">
                  <thead className="bg-[#f7f2eb] text-xs uppercase tracking-wider text-[#8a7767]">
                    <tr><th className="px-6 py-4">STT</th><th className="px-4 py-4">Nước hoa</th><th className="px-4 py-4">SKU</th><th className="px-4 py-4">Đã bán</th><th className="px-4 py-4">Tiền hàng</th></tr>
                  </thead>
                  <tbody className="divide-y divide-[#f0e9df]">
                    {topProducts.map((product, index) => (
                      <tr key={product.productId}>
                        <td className="px-6 py-4">{index + 1}</td>
                        <td className="px-4 py-4 font-medium">{product.name} · {product.size}</td>
                        <td className="px-4 py-4 text-[#88786b]">{product.sku}</td>
                        <td className="px-4 py-4 tabular-nums">{number(product.quantity)}</td>
                        <td className="px-4 py-4 font-semibold tabular-nums">{currency(product.salesValue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-[#e8ddcf] bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eee3d7] px-6 py-5">
              <div>
                <h2 className="font-serif text-2xl">Cảnh báo tồn kho thấp</h2>
                <p className="mt-1 text-xs text-[#8a7767]">{number(summary.lowStockTotal)} / {number(summary.activeProducts)} sản phẩm đang bán có tồn kho ≤ 5.</p>
              </div>
              <Link to="/admin/products" className="rounded-full border border-[#ddcdb9] px-4 py-2 text-sm hover:bg-[#f7f1ea]">Quản lý sản phẩm</Link>
            </div>
            {inventory.length === 0 ? (
              <p className="p-7 text-sm text-[#827365]">Chưa có sản phẩm đang bán nào tồn kho ≤ 5.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[600px] text-left text-sm">
                  <thead className="bg-[#f7f2eb] text-xs uppercase tracking-wider text-[#8a7767]">
                    <tr><th className="px-6 py-4">Sản phẩm</th><th className="px-4 py-4">SKU</th><th className="px-4 py-4">Tồn kho</th></tr>
                  </thead>
                  <tbody className="divide-y divide-[#f0e9df]">
                    {inventory.map((product) => (
                      <tr key={product.id}>
                        <td className="px-6 py-4 font-medium">{product.name} · {product.size}</td>
                        <td className="px-4 py-4 text-[#88786b]">{product.sku}</td>
                        <td className="px-4 py-4"><span className={`rounded-full px-3 py-1 text-xs font-semibold ${product.stock === 0 ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-800'}`}>{number(product.stock)} chai</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {summary.lowStockTotal > inventory.length && <p className="px-6 pb-5 text-xs text-[#8a7767]">Hiển thị {inventory.length} sản phẩm ít hàng nhất.</p>}
          </section>
        </>
      )}
    </main>
  );
}
