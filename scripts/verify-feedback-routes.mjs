const baseUrl = process.argv[2] || 'https://dongyphambatuan.com';

const routes = [
  ['Cô Thu', '/chia-se-nguoi-benh/suy-gian-tinh-mach/co-thu-duy-tien-ha-nam-chia-se-tham-kham-suy-gian-tinh-mach/'],
  ['Bà Dung', '/chia-se-nguoi-benh/suy-gian-tinh-mach/ba-dung-ke-lai-hanh-trinh-dieu-tri-suy-gian-tinh-mach/'],
  ['Chị Yến', '/chia-se-nguoi-benh/hiem-muon/chi-yen-chia-se-nhung-kho-khan-trong-hanh-trinh-tim-con/'],
  ['Hỗ trợ người bệnh u', '/chia-se-nguoi-benh/ho-tro-nguoi-benh-u/bac-pham-viet-thanh-chia-se-ho-tro-the-trang-sau-dieu-tri-k-phoi/'],
  ['Phục hồi vận động', '/chia-se-nguoi-benh/phuc-hoi-van-dong/anh-phu-quynh-khanh-hoa-chia-se-phuc-hoi-van-dong-sau-tai-bien/']
];

for (const [label, route] of routes) {
  const response = await fetch(`${baseUrl}${route}`, { cache: 'no-store' });
  const html = await response.text();
  if (!response.ok || !html.includes('main.js?v=20260829-3')) {
    throw new Error(`${label}: không tải được bản mới tại ${route}`);
  }

  const expectedVideoId = label === 'Cô Thu' ? 'VrLosx950RU'
    : label === 'Bà Dung' ? 'udN2m06jvTA'
      : label === 'Chị Yến' ? 'Nw2WBJ7wLgw' : '';
  if (expectedVideoId && (!html.includes(expectedVideoId) || html.includes('article-hero-image'))) {
    throw new Error(`Trang ${label} chưa hiển thị đúng dạng chỉ có video.`);
  }

  console.log(`OK ${label}: ${response.status} ${response.url}`);
}

const newCoThuUrl = `${baseUrl}${routes[0][1]}`;
const oldResponse = await fetch(`${baseUrl}/bai-viet/co-thu-duy-tien-ha-nam-chia-se-tham-kham-suy-gian-tinh-mach/`, {
  cache: 'no-store'
});
if (oldResponse.url !== newCoThuUrl) {
  throw new Error(`URL cũ chưa chuyển hướng đúng: ${oldResponse.url}`);
}
console.log(`OK chuyển hướng URL cũ: ${oldResponse.url}`);

const overviewHtml = await (await fetch(`${baseUrl}/chia-se-nguoi-benh`, { cache: 'no-store' })).text();
const cardCount = (overviewHtml.match(/patient-story-detail-link/g) || []).length;
if (cardCount !== 19 || /patient-story-detail-link[^>]+href="\/bai-viet\//.test(overviewHtml)) {
  throw new Error(`Trang tổng hợp chưa đúng: tìm thấy ${cardCount} liên kết chia sẻ người bệnh.`);
}
console.log(`OK trang tổng hợp: ${cardCount} chia sẻ người bệnh dùng đường dẫn mới.`);

const categoryScript = await (await fetch(`${baseUrl}/js/feedback-category.js?v=20260829-3`, {
  cache: 'no-store'
})).text();
if (!categoryScript.includes('/chia-se-nguoi-benh/suy-gian-tinh-mach/') || !categoryScript.includes("videoId: 'Nw2WBJ7wLgw'")) {
  throw new Error('Trang nhóm chia sẻ người bệnh chưa nhận mã JavaScript mới.');
}
console.log('OK các trang nhóm chia sẻ người bệnh dùng đường dẫn mới.');
