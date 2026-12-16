'use strict';
/* Kinh Dịch: gieo 3 đồng xu 6 lần, hoặc lập nhanh theo giờ / 2 con số. */

(function () {
  const el = TQ.el;
  const TRIGRAM_BY_NUMBER = ['111', '110', '101', '100', '011', '010', '001', '000']; // Tiên Thiên 1..8
  const TRIGRAM_NAMES = ['Càn', 'Đoài', 'Ly', 'Chấn', 'Tốn', 'Khảm', 'Cấn', 'Khôn'];
  const BRANCHES = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
  const LINE_NAME = { 6: 'âm động', 7: 'dương', 8: 'âm', 9: 'dương động' };
  const mod = (n, m) => (n % m === 0 ? m : n % m); // dư 0 tính là m

  /* Ngửa = 3, sấp = 2. */
  TQ.tossLine = function () {
    const coins = [0, 1, 2].map(() => 2 + TQ.randInt(2));
    return { coins, sum: coins[0] + coins[1] + coins[2] };
  };

  /* values: 6 số 6/7/8/9 từ dưới lên. */
  TQ.castFromValues = function (values) {
    const lines = values.map((v) => v % 2);
    const moving = values.flatMap((v, i) => (v === 6 || v === 9 ? [i] : []));
    const find = (l) => TQ.hexByLines.get(l.join(''));
    return {
      values,
      moving,
      primary: find(lines),
      mutual: find([lines[1], lines[2], lines[3], lines[2], lines[3], lines[4]]),
      changed: moving.length ? find(lines.map((bit, i) => (moving.includes(i) ? 1 - bit : bit))) : null,
    };
  };

  /* Quẻ nhanh: ngoại quái, nội quái (1..8) và một hào động (1..6). */
  function castFromNumbers(upper, lower, line) {
    const lines = (TRIGRAM_BY_NUMBER[lower - 1] + TRIGRAM_BY_NUMBER[upper - 1]).split('').map(Number);
    return TQ.castFromValues(lines.map((bit, i) => (i === line - 1 ? (bit ? 9 : 6) : (bit ? 7 : 8))));
  }

  /* Mai Hoa Dịch Số theo âm lịch (lịch Trung Hoa của trình duyệt), lỗi thì dùng dương lịch. */
  function timeNumbers(now) {
    let year = now.getFullYear();
    let month = now.getMonth() + 1;
    let day = now.getDate();
    let calendar = 'dương lịch';
    try {
      const parts = new Intl.DateTimeFormat('en-u-ca-chinese', { year: 'numeric', month: 'numeric', day: 'numeric' })
        .formatToParts(now);
      const get = (type) => parseInt((parts.find((p) => p.type === type) || {}).value, 10);
      const [y, m, d] = [get('relatedYear'), get('month'), get('day')];
      if (y && m && d) {
        [year, month, day, calendar] = [y, m, d, 'âm lịch'];
      }
    } catch (err) { /* giữ dương lịch */ }
    const yearBranch = ((year - 4) % 12) + 1;
    const hourBranch = (Math.floor((now.getHours() + 1) / 2) % 12) + 1;
    const base = yearBranch + month + day;
    return {
      upper: mod(base, 8),
      lower: mod(base + hourBranch, 8),
      line: mod(base + hourBranch, 6),
      text: `Ngày ${day} tháng ${month} ${calendar}, năm ${BRANCHES[yearBranch - 1]}, giờ ${BRANCHES[hourBranch - 1]}`,
    };
  }

  function board(cast) {
    const column = (title, hex, moving) => el('div', { class: 'hex-col' },
      el('small', {}, title), TQ.hexFigure(hex.lines, moving), el('b', {}, `${hex.id}. ${hex.name}`), el('span', { class: 'han', lang: 'zh' }, hex.han));
    return el('div', { class: 'board drop-in' },
      column('Quẻ Chủ', cast.primary, cast.moving),
      column('Quẻ Hỗ', cast.mutual, []),
      cast.changed ? column('Quẻ Biến', cast.changed, []) : null);
  }

  TQ.renderIching = function (root) {
    const question = el('input', { type: 'text', maxlength: 200, id: 'ic-q', placeholder: 'Việc bạn đang cân nhắc (không bắt buộc)' });
    const work = el('div', {});
    const out = el('div', {});
    const modes = [['coin', 'Gieo 3 đồng xu'], ['quick', 'Lập quẻ nhanh']];
    const switcher = el('div', { class: 'seg', role: 'group', 'aria-label': 'Cách lập quẻ' }, modes.map(([id, label]) =>
      el('button', { type: 'button', class: 'btn', 'data-mode': id, onclick: () => setMode(id) }, label)));

    function finish(cast, method) {
      const q = question.value.trim();
      const result = {
        date: TQ.dateKey(), question: q, method, cast,
        headline: cast.changed ? `${cast.primary.name} → ${cast.changed.name}` : cast.primary.name,
        quote: cast.primary.quote,
      };
      [cast.primary, cast.mutual, cast.changed].forEach((h, i) => { if (h && i !== 1) TQ.markSeen(`h:${h.id}`); });
      TQ.addHistory('iching', q,
        `Chủ: ${cast.primary.name} · Hỗ: ${cast.mutual.name}` + (cast.changed ? ` · Biến: ${cast.changed.name}` : '')
        + (cast.moving.length ? ` · Hào động ${cast.moving.map((i) => i + 1).join(', ')}` : ''),
        result.quote);
      out.replaceChildren(board(cast), TQ.ichingResult(result),
        el('div', { class: 'row' },
          el('button', { type: 'button', class: 'btn', onclick: () => TQ.renderIching(root) }, TQ.icon('again'), 'Lập quẻ khác')));
      out.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const r = out.firstChild.getBoundingClientRect();
      TQ.burst(r.left + r.width / 2, Math.max(120, Math.min(r.top + 80, innerHeight / 2)));
    }

    function coinMode() {
      const values = [];
      const coins = el('div', { class: 'coins' }, [0, 1, 2].map(() => el('span', { class: 'coin' }, '?')));
      const list = el('div', { class: 'casting' });
      const label = el('span', {}, 'Gieo hào 1 (dưới cùng)');
      const button = el('button', { type: 'button', class: 'btn primary cast-btn' }, TQ.icon('coin'), label);

      button.addEventListener('click', () => {
        button.disabled = true;
        const toss = TQ.tossLine();
        [...coins.children].forEach((c) => { c.classList.remove('spin'); void c.offsetWidth; c.classList.add('spin'); });
        setTimeout(() => {
          toss.coins.forEach((value, i) => {
            coins.children[i].textContent = value === 3 ? '陽' : '陰';
            coins.children[i].title = value === 3 ? 'Ngửa (3)' : 'Sấp (2)';
          });
          values.push(toss.sum);
          const moving = toss.sum === 6 || toss.sum === 9;
          list.prepend(el('div', { class: 'cast-line drop-in' },
            el('small', {}, `Hào ${values.length}: ${LINE_NAME[toss.sum]}`),
            TQ.hexFigure([toss.sum % 2], moving ? [0] : [])));
          if (values.length < 6) {
            label.textContent = `Gieo hào ${values.length + 1}`;
            button.disabled = false;
          } else {
            button.hidden = true;
            switcher.hidden = true;
            finish(TQ.castFromValues(values), 'Gieo 3 đồng xu 6 lần');
          }
        }, 750);
      });

      work.replaceChildren(
        el('p', { class: 'note' }, 'Giữ việc cần hỏi trong đầu và gieo 6 lần, quẻ hiện dần từ dưới lên.'),
        coins, el('div', { class: 'board' }, list), button);
    }

    function quickMode() {
      const info = el('p', { class: 'note' });
      const a = el('input', { type: 'number', min: 1, max: 999999, inputmode: 'numeric', placeholder: 'Số thứ nhất', 'aria-label': 'Số thứ nhất' });
      const b = el('input', { type: 'number', min: 1, max: 999999, inputmode: 'numeric', placeholder: 'Số thứ hai', 'aria-label': 'Số thứ hai' });
      const error = el('p', { class: 'error', role: 'alert' });

      const byTime = () => {
        const n = timeNumbers(new Date());
        info.textContent = `${n.text}. Ngoại quái ${TRIGRAM_NAMES[n.upper - 1]}, nội quái ${TRIGRAM_NAMES[n.lower - 1]}, hào ${n.line} động.`;
        finish(castFromNumbers(n.upper, n.lower, n.line), `Lập quẻ theo thời gian (${n.text})`);
      };
      const byNumbers = () => {
        const x = Number(a.value);
        const y = Number(b.value);
        if (![x, y].every((v) => Number.isInteger(v) && v >= 1 && v <= 999999)) {
          error.textContent = 'Nhập hai số nguyên dương (tối đa 6 chữ số).';
          return;
        }
        error.textContent = '';
        info.textContent = `Ngoại quái ${TRIGRAM_NAMES[mod(x, 8) - 1]}, nội quái ${TRIGRAM_NAMES[mod(y, 8) - 1]}, hào ${mod(x + y, 6)} động.`;
        finish(castFromNumbers(mod(x, 8), mod(y, 8), mod(x + y, 6)), `Lập quẻ theo hai số ${x} và ${y}`);
      };

      work.replaceChildren(el('div', { class: 'panel ornate' },
        el('button', { type: 'button', class: 'btn primary', onclick: byTime }, TQ.icon('clock'), 'Lập quẻ theo giờ hiện tại'),
        el('p', { class: 'note' }, 'hoặc nghĩ đến việc cần hỏi rồi nhập hai số bất kỳ:'),
        el('div', { class: 'row' }, a, b), error,
        el('button', { type: 'button', class: 'btn', onclick: byNumbers }, 'Lập quẻ theo hai số'),
        info));
    }

    function setMode(id) {
      [...switcher.children].forEach((btn) => btn.classList.toggle('active', btn.dataset.mode === id));
      out.replaceChildren();
      if (id === 'coin') coinMode();
      else quickMode();
    }

    root.replaceChildren(
      TQ.titleBlock('Kinh Dịch', 'Gieo quẻ để nhìn một tình huống từ ba góc: hiện tại, diễn biến ngầm và xu hướng.'),
      el('label', { for: 'ic-q' }, 'Câu hỏi'), question, switcher, work, out);
    setMode('coin');
  };
})();
