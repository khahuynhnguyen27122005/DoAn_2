// Bộ gợi ý theo quy tắc, sử dụng DỮ LIỆU THẬT từ MongoDB.
// Không gọi API AI bên ngoài và không tự tạo sản phẩm giả.

export const GENDERS = ['Bất kỳ', 'Nam', 'Nữ', 'Unisex'];
export const OCCASIONS = [
  'Không quan trọng',
  'Hằng ngày',
  'Đi làm',
  'Hẹn hò',
  'Dự tiệc',
  'Làm quà',
];

const profiles = {
  'Hằng ngày': {
    families: ['Tươi mát', 'Hương hoa'],
    words: ['hằng ngày', 'dễ sử dụng', 'thanh lịch', 'trẻ trung', 'tươi sáng'],
  },
  'Đi làm': {
    families: ['Tươi mát', 'Hương hoa', 'Gỗ'],
    words: ['công sở', 'nhẹ nhàng', 'thanh lịch', 'tinh tế', 'tươi mát'],
  },
  'Hẹn hò': {
    families: ['Ngọt ngào', 'Hương hoa', 'Gỗ'],
    words: ['hẹn hò', 'vanilla', 'hoa hồng', 'ấm áp', 'lịch lãm'],
  },
  'Dự tiệc': {
    families: ['Gỗ', 'Ngọt ngào', 'Hương hoa'],
    words: ['hổ phách', 'sang trọng', 'lịch lãm', 'trầm ấm', 'quyến rũ'],
  },
  'Làm quà': {
    families: ['Hương hoa', 'Tươi mát', 'Ngọt ngào', 'Gỗ'],
    words: ['tinh tế', 'thanh lịch', 'dễ sử dụng', 'nhẹ nhàng', 'tươi sáng'],
  },
};

function normalized(value) {
  return String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase();
}

function validForPreference(product, preference) {
  if (!product || product.isActive !== true) return false;
  if (!Number.isFinite(product.price) || product.price < 0) return false;
  if (!Number.isFinite(product.stock) || product.stock <= 0) return false;
  if (product.price > preference.budgetMax) return false;

  if (preference.scent && normalized(product.scent) !== normalized(preference.scent)) {
    return false;
  }

  const gender = preference.gender;
  if (gender === 'Nam' || gender === 'Nữ') {
    if (product.gender !== gender && product.gender !== 'Unisex') return false;
  } else if (gender === 'Unisex' && product.gender !== 'Unisex') {
    return false;
  }

  return true;
}

function scoreOne(product, preference) {
  let score = 20;
  const reasons = [];

  if (preference.scent) {
    score += 45;
    reasons.push(`Đúng nhóm hương ${product.scent} bạn đã chọn.`);
  } else {
    reasons.push(`Thuộc nhóm hương ${product.scent}.`);
  }

  if (preference.gender === 'Nam' || preference.gender === 'Nữ') {
    if (product.gender === preference.gender) {
      score += 12;
      reasons.push(`Phù hợp lựa chọn ${preference.gender.toLowerCase()}.`);
    } else if (product.gender === 'Unisex') {
      score += 7;
      reasons.push('Mùi hương unisex cũng phù hợp với lựa chọn của bạn.');
    }
  }

  const profile = profiles[preference.occasion];
  if (profile) {
    const matchedFamily = profile.families.some(
      (family) => normalized(family) === normalized(product.scent),
    );
    const combinedText = normalized(`${product.notes || ''} ${product.description || ''}`);
    const matchedWords = profile.words.filter((word) => combinedText.includes(normalized(word)));

    if (matchedFamily || matchedWords.length) {
      score += (matchedFamily ? 17 : 0) + Math.min(15, matchedWords.length * 5);
      reasons.push(`Có đặc điểm hương thơm đáng cân nhắc cho dịp ${preference.occasion.toLowerCase()}.`);
    }
  }

  reasons.push('Giá nằm trong ngân sách và sản phẩm hiện còn hàng.');

  return { product, score, reasons: reasons.slice(0, 4) };
}

export function recommendProducts(products, preference, topK = 5) {
  return products
    .filter((product) => validForPreference(product, preference))
    .map((product) => scoreOne(product, preference))
    .sort((a, b) =>
      b.score - a.score ||
      a.product.price - b.product.price ||
      String(a.product.name).localeCompare(String(b.product.name), 'vi'),
    )
    .slice(0, Math.min(Math.max(topK, 1), 5));
}
