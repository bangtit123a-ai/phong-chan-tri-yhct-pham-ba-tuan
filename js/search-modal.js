(function () {
  if (!document.getElementById('searchModal')) {
    const searchModal = document.createElement('div');
    searchModal.className = 'modal-overlay';
    searchModal.id = 'searchModal';
    searchModal.innerHTML = `
      <div class="modal-dialog" style="max-width: 550px;">
        <div class="modal-header">
          <h3><i class="fa-solid fa-magnifying-glass" style="color: var(--gold);"></i> Tìm Kiếm Thông Tin Y Khoa</h3>
          <button class="modal-close-btn" data-modal-close aria-label="Đóng"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="modal-body">
          <div style="position: relative; margin-bottom: 20px;">
            <input type="text" id="globalSearchInput" class="form-control" placeholder="Tìm theo tên bệnh, dịch vụ, bài thuốc, bác sĩ..." style="padding-left: 42px; height: 50px;">
            <i class="fa-solid fa-magnifying-glass" style="position: absolute; left: 16px; top: 50%; transform: translateY(-50%); color: var(--text-muted);"></i>
          </div>
          <div id="globalSearchResults" style="max-height: 350px; overflow-y: auto;">
            <p class="text-center" style="color: #888; padding: 20px;">Nhập từ khóa để tìm kiếm chuyên khoa, bài thuốc, bác sĩ...</p>
          </div>
        </div>
      </div>`;
    document.body.appendChild(searchModal);
  }

  document.addEventListener('input', function (event) {
    if (event.target.id !== 'globalSearchInput' || !location.pathname.includes('/pages/')) return;

    setTimeout(function () {
      document.querySelectorAll('#globalSearchResults a.search-result-item').forEach(function (link) {
        const href = link.getAttribute('href');
        if (href && !/^(?:[a-z]+:|\/|#|\.\.\/)/i.test(href)) {
          link.setAttribute('href', '../' + href);
        }
      });
    }, 0);
  });
})();
