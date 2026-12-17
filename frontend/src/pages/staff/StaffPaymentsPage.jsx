import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { listManagementOrders, confirmCollectedCOD, confirmBankTransfer } from '../../services/managementOrderService';

const money = v => v == null ? '—' : Number(v).toLocaleString('vi-VN') + ' ₫';
const names = { pending: 'Chờ xác nhận', confirmed: 'Đã xác nhận', shipping: 'Đang giao', completed: 'Hoàn thành', cancelled: 'Đã hủy' };
const button = 'rounded-xl border border-[#d8cbbd] bg-white px-4 py-2 text-sm disabled:opacity-40';
const primary = 'rounded-lg bg-[#211b17] px-3 py-2 text-xs font-semibold text-white disabled:opacity-50';
const message = err => err?.response?.data?.message || err?.message || 'Không kết nối được API thanh toán.';
export default function StaffPaymentsPage() {
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  useEffect(() => {
    let live = true;
    setLoading(true); setData(null);
    Promise.resolve().then(() => listManagementOrders({ page, status: '', q }))
      .then(result => { if (live) { if (!Array.isArray(result?.orders) || !result?.pagination) throw new Error('API thiếu dữ liệu đơn hàng.'); setData(result); } })
      .catch(err => { if (live) setError(message(err)); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [q, page, reload]);
  function refresh() { setError(''); setReload(x => x + 1); }
  async function collect(order) {
    if (busy || order.paymentStatus !== 'unpaid' || order.status === 'cancelled') return;
    let reference;
    if (order.paymentMethod === 'BANK_QR') {
      reference = window.prompt(`Chỉ xác nhận khi đã kiểm tra sao kê ngân hàng, đúng tài khoản nhận và số tiền ${money(order.total)} của đơn ${order.code}. Nhập mã giao dịch:`);
      if (reference === null) return;
      reference = reference.trim();
      if (reference.length < 4 || reference.length > 100) { setError('Mã giao dịch phải dài 4–100 ký tự.'); return; }
      if (!window.confirm('Bạn đã đối soát giao dịch thực tế, đúng số tiền, tài khoản nhận và nội dung chuyển khoản?')) return;
    } else if (order.paymentMethod === 'COD' && order.status === 'completed') {
      if (!window.confirm(`Xác nhận thực tế đã thu đủ ${money(order.total)} tiền COD của đơn ${order.code}?`)) return;
    } else return;
    setBusy(order.id); setError(''); setNotice('');
    try {
      const result = order.paymentMethod === 'BANK_QR' ? await confirmBankTransfer(order.id, reference) : await confirmCollectedCOD(order.id);
      setNotice(result?.message || 'Đã ghi nhận thanh toán.'); setReload(x => x + 1);
    } catch (err) { setError(message(err)); setReload(x => x + 1); }
    finally { setBusy(null); }
  }
  return <main className="space-y-6 text-[#211b17]">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#9d794a]">SCENTIFY / STAFF CONSOLE</p><h1 className="mt-2 font-serif text-4xl">Quản lý thanh toán</h1><p className="mt-2 text-sm text-[#827467]">Đối soát QR thủ công và ghi nhận COD đã thu. Không thực hiện chuyển tiền.</p></div><button className={button} disabled={loading || !!busy} onClick={refresh}>↻ Làm mới</button></div>
    <form onSubmit={e => { e.preventDefault(); setError(''); setPage(1); setQ(search.trim()); }} className="flex flex-wrap items-end gap-3 rounded-2xl border border-[#e7dccc] bg-white p-5"><label className="min-w-[200px] flex-1 text-sm">Mã đơn, tên khách hoặc điện thoại<input className="mt-2 w-full rounded-xl border border-[#d8cbbd] px-4 py-3" maxLength={80} value={search} onChange={e => setSearch(e.target.value)}/></label><button disabled={!!busy} className="rounded-xl bg-[#211b17] px-6 py-3 font-semibold text-white disabled:opacity-50">Tìm kiếm</button></form>
    {error && <p role="alert" className="rounded-xl bg-red-50 p-4 text-red-800">{error}</p>}{notice && <p role="status" className="rounded-xl bg-emerald-50 p-4 text-emerald-800">{notice}</p>}
    {loading && <p role="status">Đang tải đơn hàng...</p>}
    {!loading && data && <><p className="text-sm text-[#827467]">Tìm thấy {data.pagination.total} đơn hàng</p><div className="overflow-x-auto rounded-2xl border border-[#e7dccc] bg-white"><table className="w-full min-w-[850px] text-left text-sm"><thead className="bg-[#f5f0e9] text-xs uppercase text-[#8a7a6a]"><tr>{['Mã đơn','Khách hàng','Số tiền','Phương thức','Trạng thái đơn','Thanh toán','Thao tác'].map(t => <th key={t} className="p-4">{t}</th>)}</tr></thead><tbody className="divide-y divide-[#eee7df]">{data.orders.map(o => { const canPay = o.paymentStatus === 'unpaid' && o.status !== 'cancelled' && (o.paymentMethod === 'BANK_QR' || (o.paymentMethod === 'COD' && o.status === 'completed')); return <tr key={o.id}><td className="p-4 break-all font-semibold">{o.code}</td><td className="p-4">{o.customer?.name || '—'}</td><td className="p-4 whitespace-nowrap">{money(o.total)}</td><td className="p-4">{o.paymentMethod === 'BANK_QR' ? 'QR' : o.paymentMethod === 'COD' ? 'COD' : o.paymentMethod || '—'}</td><td className="p-4">{names[o.status] || o.status}</td><td className="p-4"><span className={`rounded-full px-3 py-1 text-xs ${o.paymentStatus === 'paid' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-800'}`}>{o.paymentStatus === 'paid' ? 'Đã thu tiền' : o.paymentStatus === 'unpaid' ? 'Chưa thanh toán' : '—'}</span></td><td className="p-4">{canPay ? <button className={primary} disabled={!!busy} onClick={() => collect(o)}>{busy === o.id ? 'Đang xử lý...' : o.paymentMethod === 'BANK_QR' ? 'Đối soát QR' : 'Xác nhận COD'}</button> : <span className="text-xs text-[#827467]">{o.status === 'cancelled' ? 'Đơn đã hủy' : o.paymentStatus === 'paid' ? 'Đã ghi nhận' : 'Chưa đủ điều kiện'}</span>}</td></tr>; })}</tbody></table>{!data.orders.length && <p className="p-6 text-center text-[#827467]">Không có đơn hàng phù hợp.</p>}</div><div className="flex items-center justify-between gap-3"><span className="text-sm">Trang {page} / {data.pagination.pages || 1}</span><div className="flex gap-2"><button className={button} disabled={page <= 1 || !!busy} onClick={() => { setError(''); setPage(p => p - 1); }}>Trang trước</button><button className={button} disabled={page >= (data.pagination.pages || 1) || !!busy} onClick={() => { setError(''); setPage(p => p + 1); }}>Trang sau</button></div></div></>}
    <Link className="text-sm font-semibold text-[#866039] underline" to="/staff/orders">← Quay lại xử lý đơn hàng</Link>
  </main>;
}
