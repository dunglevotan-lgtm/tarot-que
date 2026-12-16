'use strict';
/* Tarot: nghi thức xào → chọn → lật; chế độ "Hôm nay", "Hỏi việc" và "Có/Không". */

(function () {
  const el = TQ.el;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const REVERSED_PERCENT = 40;
  const STEPS = ['Xào bài', 'Chọn lá', 'Lật bài'];

  const draw = (card) => ({ card, reversed: TQ.randInt(100) < REVERSED_PERCENT });

  /* Xào bài rồi để người dùng tự chọn lá. Trả về danh sách {card, reversed, label}. */
  TQ.ritual = function (stage, labels) {
    return new Promise((resolve) => {
      const pile = el('div', { class: 'pile', 'aria-hidden': 'true' }, Array.from({ length: 7 }, (_, i) => {
        const back = TQ.cardBack();
        back.style.setProperty('--i', i);
        return back;
      }));
      const button = el('button', { type: 'button', class: 'btn primary' }, TQ.icon('sparkle'), 'Xào bài');
      stage.replaceChildren(
        TQ.steps(STEPS, 0),
        el('p', { class: 'note' }, 'Hít một hơi, nghĩ về điều bạn muốn hỏi rồi xào bài.'),
        el('div', { class: 'spotlight' }, pile), button);

      button.addEventListener('click', async () => {
        button.disabled = true;
        button.lastChild.textContent = 'Đang xào…';
        pile.classList.add('shuffling');
        stage.scrollIntoView({ behavior: 'smooth', block: 'start' });
        await wait(2000);
        fan();
      });

      function fan() {
        const deck = TQ.shuffle(TQ.cards);
        const picked = [];
        const hint = el('p', { class: 'note', 'aria-live': 'polite' });
        const slots = el('div', { class: 'slots' }, labels.map((label) =>
          el('div', { class: 'slot' }, el('div', { class: 'slot-box' }), el('small', {}, label))));
        const say = () => {
          hint.textContent = `Chạm chọn lá ${picked.length + 1}/${labels.length}: ${labels[picked.length]}`;
        };
        const rows = [0, 1, 2, 3, 4, 5].map((row) => el('div', { class: 'fan-row' },
          deck.slice(row * 13, row * 13 + 13).map((card, i) => {
            const cardButton = el('button', { type: 'button', class: 'fan-card', 'aria-label': `Lá úp số ${row * 13 + i + 1}` }, TQ.cardBack());
            cardButton.style.setProperty('--r', `${(i - 6) * 1.3}deg`);
            cardButton.style.setProperty('--y', `${Math.pow(i - 6, 2) * 0.22}px`);
            cardButton.style.setProperty('--d', `${(row * 13 + i) * 6}ms`);
            cardButton.addEventListener('click', () => pick(cardButton, card));
            return cardButton;
          })));
        const fanBox = el('div', { class: 'fan' }, rows);

        function pick(node, card) {
          if (picked.length >= labels.length || node.disabled) return;
          node.disabled = true;
          node.classList.add('taken');
          slots.children[picked.length].firstChild.append(TQ.cardBack());
          const r = node.getBoundingClientRect();
          TQ.burst(r.left + r.width / 4, r.top + r.height / 2);
          picked.push(draw(card));
          if (picked.length < labels.length) say();
          else {
            hint.textContent = 'Đủ lá rồi. Đang mở bài…';
            fanBox.classList.add('closing');
            setTimeout(() => resolve(picked.map((p, i) => ({ ...p, label: labels[i] }))), 700);
          }
        }

        say();
        stage.replaceChildren(TQ.steps(STEPS, 1), hint, slots, fanBox);
        stage.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  };

  /* Bày lá và lật chậm từng lá. */
  TQ.reveal = async function (stage, items, animate) {
    const flips = items.map((item) => TQ.flipCard(item.card, item.reversed));
    const spread = el('div', { class: `spread n${items.length}` }, items.map((item, i) =>
      el('figure', {}, flips[i].node,
        el('figcaption', {}, el('b', {}, item.label), el('span', {}, item.card.nameVi + (item.reversed ? ' (ngược)' : ''))))));
    stage.replaceChildren(...[animate ? TQ.steps(STEPS, 2) : null, el('div', { class: 'spotlight' }, spread)].filter(Boolean));
    if (!animate) {
      flips.forEach((f) => f.node.classList.add('instant'));
      flips.forEach((f) => f.flip());
      spread.classList.add('named');
      return;
    }
    stage.scrollIntoView({ behavior: 'smooth', block: 'start' });
    // Mạng chậm: đợi ảnh (tối đa 4 giây) rồi mới lật, tránh lật ra khung trống
    await Promise.race([
      Promise.all([...stage.querySelectorAll('.art img')].map((img) => img.decode().catch(() => {}))),
      wait(4000),
    ]);
    for (const f of flips) {
      await wait(600);
      f.flip();
      await wait(1100);
    }
    spread.classList.add('named');
  };

  function record(type, question, items, method) {
    items.forEach((item) => TQ.markSeen(`t:${item.card.id}`));
    TQ.addHistory(type, question,
      items.map((x) => `${x.label}: ${x.card.nameVi} (${x.reversed ? 'ngược' : 'xuôi'})`).join(' · '),
      TQ.readingOf(items[items.length - 1]).quote);
    return makeResult(question, items, method, TQ.dateKey());
  }

  function makeResult(question, items, method, date) {
    const last = items[items.length - 1];
    return {
      date, question, method, cards: items,
      headline: items.length === 1
        ? `${last.card.nameVi}${last.reversed ? ' (ngược)' : ''}` : 'Quá khứ · Hiện tại · Tương lai',
      quote: TQ.readingOf(last).quote,
    };
  }

  /* ---------- Năng lượng hôm nay: khóa 1 lá/ngày ---------- */
  TQ.renderDaily = function (root) {
    const stage = el('div', { class: 'stage' });
    const out = el('div', {});
    root.dataset.date = TQ.dateKey();
    root.replaceChildren(
      TQ.titleBlock('Năng lượng hôm nay', 'Một lá bài cho cả ngày. Rút xong sẽ được giữ nguyên đến hết hôm nay.'),
      stage, out);

    const show = async (saved, animate) => {
      const items = [{ card: TQ.cardMap.get(saved.cardId), reversed: saved.reversed, label: 'Lá hôm nay' }];
      await TQ.reveal(stage, items, animate);
      out.replaceChildren(
        el('p', { class: 'note' }, 'Chạm và rê trên lá bài để nghiêng nó. Hẹn bạn ngày mai.'),
        TQ.tarotResult(makeResult('', items, 'Năng lượng hôm nay (1 lá Tarot)', TQ.dateKey())));
    };

    const stored = () => {
      const saved = TQ.state.daily[TQ.dateKey()];
      return saved && TQ.cardMap.has(saved.cardId) ? saved : null;
    };

    const existing = stored();
    if (existing) {
      show(existing, false);
      return;
    }
    TQ.ritual(stage, ['Lá hôm nay']).then(([item]) => {
      let saved = stored();
      if (!saved) {
        saved = { cardId: item.card.id, reversed: item.reversed };
        TQ.state.daily[TQ.dateKey()] = saved;
        record('daily', '', [item], 'Năng lượng hôm nay (1 lá Tarot)');
      }
      show(saved, true);
    });
  };

  /* ---------- Hỏi việc cụ thể ---------- */
  TQ.renderAsk = function (root) {
    const question = el('textarea', { rows: 3, maxlength: 300, id: 'ask-q', placeholder: 'Ví dụ: Mình có nên nhận lời mời làm việc mới trong tháng này?' });
    const spread = el('select', { id: 'ask-spread' },
      el('option', { value: '1' }, '1 lá: câu trả lời trọng tâm'),
      el('option', { value: '3' }, '3 lá: Quá khứ - Hiện tại - Tương lai'));
    const error = el('p', { class: 'error', role: 'alert' });
    const stage = el('div', { class: 'stage' });
    const out = el('div', {});

    const form = el('form', { class: 'panel ornate' },
      el('label', { for: 'ask-q' }, 'Câu hỏi của bạn (bắt buộc)'), question,
      el('label', { for: 'ask-spread' }, 'Kiểu trải bài'), spread, error,
      el('button', { type: 'submit', class: 'btn primary' }, TQ.icon('cards'), 'Bắt đầu'));

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const q = question.value.trim();
      if (q.length < 5) {
        error.textContent = 'Hãy viết câu hỏi của bạn trước khi rút bài (ít nhất 5 ký tự).';
        question.focus();
        return;
      }
      error.textContent = '';
      question.blur(); // đóng bàn phím điện thoại
      form.hidden = true;
      out.replaceChildren();
      form.after(el('p', { class: 'question' }, `“${q}”`));
      const labels = spread.value === '3' ? ['Quá khứ', 'Hiện tại', 'Tương lai'] : ['Câu trả lời'];
      TQ.ritual(stage, labels).then(async (items) => {
        const result = record('ask', q, items, `Hỏi việc cụ thể, trải ${items.length} lá Tarot`);
        await TQ.reveal(stage, items, true);
        out.replaceChildren(
          TQ.tarotResult(result),
          el('div', { class: 'row' },
            el('button', { type: 'button', class: 'btn', onclick: () => TQ.renderAsk(root) }, TQ.icon('again'), 'Hỏi câu khác')));
      });
    });

    root.replaceChildren(
      TQ.titleBlock('Hỏi việc cụ thể', 'Viết rõ điều bạn đang cân nhắc, rồi để lá bài gợi ý một góc nhìn.'),
      form, stage, out);
  };

  /* ---------- Hỏi nhanh Có / Không ---------- */
  TQ.renderYesNo = function (root) {
    const question = el('input', { type: 'text', maxlength: 150, id: 'yn-q', enterkeyhint: 'send', placeholder: 'Ví dụ: Có nên nhắn tin trước?' });
    const error = el('p', { class: 'error', role: 'alert' });
    const out = el('div', {});
    const buttons = [];
    let busy = false;

    async function ask(tool) {
      if (busy) return;
      const q = question.value.trim();
      if (q.length < 3) {
        error.textContent = 'Hãy nhập câu hỏi ngắn trước đã.';
        question.focus();
        return;
      }
      error.textContent = '';
      busy = true;
      question.blur();
      buttons.forEach((b) => { b.disabled = true; });
      const stage = el('div', { class: 'stage' });
      out.replaceChildren(stage);

      let result;
      let reading;
      if (tool === 'tarot') {
        const items = [{ ...draw(TQ.cards[TQ.randInt(TQ.cards.length)]), label: 'Lá trả lời' }];
        reading = TQ.readingOf(items[0]);
        await TQ.reveal(stage, items, true);
        result = makeResult(q, items, 'Hỏi nhanh Có/Không bằng 1 lá Tarot', TQ.dateKey());
        TQ.markSeen(`t:${items[0].card.id}`);
      } else {
        const cast = TQ.castFromValues(Array.from({ length: 6 }, () => TQ.tossLine().sum));
        reading = cast.primary;
        stage.replaceChildren(el('div', { class: 'board drop-in' },
          TQ.hexFigure(cast.primary.lines, cast.moving),
          el('b', {}, `${cast.primary.id}. ${cast.primary.name}`)));
        await wait(900);
        result = {
          date: TQ.dateKey(), question: q, method: 'Hỏi nhanh Có/Không bằng 1 quẻ Kinh Dịch',
          cast, headline: `${cast.primary.id}. ${cast.primary.name}`, quote: reading.quote,
        };
        TQ.markSeen(`h:${cast.primary.id}`);
      }
      result.verdict = TQ.VERDICT[reading.yesNo];
      TQ.addHistory('yesno', q, `${result.verdict} · ${result.headline}`, result.quote);

      out.append(
        el('div', { class: `panel verdict ornate ${reading.yesNo}` },
          el('p', { class: 'question' }, `“${q}”`),
          el('div', { class: 'seal', role: 'img', 'aria-label': `Trả lời: ${result.verdict}` }, result.verdict),
          reading.reasons.map((r) => el('p', {}, r))),
        el('details', {}, el('summary', {}, 'Xem chỉ số và luận chi tiết'),
          result.cards ? TQ.tarotResult(result, false) : TQ.ichingResult(result, false)),
        TQ.actionButtons(result));
      const verdict = out.querySelector('.verdict');
      verdict.scrollIntoView({ behavior: 'smooth', block: 'center' });
      const r = verdict.getBoundingClientRect();
      TQ.burst(r.left + r.width / 2, Math.min(r.top + 110, innerHeight / 2));
      buttons.forEach((b) => { b.disabled = false; });
      busy = false;
    }

    for (const [tool, label, icon] of [['tarot', 'Rút 1 lá Tarot', 'cards'], ['iching', 'Gieo 1 quẻ nhanh', 'hexagram']]) {
      buttons.push(el('button', { type: 'button', class: 'btn primary', onclick: () => ask(tool) }, TQ.icon(icon), label));
    }
    // isComposing: bộ gõ tiếng Việt đang ghép chữ thì chưa gửi
    question.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) ask('tarot'); });

    root.replaceChildren(
      TQ.titleBlock('Có hay Không?', 'Một câu hỏi ngắn, một câu trả lời kèm hai lý do để bạn cân nhắc.'),
      el('div', { class: 'panel ornate' }, el('label', { for: 'yn-q' }, 'Câu hỏi ngắn'), question, error,
        el('div', { class: 'row' }, buttons)),
      out);
  };
})();
