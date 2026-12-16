'use strict';
/* Khởi động, chuyển tab, cập nhật khi sang ngày / tuần mới. */

(function () {
  const TABS = {
    daily: 'renderDaily', ask: 'renderAsk', iching: 'renderIching',
    yesno: 'renderYesNo', library: 'renderLibrary', journal: 'renderJournal',
  };
  let day = TQ.dateKey();

  TQ.renderStreak = function () {
    document.getElementById('streak').replaceChildren(TQ.icon('flame'), `${TQ.state.visits.streak} ngày`);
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
    document.querySelectorAll('.tabs button').forEach((b) => {
      const on = b.dataset.tab === tab || b.dataset.also === tab;
      b.classList.toggle('active', on);
      if (on) b.setAttribute('aria-current', 'page');
      else b.removeAttribute('aria-current');
    });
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

    document.querySelectorAll('.tabs button').forEach((b) => {
      b.querySelector('.ico').append(TQ.icon(b.dataset.icon));
      b.addEventListener('click', () => {
        // "Sổ tay" nhớ lại bên đang xem (Thư viện hoặc Nhật ký)
        const target = b.dataset.also && (current() === b.dataset.also || current() === b.dataset.tab) ? current() : b.dataset.tab;
        if (location.hash.slice(1) === target) showTab(target);
        else location.hash = target;
        window.scrollTo(0, 0);
      });
    });
    TQ.initModal();
    document.getElementById('theme-toggle').addEventListener('click', () => {
      TQ.state.useOriginal = !TQ.state.useOriginal;
      TQ.save();
      TQ.applyTheme();
    });
    const fxButton = document.getElementById('fx-toggle');
    const syncFx = () => {
      const allowed = TQ.fxAllowed();
      fxButton.hidden = !allowed;
      TQ.fx.set(allowed && TQ.state.fx !== false);
      fxButton.setAttribute('aria-pressed', String(TQ.fx.on));
      fxButton.replaceChildren(TQ.icon(TQ.fx.on ? 'sparkle' : 'moon'));
    };
    fxButton.addEventListener('click', () => {
      TQ.state.fx = !(TQ.state.fx !== false);
      TQ.save();
      syncFx();
      TQ.toast(TQ.state.fx ? 'Đã bật hiệu ứng nền.' : 'Đã tắt hiệu ứng nền.');
    });
    syncFx();
    window.addEventListener('hashchange', () => showTab(current()));
    document.addEventListener('visibilitychange', () => { if (!document.hidden) checkNewDay(); });
    // Tab khác vừa lưu thì đọc lại, tránh ghi đè nhật ký của nhau
    window.addEventListener('storage', (e) => { if (e.key === TQ.STORE_KEY) TQ.state = TQ.loadState(); });
    setInterval(checkNewDay, 30000);
    showTab(current());
  }

  start();
})();
