const baseUrl = process.argv[2] || 'https://dongyphambatuan.com';

const routes = [
  ['Cô Thu', '/phan-hoi/suy-gian-tinh-mach/co-thu-duy-tien-ha-nam-chia-se-tham-kham-suy-gian-tinh-mach/'],
  ['Chị Yến', '/phan-hoi/hiem-muon/chi-yen-chia-se-nhung-kho-khan-trong-hanh-trinh-tim-con/'],
  ['Hỗ trợ người bệnh u', '/phan-hoi/ho-tro-nguoi-benh-u/bac-pham-viet-thanh-chia-se-ho-tro-the-trang-sau-dieu-tri-k-phoi/'],
  ['Phục hồi vận động', '/phan-hoi/phuc-hoi-van-dong/anh-phu-quynh-khanh-hoa-chia-se-phuc-hoi-van-dong-sau-tai-bien/']
];

for (const [label, route] of routes) {
  const response = await fetch(`${baseUrl}${route}`, { cache: 'no-store' });
  const html = await response.text();
  if (!response.ok || !html.includes('main.js?v=20260826-6')) {
    throw new Error(`${label}: không tải được bản mới tại ${route}`);
  }

  const expectedVideoId = label === 'Cô Thu' ? 'VrLosx950RU' : label === 'Chị Yến' ? 'Nw2WBJ7wLgw' : '';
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

const overviewHtml = await (await fetch(`${baseUrl}/pages/phan-hoi`, { cache: 'no-store' })).text();
const cardCount = (overviewHtml.match(/patient-story-detail-link/g) || []).length;
if (cardCount !== 14 || /patient-story-detail-link[^>]+href="\/bai-viet\//.test(overviewHtml)) {
  throw new Error(`Trang tổng hợp chưa đúng: tìm thấy ${cardCount} liên kết phản hồi.`);
}
console.log(`OK trang tổng hợp: ${cardCount} phản hồi dùng đường dẫn mới.`);

const categoryScript = await (await fetch(`${baseUrl}/js/feedback-category.js?v=20260826-3`, {
  cache: 'no-store'
})).text();
if (!categoryScript.includes('/phan-hoi/suy-gian-tinh-mach/') || !categoryScript.includes("videoId: 'Nw2WBJ7wLgw'")) {
  throw new Error('Trang nhóm phản hồi chưa nhận mã JavaScript mới.');
}
console.log('OK các trang nhóm phản hồi dùng đường dẫn mới.');
