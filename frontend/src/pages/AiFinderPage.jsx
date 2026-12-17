import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { sendAiChat } from '../services/aiService';

const SUGGESTIONS = [
  'Chào Scentify, hôm nay có gì vui hong? 😎',
  'Tìm nước hoa nam hương gỗ đi làm dưới 2 triệu',
  'Tư vấn quà sinh nhật cho bạn gái, tầm 1tr5',
  'Tui nên chọn mùi tươi mát hay ngọt ngào?',
];

const GREETING = 'Hí, Scentify có mặt nè 👋 Hôm nay muốn tám chuyện, tìm mùi hương mới hay mua quà cho ai đó? Kể mình nghe coi! 😎';
const vnMoney = (n) => `${Number(n || 0).toLocaleString('vi-VN')} đ`;

function ProductCards({ products, onChoose, disabled }) {
  if (!products?.length) return null;
  return (
    <div className="mt-4 grid gap-3 sm:grid-cols-2">
      {products.map((p, i) => (
        <article key={p.id} className="overflow-hidden rounded-xl border border-[#e8dfd4] bg-white shadow-sm">
          {p.image ? (
            <img
              src={p.image}
              alt={p.name}
              loading="lazy"
              className="h-36 w-full bg-[#f6efe6] object-contain p-3"
            />
          ) : (
            <div className="flex h-36 items-center justify-center bg-[#f6efe6] text-[#9b856e]">Scentify ✦</div>
          )}
          <div className="space-y-2 p-4">
            <p className="text-xs font-semibold text-[#9d7347]">Chai số {i + 1} · {p.brand} · {p.scent}</p>
            <h3 className="font-serif text-lg leading-snug">{p.name}</h3>
            <p className="text-xs text-[#88776a]">{p.size} · {p.gender}</p>
            <p className="font-semibold text-[#312820]">{vnMoney(p.price)}</p>
            {p.reasons?.slice(0, 2).map((reason, index) => (
              <p key={index} className="text-xs leading-5 text-[#716255]">• {reason}</p>
            ))}
            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                disabled={disabled}
                onClick={() => onChoose(p)}
                className="rounded-full bg-[#291f19] px-3 py-2 text-xs font-semibold text-white hover:bg-[#60442f] disabled:opacity-50"
              >
                Chọn chai này
              </button>
              <Link
                to={`/products/${encodeURIComponent(p.id)}`}
                className="rounded-full border border-[#3d3027] px-3 py-2 text-xs font-semibold text-[#3d3027] hover:bg-[#3d3027] hover:text-white"
              >
                Xem chi tiết
              </Link>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

export default function AiFinderPage() {
  const idRef = useRef(2);
  const messagesRef = useRef([{ id: 1, role: 'assistant', text: GREETING, products: [] }]);
  const [messages, setMessages] = useState(messagesRef.current);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const scrollRef = useRef(null);
  const lastProductsRef = useRef([]);
  const selectedIdRef = useRef(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, busy]);

  function append(role, text, products = [], notice = '', mode = '') {
    const item = { id: idRef.current++, role, text, products, notice, mode };
    messagesRef.current = [...messagesRef.current, item];
    setMessages(messagesRef.current);
  }

  function reset() {
    if (busyRef.current) return;
    lastProductsRef.current = [];
    selectedIdRef.current = null;
    const fresh = { id: idRef.current++, role: 'assistant', text: GREETING, products: [] };
    messagesRef.current = [fresh];
    setMessages([fresh]);
    setDraft('');
  }

  async function sendMessage(textOverride, selectedIdOverride = null) {
    const input = String(textOverride ?? draft).trim();
    if (!input || busyRef.current) return;
    if (input.length > 500) {
      append('assistant', 'Tin nhắn hơi dài nè 😅 Bạn rút gọn dưới 500 ký tự giúp mình nha.');
      return;
    }

    // History phải lấy TRƯỚC khi chèn tin nhắn hiện tại.
    const history = messagesRef.current
      .slice(-12)
      .map(({ role, text }) => ({ role, text: String(text).slice(0, 600) }));

    setDraft('');
    append('user', input);
    busyRef.current = true;
    setBusy(true);

    try {
      const result = await sendAiChat({
        message: input,
        history,
        lastProductIds: lastProductsRef.current.map((p) => p.id).slice(0, 5),
        selectedProductId: selectedIdOverride || selectedIdRef.current,
      });
      const products = Array.isArray(result.products) ? result.products : [];
      if (products.length) {
        lastProductsRef.current = products;
      }
      append('assistant', result.reply || 'Bạn nói thêm chút nha, mình đang nghe nè!', products, result.notice || '', result.mode || '');
    } catch (err) {
      append(
        'assistant',
        err?.response?.data?.message ||
          'Ôi, Scentify chưa gọi được AI rồi 😅 Kiểm tra Backend, GEMINI_API_KEY và kết nối mạng giúp mình nha.',
      );
    } finally {
      busyRef.current = false;
      setBusy(false);
    }
  }

  function chooseProduct(product) {
    if (busyRef.current || !product?.id) return;
    selectedIdRef.current = product.id;
    sendMessage(`Mình chọn chai ${product.name} này nhé`, product.id);
  }

  return (
    <main className="min-h-screen bg-[#fbf8f3] px-4 pb-12 pt-24 text-[#2b231e] sm:px-6">
      <div className="mx-auto max-w-5xl">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#987148]">Scentify · Giai đoạn 6</p>
            <h1 className="mt-2 font-serif text-3xl sm:text-4xl">Trò chuyện cùng Scentify ✨</h1>
            <p className="mt-2 text-sm text-[#827466]">AI tạo sinh Gemini · Trò chuyện tự nhiên · Sản phẩm thực từ cửa hàng</p>
          </div>
          <button
            type="button"
            onClick={reset}
            disabled={busy}
            className="rounded-full border border-[#dbc9b7] bg-white px-5 py-2 text-sm hover:bg-[#f4ece3] disabled:opacity-50"
          >
            Cuộc trò chuyện mới
          </button>
        </div>

        <section className="overflow-hidden rounded-2xl border border-[#e5dacd] bg-white shadow-sm" aria-label="Chatbot AI nước hoa">
          <div className="flex items-center gap-3 border-b border-[#e8ddcf] bg-[#faf4ec] px-5 py-4">
            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#31231b] text-2xl text-white">✦</div>
            <div>
              <p className="font-semibold">Trợ lý Scentify</p>
              <p className="text-xs text-[#876f56]">● Sẵn sàng trò chuyện · Gemini AI</p>
            </div>
          </div>

          <div
            ref={scrollRef}
            className="h-[54vh] min-h-[380px] space-y-5 overflow-y-auto bg-[#fdfbf8] px-4 py-6 sm:px-6"
            aria-live="polite"
          >
            {messages.map((m) => (
              <div key={m.id} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`${m.products?.length ? 'w-full max-w-[740px]' : 'max-w-[90%] sm:max-w-[78%]'} rounded-2xl px-4 py-3 ${m.role === 'user'
                  ? 'bg-[#30251e] text-white'
                  : 'border border-[#e9dfd3] bg-white text-[#3e3027] shadow-sm'}`}>
                  <p className="whitespace-pre-wrap text-sm leading-7">{m.text}</p>
                  {m.notice && (
                    <p className="mt-3 rounded-lg bg-[#faf4eb] px-3 py-2 text-xs text-[#86694b]">
                      ℹ️ {m.notice}
                    </p>
                  )}
                  <ProductCards products={m.products} onChoose={chooseProduct} disabled={busy} />
                </div>
              </div>
            ))}
            {busy && (
              <div role="status" className="w-fit rounded-2xl border border-[#e8dfd4] bg-white px-4 py-3 text-sm text-[#857666]">
                Đang tìm câu trả lời và kiểm tra nước hoa còn hàng... ✨
              </div>
            )}
          </div>

          <div className="border-t border-[#eee2d6] bg-white p-4 sm:p-5">
            <div className="mb-3 flex flex-wrap gap-2">
              {SUGGESTIONS.map((s) => (
                <button
                  key={s}
                  type="button"
                  disabled={busy}
                  onClick={() => sendMessage(s)}
                  className="rounded-full border border-[#e4d3c1] bg-[#fbf7f2] px-3 py-2 text-left text-xs text-[#795a3e] hover:bg-[#f1e7dc] disabled:opacity-50"
                >
                  {s}
                </button>
              ))}
            </div>
            <form
              onSubmit={(event) => { event.preventDefault(); sendMessage(); }}
              className="flex items-end gap-2"
            >
              <label className="sr-only" htmlFor="scentify-ai-chat-text">Nhắn tin cho Scentify</label>
              <textarea
                id="scentify-ai-chat-text"
                rows={2}
                maxLength={500}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent?.isComposing) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder="Nhắn Scentify nè... Ví dụ: chào bạn, tư vấn cho tui chai dưới 2 triệu"
                className="min-h-[54px] flex-1 resize-none rounded-xl border border-[#dfd3c5] px-4 py-3 text-sm outline-none focus:border-[#987148]"
              />
              <button
                type="submit"
                disabled={busy || !draft.trim()}
                className="rounded-xl bg-[#31251d] px-5 py-4 text-sm font-semibold text-white hover:bg-[#64462e] disabled:opacity-50"
              >
                Gửi
              </button>
            </form>
            <p className="mt-3 text-xs leading-5 text-[#88786b]">
              Enter để gửi · Shift + Enter để xuống dòng. Tin nhắn được chuyển tới Gemini để xử lý;
              đừng gửi mật khẩu, OTP hoặc thông tin thanh toán qua chat. AI có thể trả lời sai;
              giá và tồn kho trên trang sản phẩm được ưu tiên khi đặt hàng.
            </p>
          </div>
        </section>
      </div>
    </main>
  );
}
