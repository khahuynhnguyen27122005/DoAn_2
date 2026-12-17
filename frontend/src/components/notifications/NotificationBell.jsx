import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { getNotifications, markNotificationRead, markAllNotificationsRead } from '../../services/notificationService';
import './NotificationBell.css';

const icons = { pending: '✓', confirmed: '✓', shipping: '↗', completed: '★', cancelled: '×', paid: '₫' };
const dateFormat = new Intl.DateTimeFormat('vi-VN', { dateStyle: 'short', timeStyle: 'short' });
function dateLabel(value) { const d = new Date(value); return Number.isNaN(d.getTime()) ? '' : dateFormat.format(d); }

function BellContent() {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState([]);
  const [unread, setUnread] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const root = useRef(null);
  const trigger = useRef(null);
  const alive = useRef(false);
  const pending = useRef(false);
  const mutating = useRef(false);
  const generation = useRef(0);
  const location = useLocation();

  const refresh = useCallback(async () => {
    if (!alive.current || pending.current || mutating.current) return;
    pending.current = true;
    const version = ++generation.current;
    try {
      const data = await getNotifications();
      if (alive.current && version === generation.current) {
        setRows(Array.isArray(data.notifications) ? data.notifications : []);
        setUnread(Number(data.unreadCount) || 0);
        setError('');
      }
    } catch {
      if (alive.current && version === generation.current) setError('Chưa tải được thông báo. Vui lòng thử lại.');
    } finally {
      pending.current = false;
      if (alive.current) setLoading(false);
      // Nếu yêu cầu cũ bị vô hiệu hóa bởi một thao tác đọc, tải lại sau đó.
      if (alive.current && version !== generation.current && !mutating.current) void refresh();
    }
  }, []);

  useEffect(() => {
    alive.current = true;
    void refresh();
    const tick = () => { if (document.visibilityState === 'visible') void refresh(); };
    const timer = window.setInterval(tick, 20000);
    window.addEventListener('focus', tick);
    document.addEventListener('visibilitychange', tick);
    return () => {
      alive.current = false;
      generation.current++;
      window.clearInterval(timer);
      window.removeEventListener('focus', tick);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [refresh]);
  useEffect(() => { setOpen(false); }, [location.key]);
  useEffect(() => {
    if (!open) return;
    function outside(e) { if (!root.current?.contains(e.target)) setOpen(false); }
    function escape(e) { if (e.key === 'Escape') { setOpen(false); trigger.current?.focus(); } }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', escape);
    return () => { document.removeEventListener('pointerdown', outside); document.removeEventListener('keydown', escape); };
  }, [open]);

  async function read(id) {
    if (mutating.current) return;
    mutating.current = true;
    generation.current++;
    setBusy(true);
    try {
      if (id) await markNotificationRead(id); else await markAllNotificationsRead();
      if (alive.current) {
        setRows(prev => prev.map(row => (!id || row.id === id) && !row.readAt ? { ...row, readAt: new Date().toISOString() } : row));
        setUnread(prev => id ? Math.max(0, prev - 1) : 0);
        setError('');
      }
    } catch { if (alive.current) setError('Chưa đánh dấu được thông báo. Hãy thử lại.'); }
    finally {
      mutating.current = false;
      if (alive.current) { setBusy(false); void refresh(); }
    }
  }
  return (
    <div className="sc-notify" ref={root}>
      <button type="button" ref={trigger} className="sc-notify-trigger" aria-label={`Thông báo, ${unread} chưa đọc`} aria-expanded={open} aria-controls="sc-notify-panel" onClick={() => { setOpen(v => !v); void refresh(); }}>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9M10 21h4" /></svg>
        {unread > 0 && <span className="sc-notify-count">{unread > 99 ? '99+' : unread}</span>}
      </button>
      {open && <section id="sc-notify-panel" className="sc-notify-panel" aria-label="Trung tâm thông báo">
        <header className="sc-notify-head"><div><p>SCENTIFY · INBOX</p><h2>Thông báo</h2><small>{unread} thông báo chưa đọc</small></div><button type="button" disabled={!unread || busy} onClick={() => read(null)}>Đọc tất cả</button></header>
        {error && <div role="alert" className="sc-notify-error">{error} <button type="button" onClick={refresh}>Tải lại</button></div>}
        <div className="sc-notify-list" aria-busy={loading}>
          {loading && !rows.length ? <p className="sc-notify-empty">Đang tải thông báo…</p> : !rows.length && !error ? <p className="sc-notify-empty">Bạn chưa có thông báo nào.</p> : rows.map(row => <div key={row.id} className={`sc-notify-row ${row.readAt ? '' : 'sc-notify-unread'}`}>
            <span className="sc-notify-icon" aria-hidden="true">{icons[row.type] || '•'}</span>
            <Link to="/orders" className="sc-notify-link" onClick={() => { if (!row.readAt) void read(row.id); setOpen(false); }}><strong>{row.title}</strong><span>{row.message}</span><time dateTime={row.createdAt}>{dateLabel(row.createdAt)}</time></Link>
            {!row.readAt && <button type="button" className="sc-notify-dot" aria-label="Đánh dấu thông báo đã đọc" title="Đánh dấu đã đọc" disabled={busy} onClick={() => read(row.id)} />}
          </div>)}
        </div>
        <footer className="sc-notify-footer"><Link to="/orders" onClick={() => setOpen(false)}>Xem lịch sử đơn hàng →</Link></footer>
      </section>}
    </div>
  );
}
export default function NotificationBell() {
  const { user, loading } = useAuth();
  const accountKey = user?.id || user?._id || user?.email;
  if (loading || user?.role !== 'customer' || !accountKey) return null;
  return <BellContent key={String(accountKey)} />;
}
