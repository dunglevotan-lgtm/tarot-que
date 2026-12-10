'use strict';
/* Khởi động, chuyển tab, cập nhật khi sang ngày / tuần mới. */

(function () {
  const TABS = {
    daily: 'renderDaily', ask: 'renderAsk', iching: 'renderIching',
    yesno: 'renderYesNo', library: 'renderLibrary', journal: 'renderJournal',
  };
  let day = TQ.dateKey();

  TQ.renderStreak = function () {
    document.getElementById('streak').textContent = `🔥 Chuỗi ${TQ.state.visits.streak} ngày`;
  };

  function renderHeader() {
    document.getElementById('today').textContent =
      new Date().toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
    TQ.renderStreak();
  }

  function showTab(name) {
    const tab = Object.hasOwn(TABS, name) ? name : 'daily';
    for (const key of Object.keys(TABS)) {
      document.getElementById(`tab-${key}`).hidden = key !== tab;
    }
    document.querySelectorAll('.tabs button').forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    const section = document.getElementById(`tab-${tab}`);
    const stale = tab === 'library' || tab === 'journal' || (tab === 'daily' && section.dataset.date !== TQ.dateKey());
    if (stale || !section.childElementCount) TQ[TABS[tab]](section);
  }

  const current = () => location.hash.slice(1);

  function checkNewDay() {
    if (TQ.dateKey() === day) return;
    day = TQ.dateKey();
    TQ.touchVisit();
    TQ.applyTheme(); // đổi bộ bài lúc 0h thứ Hai
    renderHeader();
    showTab(current());
  }

  async function start() {
    const boot = document.getElementById('boot');
    try {
      await TQ.loadData();
    } catch (err) {
      boot.textContent = location.protocol === 'file:'
        ? 'Hãy mở trang bằng cách bấm đúp file XEM_WEB_THU.bat (không mở trực tiếp index.html).'
        : 'Không tải được dữ liệu. Kiểm tra mạng rồi tải lại trang.';
      return;
    }
    boot.remove();
    TQ.touchVisit();
    TQ.applyTheme();
    renderHeader();

    document.querySelectorAll('.tabs button').forEach((b) =>
      b.addEventListener('click', () => { location.hash = b.dataset.tab; }));
    document.getElementById('theme-toggle').addEventListener('click', () => {
      TQ.state.useOriginal = !TQ.state.useOriginal;
      TQ.save();
      TQ.applyTheme();
      document.querySelectorAll('.card-back span').forEach((s) => { s.textContent = TQ.theme.symbol; });
    });
    document.querySelector('#modal .close').addEventListener('click', () => document.getElementById('modal').close());
    window.addEventListener('hashchange', () => showTab(current()));
    document.addEventListener('visibilitychange', () => { if (!document.hidden) checkNewDay(); });
    // Tab khác vừa lưu thì đọc lại, tránh ghi đè nhật ký của nhau
    window.addEventListener('storage', (e) => { if (e.key === TQ.STORE_KEY) TQ.state = TQ.loadState(); });
    setInterval(checkNewDay, 30000);
    showTab(current());
  }

  start();
})();
