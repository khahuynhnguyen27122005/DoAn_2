import Product from '../models/Product.js';
import {
  buildGeminiInput, callGeminiChat, inferPreferences, isShoppingMessage,
  latestBudget, normalizeVietnamese, parseGeminiAnswer,
} from '../services/geminiChatService.js';

const OBJECT_ID = /^[0-9a-fA-F]{24}$/;
const MAX_HISTORY = 12;
const MAX_REFERENCE = 5;
const QUERY_LIMIT = 200;
const PROMPT_CATALOG_LIMIT = 18;

const compact = (product) => ({
  id: String(product._id),
  name: String(product.name || '').slice(0, 110),
  brand: String(product.brand || '').slice(0, 60),
  gender: String(product.gender || '').slice(0, 30),
  scent: String(product.scent || '').slice(0, 70),
  size: String(product.size || '').slice(0, 35),
  price: Number(product.price),
  notes: String(product.notes || '').slice(0, 80),
});

const card = (p, reason) => ({
  id: String(p._id), sku: p.sku || '', name: p.name, brand: p.brand,
  gender: p.gender, scent: p.scent, size: p.size, price: p.price,
  image: p.image || '', stock: p.stock, reasons: [reason],
});

const MONEY = (number) => Number(number).toLocaleString('vi-VN');

function scentMatches(product, scent) {
  if (!scent) return true;
  const all = normalizeVietnamese(`${product.scent ?? ''} ${product.notes ?? ''}`);
  const aliases = {
    'Gỗ': ['go', 'woody', 'sandalwood', 'cedar', 'vetiver'],
    'Hương hoa': ['hoa', 'floral', 'rose', 'jasmine'],
    'Tươi mát': ['tuoi mat', 'fresh', 'citrus', 'cam chanh', 'bien'],
    'Ngọt ngào': ['ngot', 'vanilla', 'sweet', 'caramel'],
  };
  return (aliases[scent] || [normalizeVietnamese(scent)]).some((term) => all.includes(term));
}

function sortedByPreference(products, prefs) {
  let filtered = products.filter((p) => p.isActive === true && Number(p.stock) > 0 &&
    Number.isFinite(p.price) && p.price >= 0 && p.price <= prefs.budgetMax);
  if (prefs.gender === 'Nam' || prefs.gender === 'Nữ') {
    filtered = filtered.filter((p) => p.gender === prefs.gender || p.gender === 'Unisex');
  } else if (prefs.gender === 'Unisex') {
    filtered = filtered.filter((p) => p.gender === 'Unisex');
  }
  if (prefs.scent) filtered = filtered.filter((p) => scentMatches(p, prefs.scent));

  const keys = {
    'Hằng ngày': 'nhe nhang de dung thanh lich',
    'Đi làm': 'cong so thanh lich tinh te nhe nhang',
    'Hẹn hò': 'quyen ru am ap lang man hen ho',
    'Dự tiệc': 'sang trong am ap an tuong',
    'Làm quà': 'qua tang thanh lich de dung',
  };
  const words = (keys[prefs.occasion] || '').split(' ').filter((w) => w.length > 3);
  const score = (p) => {
    const haystack = normalizeVietnamese(`${p.scent} ${p.notes} ${p.description}`);
    return (prefs.gender !== 'Bất kỳ' && p.gender === prefs.gender ? 2 : 0) +
      words.filter((w) => haystack.includes(w)).length;
  };
  return filtered.sort((a, b) => score(b) - score(a) || a.price - b.price ||
    String(a.name).localeCompare(String(b.name), 'vi'));
}

function isClosing(message) {
  return /\b(chot|lay chai|mua chai|chon chai|dat chai|quyet dinh lay)\b/.test(normalizeVietnamese(message));
}

function selectedFromText(message, lastProductIds) {
  const s = normalizeVietnamese(message);
  const found = s.match(/(?:chai|so)\s*(?:so\s*)?([1-5])\b/);
  if (!found) return null;
  return lastProductIds[Number(found[1]) - 1] || null;
}

function fallbackReply({ message, history, lastProductIds, selectedProductId, refs, best, budget, prefs }) {
  const normalized = normalizeVietnamese(message).trim();
  const closing = isClosing(message);
  if (closing) {
    const chosen = selectedProductId || selectedFromText(message, lastProductIds);
    const selected = chosen ? refs.find((p) => String(p._id) === chosen) : null;
    if (selected) {
      return {
        reply: `Chốt gu rồi nha 😎 Bạn đang chọn ${selected.name} (${MONEY(selected.price)}đ). Bấm “Xem chi tiết” để thêm vào giỏ và đặt hàng nhé; mình chưa tự tạo đơn đâu.`,
        products: [card(selected, 'Đúng chai bạn đã chọn.')],
      };
    }
    const validRefs = lastProductIds.map((id) => refs.find((p) => String(p._id) === id)).filter(Boolean);
    return {
      reply: validRefs.length > 1
        ? `Chốt luôn thì được 😎 Nhưng có ${validRefs.length} chai đã gợi ý. Bạn nói “chốt chai số 1”, “số 2”... để mình không chọn nhầm nha!`
        : validRefs.length === 1
          ? `Bạn muốn chốt ${validRefs[0].name} đúng không? Mở chi tiết sản phẩm để thêm giỏ và xác nhận đơn nhé!`
          : 'Chốt được luôn 😎 Nhưng mình chưa thấy bạn chọn chai cụ thể. Bạn cho mình biết mùi hương và ngân sách nhé!',
      products: validRefs.length === 1 ? [card(validRefs[0], 'Chai đã gợi ý trước đó.')] : [],
    };
  }
  if (!isShoppingMessage(message)) {
    if (/^(hi|hello|helo+|xin chao|chao|alo|e+|hey)\b/.test(normalized)) {
      return { reply: 'Hello bạn nè 👋 Nay ghé Scentify tám chuyện hay muốn tìm một mùi thơm hợp gu? Kể mình nghe coi 😎', products: [] };
    }
    if (/cam on|thank|thanks/.test(normalized)) return { reply: 'Có gì đâu nè 😄 Khi nào cần tìm mùi thơm hợp gu cứ gọi Scentify nha!', products: [] };
    if (/tam biet|bye/.test(normalized)) return { reply: 'Hẹn gặp lại nha! Chúc bạn lúc nào cũng thơm theo đúng phong cách của mình ✨', products: [] };
    return { reply: 'Nghe thú vị đó 😄 Mình đang nghe nè! Bạn kể thêm chút đi, hoặc nói mình biết gu nước hoa của bạn nha.', products: [] };
  }
  if (!best.length) {
    return {
      reply: budget
        ? `Với ngân sách tối đa ${MONEY(budget)}đ${prefs.scent ? ` và nhóm hương ${prefs.scent.toLowerCase()}` : ''}, mình chưa tìm thấy chai phù hợp đang còn hàng. Bạn muốn đổi nhóm hương hoặc nâng ngân sách không?`
        : 'Hiện mình chưa tìm thấy sản phẩm phù hợp đang còn hàng. Bạn muốn thử nhóm hương khác không?',
      products: [],
    };
  }
  const recommendations = best.slice(0, 3);
  const cards = recommendations.map((p) => card(p, `Phù hợp ngân sách${prefs.scent ? ` và nhóm hương ${prefs.scent.toLowerCase()}` : ''}; đang còn hàng.`));
  return {
    reply: `Có hàng hợp gu nè 😎 ${budget ? `Với ${MONEY(budget)}đ, ` : ''}mình chọn ${cards.length} chai đang bán tại Scentify cho bạn xem bên dưới. Bạn thích chai số mấy? Nếu nói thêm dùng đi làm hay hẹn hò, mình sẽ tư vấn sát hơn.`,
    products: cards,
  };
}

function degradeReason(error) {
  if (error.code === 'MISSING_API_KEY') return 'Gemini chưa được cấu hình API key;';
  if (error.upstreamStatus === 429) return 'Gemini đang giới hạn lượt gọi;';
  if (error.upstreamStatus === 503) return 'Gemini đang quá tải;';
  if (error.upstreamStatus === 404) return 'Mô hình Gemini chưa khả dụng;';
  if (error.code === 'GEMINI_TIMEOUT') return 'Gemini phản hồi chậm;';
  return 'Gemini hiện chưa phản hồi ổn định;';
}

function bad(res, message) { return res.status(400).json({ success: false, message }); }

// POST /api/ai/chat; giữ nguyên các API /options và /recommendations.
export async function postAiChat(req, res) {
  const { message, history = [], lastProductIds = [], selectedProductId = null } = req.body || {};
  if (typeof message !== 'string' || !message.trim() || message.length > 500) {
    return bad(res, 'Tin nhắn cần có từ 1 đến 500 ký tự.');
  }
  if (!Array.isArray(history) || history.length > MAX_HISTORY || history.some((t) =>
    !t || !['user', 'assistant'].includes(t.role) || typeof t.text !== 'string' || t.text.length > 600)) {
    return bad(res, 'Lịch sử trò chuyện không hợp lệ.');
  }
  if (!Array.isArray(lastProductIds) || lastProductIds.length > MAX_REFERENCE ||
    lastProductIds.some((id) => typeof id !== 'string' || !OBJECT_ID.test(id))) {
    return bad(res, 'Danh sách sản phẩm tham chiếu không hợp lệ.');
  }
  if (selectedProductId !== null && (typeof selectedProductId !== 'string' || !OBJECT_ID.test(selectedProductId))) {
    return bad(res, 'Sản phẩm đang chọn không hợp lệ.');
  }

  try {
    const input = message.trim();
    const budget = latestBudget(history, input);
    const prefs = inferPreferences(history, input, budget);
    const shopping = isShoppingMessage(input);
    const referencedIds = [...new Set([...lastProductIds, ...(selectedProductId ? [selectedProductId] : [])])];
    const productFields = '_id sku name brand gender scent size price image stock isActive notes description';
    const filter = { isActive: true, stock: { $gt: 0 } };
    if (budget !== null) filter.price = { $lte: budget };

    // Không tải cả catalog cho câu chào hỏi. Chỉ dùng DB khi tư vấn hoặc đối chiếu chai đã chọn.
    const [base, refs] = await Promise.all([
      shopping ? Product.find(filter).select(productFields).sort({ price: 1, _id: 1 })
        .limit(QUERY_LIMIT).lean() : Promise.resolve([]),
      referencedIds.length ? Product.find({ ...filter, _id: { $in: referencedIds } })
        .select(productFields).lean() : Promise.resolve([]),
    ]);

    const best = sortedByPreference([...base], prefs);
    const refById = new Map(refs.map((p) => [String(p._id), p]));
    const orderedRefs = referencedIds.map((id) => refById.get(id)).filter(Boolean);
    const candidates = [...orderedRefs];
    const seen = new Set(candidates.map((p) => String(p._id)));
    for (const product of best) {
      const id = String(product._id);
      if (!seen.has(id)) { candidates.push(product); seen.add(id); }
      if (candidates.length >= PROMPT_CATALOG_LIMIT) break;
    }
    const lastProducts = lastProductIds.map((id, i) => {
      const p = refById.get(id);
      return p ? { so: i + 1, id, ten: p.name, gia: p.price } : null;
    }).filter(Boolean);
    const selected = selectedProductId ? refById.get(selectedProductId) : null;
    const prompt = buildGeminiInput({
      message: input, history, catalog: candidates.map(compact), budget, lastProducts,
      selectedProduct: selected ? compact(selected) : null,
    });
    const map = new Map(candidates.map((p) => [String(p._id), p]));

    try {
      const raw = await callGeminiChat(prompt);
      const answer = parseGeminiAnswer(raw, map, budget);
      // Nếu model quên trả thẻ sản phẩm khi khách muốn tư vấn, cấp thẻ từ MongoDB.
      if (shopping && !isClosing(input) && answer.products.length === 0 && best.length &&
        !/^(chao|hello|hi)\b/.test(normalizeVietnamese(input))) {
        answer.products = best.slice(0, 3).map((p) =>
          card(p, `Sản phẩm thật từ Scentify${prefs.scent ? `, phù hợp nhóm ${prefs.scent.toLowerCase()}` : ''}.`));
      }
      return res.json({ success: true, mode: 'gemini-generative', ...answer });
    } catch (error) {
      // Không hiện màn hình lỗi/timeout cho khách nếu vẫn có thể trả lời từ DB.
      // Log mã lỗi, không log API key/tin nhắn cá nhân.
      console.warn('[Scentify Gemini fallback]', error.code || 'UNKNOWN', error.upstreamStatus || '');
      const answer = fallbackReply({
        message: input, history, lastProductIds, selectedProductId, refs: orderedRefs,
        best, budget, prefs,
      });
      return res.json({
        success: true, mode: 'local-fallback', ...answer,
        notice: `${degradeReason(error)} đang dùng tư vấn nhanh từ dữ liệu Scentify.`,
      });
    }
  } catch (error) {
    console.error('[Scentify AI Database]', error?.message || 'Unknown error');
    return res.status(500).json({ success: false, message: 'Không đọc được sản phẩm. Kiểm tra kết nối MongoDB.' });
  }
}
