'use strict';
/* Thư viện đã gặp, Nhật ký, Sao lưu / Khôi phục. */

(function () {
  const el = TQ.el;
  const TYPE = { daily: 'Năng lượng hôm nay', ask: 'Hỏi Tarot', iching: 'Kinh Dịch', yesno: 'Có / Không' };
  let libraryKind = 'tarot';
  let journalLimit = 30;

  /* ---------- Thư viện ---------- */
  function tarotDetail(card) {
    const side = (title, r) => el('details', { open: title === 'Lá xuôi' },
      el('summary', {}, title), el('blockquote', {}, r.quote), TQ.readingSections(r));
    TQ.openModal(el('h3', {}, `${card.nameVi} · ${card.name}`),
      el('div', { class: 'modal-card' }, TQ.cardFace(card, false)),
      side('Lá xuôi', card.upright), side('Lá ngược', card.reversed));
  }

  function hexDetail(h) {
    TQ.openModal(el('h3', {}, `${h.id}. ${h.name} (${h.han})`),
      el('div', { class: 'board' }, TQ.hexFigure(h.lines)),
      el('p', { class: 'sub' }, h.image), el('blockquote', {}, h.quote), TQ.readingSections(h),
      el('h4', {}, 'Lời các hào (từ dưới lên)'),
      el('ol', { class: 'line-list' }, h.lineTexts.map((t) => el('li', {}, t))));
  }

  TQ.renderLibrary = function (root) {
    const seen = TQ.state.seen;
    const isTarot = libraryKind === 'tarot';
    const items = isTarot ? TQ.cards : TQ.hexes;
    const keyOf = (x) => (isTarot ? `t:${x.id}` : `h:${x.id}`);
    const count = items.filter((x) => seen[keyOf(x)]).length;

    const tiles = items.map((x) => {
      const date = seen[keyOf(x)];
      const art = isTarot ? TQ.cardFace(x, false, true) : el('div', { class: 'board mini' }, TQ.hexFigure(x.lines));
      const title = isTarot ? x.nameVi : `${x.id}. ${x.name}`;
      return el('button', {
        type: 'button', class: `tile ${date ? 'seen' : 'unseen'}`,
        'aria-label': date ? `${title}, gặp ${TQ.viDate(date)}` : 'Chưa gặp',
        onclick: () => {
          if (!date) TQ.toast('Bạn chưa gặp mục này. Rút trúng thì nó sẽ sáng lên.');
          else if (isTarot) tarotDetail(x);
          else hexDetail(x);
        },
      }, art, el('b', {}, date ? title : '? ? ?'), el('small', {}, date ? TQ.viDate(date) : 'Chưa gặp'));
    });

    const choose = (kind, label) => el('button', {
      type: 'button', class: `btn ${libraryKind === kind ? 'active' : ''}`,
      onclick: () => { libraryKind = kind; TQ.renderLibrary(root); },
    }, label);

    root.replaceChildren(el('h2', {}, 'Thư viện'),
      el('div', { class: 'row switch' }, choose('tarot', '78 lá Tarot'), choose('iching', '64 quẻ Dịch')),
      el('p', { class: 'note' }, `Đã gặp ${count}/${items.length}.`),
      el('div', { class: `grid ${libraryKind}` }, tiles));
  };

  /* ---------- Sao lưu / Khôi phục ---------- */
  function backup() {
    const data = { app: 'tarot-que', version: 1, exportedAt: new Date().toISOString(), state: TQ.state };
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 1)], { type: 'application/json' }));
    const link = el('a', { href: url, download: `tarot-que-sao-luu-${TQ.dateKey()}.json` });
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
    TQ.toast('Đã tải file sao lưu.');
  }

  const isDate = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);
  const text = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
  const count = (v) => (Number.isInteger(v) && v > 0 ? v : 0);

  /* Gộp dữ liệu trong file vào dữ liệu đang có; bỏ qua mục sai định dạng. */
  TQ.mergeBackup = function (data) {
    if (!data || data.app !== 'tarot-que' || typeof data.state !== 'object' || !data.state) {
      throw new Error('not a backup');
    }
    const from = data.state;
    const state = TQ.state;
    for (const [key, value] of Object.entries(from.seen || {})) {
      if (/^(t:[a-z]+-\d{2}|h:\d{1,2})$/.test(key) && isDate(value) && !(state.seen[key] >= value)) state.seen[key] = value;
    }
    for (const [key, value] of Object.entries(from.daily || {})) {
      if (isDate(key) && !state.daily[key] && value && TQ.cardMap.has(value.cardId)) {
        state.daily[key] = { cardId: value.cardId, reversed: Boolean(value.reversed) };
      }
    }
    const byId = new Map(state.history.map((h) => [h.id, h]));
    for (const h of Array.isArray(from.history) ? from.history : []) {
      if (!h || typeof h.id !== 'string' || !Number.isFinite(h.ts) || !Object.hasOwn(TYPE, h.type)) continue;
      const entry = {
        id: text(h.id, 40), ts: h.ts, type: h.type, question: text(h.question, 400),
        summary: text(h.summary, 400), quote: text(h.quote, 200), note: text(h.note, 2000),
      };
      const old = byId.get(entry.id);
      if (!old) byId.set(entry.id, entry);
      else if (!old.note) old.note = entry.note;
    }
    state.history = [...byId.values()].sort((a, b) => b.ts - a.ts);
    const v = from.visits || {};
    state.visits.best = Math.max(count(state.visits.best), count(v.best));
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    if ((v.last === TQ.dateKey() || v.last === TQ.dateKey(yesterday))) {
      const carried = count(v.streak) + (v.last === TQ.dateKey() ? 0 : 1);
      state.visits.streak = Math.max(count(state.visits.streak), carried);
      state.visits.best = Math.max(state.visits.best, state.visits.streak);
    }
    TQ.save();
  };

  /* ---------- Nhật ký ---------- */
  TQ.renderJournal = function (root) {
    const history = TQ.state.history;
    const file = el('input', { type: 'file', accept: '.json,application/json', hidden: true });
    file.addEventListener('change', async () => {
      const chosen = file.files[0];
      if (!chosen) return;
      try {
        if (chosen.size > 5_000_000) throw new Error('too big');
        TQ.mergeBackup(JSON.parse(await chosen.text()));
        TQ.toast('Đã khôi phục và gộp dữ liệu.');
        TQ.renderStreak();
        TQ.renderJournal(root);
      } catch (err) {
        TQ.toast('File không đúng định dạng sao lưu của trang này.');
      }
    });

    const entries = history.slice(0, journalLimit).map((h) => {
      const note = el('textarea', { rows: 2, maxlength: 2000, placeholder: 'Ghi chú đối chiếu cuối ngày: chuyện gì đã xảy ra?' });
      note.value = h.note;
      const saved = el('span', { class: 'saved', 'aria-live': 'polite' });
      note.addEventListener('input', () => { h.note = note.value; TQ.save(); saved.textContent = 'Đã lưu ✓'; });
      return el('article', { class: 'panel entry' },
        el('p', { class: 'sub' }, `${new Date(h.ts).toLocaleString('vi-VN', { dateStyle: 'short', timeStyle: 'short' })} · ${TYPE[h.type]}`),
        h.question ? el('p', { class: 'question' }, `“${h.question}”`) : null,
        el('p', {}, el('b', {}, h.summary)),
        h.quote ? el('p', { class: 'sub' }, h.quote) : null,
        note, saved);
    });

    root.replaceChildren(el('h2', {}, 'Nhật ký'),
      el('p', { class: 'note' }, `Chuỗi hiện tại ${TQ.state.visits.streak} ngày, dài nhất ${TQ.state.visits.best} ngày. Dữ liệu chỉ nằm trên máy này, nhớ sao lưu thỉnh thoảng.`),
      el('div', { class: 'row' },
        el('button', { type: 'button', class: 'btn', onclick: backup }, 'Sao lưu'),
        el('button', { type: 'button', class: 'btn', onclick: () => file.click() }, 'Khôi phục'), file),
      history.length ? el('div', {}, entries) : el('p', { class: 'note' }, 'Chưa có lần xem nào. Rút một lá để bắt đầu.'),
      history.length > journalLimit
        ? el('button', { type: 'button', class: 'btn', onclick: () => { journalLimit += 30; TQ.renderJournal(root); } }, 'Xem thêm')
        : null);
  };
})();
