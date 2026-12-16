'use strict';
/* Khung kết quả: Chỉ số hôm nay, luận giải chi tiết, nút ảnh Story và Copy Prompt. */

(function () {
  const el = TQ.el;
  const COLORS = [
    ['Đỏ son', '#c0392b'], ['Cam đất', '#d0713a'], ['Vàng nghệ', '#e0a526'], ['Xanh ngọc', '#1f9e89'],
    ['Xanh lá non', '#7cb342'], ['Xanh lam', '#2f6db5'], ['Xanh chàm', '#34447a'], ['Tím than', '#5b3a78'],
    ['Hồng phấn', '#e39bab'], ['Trắng ngà', '#f2ecdc'], ['Nâu gỗ', '#7b5233'], ['Xám khói', '#8b8f96'],
  ];
  const HOURS = ['07h–09h', '09h–11h', '11h–13h', '13h–15h', '15h–17h', '17h–19h', '19h–21h', '21h–23h'];
  const AREAS = [['Công việc', 'briefcase'], ['Tài lộc', 'coin'], ['Tình cảm', 'heart'], ['Tinh thần', 'lotus']];

  TQ.VERDICT = { yes: 'CÓ', no: 'KHÔNG', wait: 'KHOAN VỘI' };

  /* Tiêu đề mỗi màn hình: chữ lớn + đường kẻ trang trí. */
  TQ.titleBlock = (title, sub) => el('div', { class: 'title-block' },
    el('h2', {}, title), sub ? el('p', {}, sub) : null, el('div', { class: 'divider', 'aria-hidden': 'true' }));

  /* Các bước nghi thức: đang ở bước nào (0-based). */
  TQ.steps = (labels, active) => el('ol', { class: 'steps', 'aria-label': 'Các bước' }, labels.map((text, i) =>
    el('li', { class: `step ${i === active ? 'on' : ''} ${i < active ? 'done' : ''}`, 'aria-current': i === active ? 'step' : null },
      el('b', {}, i < active ? '✓' : String(i + 1)), el('span', {}, text))));

  TQ.averageScores = (readings) => AREAS.map((_, i) =>
    Math.round(readings.reduce((sum, r) => sum + r.scores[i], 0) / readings.length));

  TQ.indices = function (scores, seed, action) {
    const h = (salt) => TQ.hash(`${seed}|${salt}`);
    const color = COLORS[h('color') % COLORS.length];
    const swatch = el('span', { class: 'swatch', style: `background:${color[1]};color:${color[1]}` });
    return el('div', { class: 'panel indices ornate' },
      el('h3', {}, 'Chỉ số hôm nay'),
      el('div', { class: 'meters' }, AREAS.map(([name, icon], i) => el('div', { class: 'meter' },
        el('span', { class: 'ic' }, TQ.icon(icon)),
        el('span', {}, name),
        el('span', { class: 'stars', role: 'img', 'aria-label': `${scores[i]} trên 5 sao` },
          [0, 1, 2, 3, 4].map((k) => {
            const star = TQ.icon('star', k < scores[i] ? 'on' : 'off');
            star.style.setProperty('--k', k);
            return star;
          }))))),
      el('div', { class: 'lucky' },
        el('div', { class: 'lucky-item' }, el('small', {}, 'Màu may mắn'), swatch, el('b', {}, color[0])),
        el('div', { class: 'lucky-item' }, el('small', {}, 'Con số'), el('span', { class: 'big' }, String(h('number') % 99 + 1))),
        el('div', { class: 'lucky-item' }, el('small', {}, 'Giờ thuận'), TQ.icon('clock'), el('b', {}, HOURS[h('hour') % HOURS.length]))),
      el('p', { class: 'callout' }, TQ.icon('leaf'), el('span', {}, el('b', {}, 'Việc nhỏ nên làm hôm nay'), action)));
  };

  TQ.keywords = (list) => el('div', { class: 'chips' }, list.map((k) => el('span', {}, k)));

  TQ.readingSections = function (r) {
    const block = (icon, title, body, cls = '') => el('div', { class: `block ${cls}` },
      el('h4', {}, TQ.icon(icon), title), typeof body === 'string' ? el('p', {}, body) : body);
    return el('div', { class: 'reading' },
      block('tag', 'Từ khóa', TQ.keywords(r.keywords)),
      block('quote', 'Thông điệp chính', r.message, 'lead'),
      block('briefcase', 'Công việc', r.work),
      block('coin', 'Tài chính', r.money),
      block('heart', 'Tình cảm', r.love),
      el('div', { class: 'do-dont' },
        block('check', 'Nên làm', r.do, 'do'),
        block('cross', 'Nên tránh', r.avoid, 'avoid')));
  };

  /* ---------- Copy Prompt ---------- */
  TQ.buildPrompt = function (result) {
    const lines = [
      'Bạn là người luận Tarot và Kinh Dịch nhiều kinh nghiệm: nói thực tế, rõ ràng, không hù dọa, không phán chắc.',
      '',
      `Ngày xem: ${TQ.viDate(result.date)}`,
      `Câu hỏi của tôi: ${result.question || '(không đặt câu hỏi cụ thể, xem năng lượng chung)'}`,
      `Cách xem: ${result.method}`,
      'Kết quả:',
    ];
    if (result.cards) {
      for (const item of result.cards) {
        const r = TQ.readingOf(item);
        lines.push(`- ${item.label}: ${item.card.name} (${item.card.nameVi}), ${item.reversed ? 'NGƯỢC' : 'xuôi'}. Từ khóa: ${r.keywords.join(', ')}.`);
      }
    } else {
      const { primary, mutual, changed, moving, values } = result.cast;
      const name = (h) => `Quẻ số ${h.id} ${h.name} (${h.han})`;
      lines.push(`- 6 hào từ dưới lên: ${values.map((v) => ({ 6: 'âm động', 7: 'dương', 8: 'âm', 9: 'dương động' }[v])).join(', ')}.`);
      lines.push(`- Quẻ Chủ: ${name(primary)}`);
      lines.push(`- Quẻ Hỗ: ${name(mutual)}`);
      lines.push(changed ? `- Quẻ Biến: ${name(changed)}` : '- Quẻ Biến: không có (quẻ tĩnh)');
      lines.push(`- Hào động: ${moving.length ? moving.map((i) => i + 1).join(', ') : 'không'}`);
    }
    if (result.verdict) lines.push(`- Trả lời nhanh của web: ${result.verdict}`);
    lines.push('',
      'Hãy luận sâu cho tôi:',
      '1. Kết quả này liên hệ thế nào với đúng câu hỏi của tôi.',
      '2. Mặt thuận, mặt cản và điều tôi có thể đang bỏ sót.',
      '3. Ba việc cụ thể nên làm trong 7 ngày tới.',
      '4. Dấu hiệu nào cho thấy tôi nên đổi hướng.',
      'Nếu thiếu bối cảnh, hãy hỏi lại tôi tối đa 3 câu trước khi luận.');
    return lines.join('\n');
  };

  TQ.copy = async function (text) {
    try {
      await navigator.clipboard.writeText(text);
    } catch (err) {
      const area = el('textarea', {});
      area.value = text;
      document.body.append(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      if (!ok) {
        TQ.openModal(el('h3', {}, 'Hãy chọn và sao chép đoạn dưới đây'), el('pre', {}, text));
        return;
      }
    }
    TQ.toast('Đã copy. Dán sang trợ lý AI bạn hay dùng để luận sâu.');
  };

  TQ.readingOf = (item) => item.card[item.reversed ? 'reversed' : 'upright'];

  TQ.actionButtons = (result) => el('div', { class: 'row actions' },
    el('button', { type: 'button', class: 'btn primary', onclick: () => TQ.showStory(result) },
      TQ.icon('image'), 'Tải ảnh lưu niệm (Story 9:16)'),
    el('button', { type: 'button', class: 'btn', onclick: () => TQ.copy(TQ.buildPrompt(result)) },
      TQ.icon('copy'), 'Copy Prompt luận sâu'));

  /* Kết quả Tarot: chỉ số ở trên, luận từng lá ở dưới. */
  TQ.tarotResult = function (result, withActions = true) {
    const readings = result.cards.map(TQ.readingOf);
    const last = readings[readings.length - 1];
    const seed = `${result.date}|${result.cards.map((x) => x.card.id + x.reversed).join()}`;
    return el('div', { class: 'result' },
      TQ.indices(TQ.averageScores(readings), seed, last.action),
      result.cards.map((item, i) => el('article', { class: 'panel ornate' },
        el('h3', {}, `${item.label}: ${item.card.nameVi}`),
        el('p', { class: 'sub' }, `${item.card.name} · ${item.reversed ? 'Lá ngược' : 'Lá xuôi'}`),
        el('blockquote', {}, readings[i].quote),
        TQ.readingSections(readings[i]))),
      withActions ? TQ.actionButtons(result) : null);
  };

  /* Kết quả quẻ: chủ → hào động → hỗ → biến. */
  TQ.ichingResult = function (result, withActions = true) {
    const { primary, mutual, changed, moving } = result.cast;
    const brief = (title, hex, hint) => el('article', { class: 'panel ornate' },
      el('h3', {}, `${title}: ${hex.id}. ${hex.name} (${hex.han})`),
      el('p', { class: 'sub' }, hint),
      TQ.keywords(hex.keywords),
      el('p', {}, hex.message));
    return el('div', { class: 'result' },
      TQ.indices(primary.scores, `${result.date}|h${primary.id}|${moving.join('')}`, primary.action),
      el('article', { class: 'panel ornate' },
        el('h3', {}, `Quẻ Chủ: ${primary.id}. ${primary.name} (${primary.han})`),
        el('p', { class: 'sub' }, primary.image),
        el('blockquote', {}, primary.quote),
        TQ.readingSections(primary)),
      el('article', { class: 'panel ornate' },
        el('h3', {}, 'Hào động'),
        moving.length
          ? el('ul', { class: 'line-list' }, moving.map((i) =>
            el('li', {}, el('b', {}, `Hào ${i + 1}: `), primary.lineTexts[i])))
          : el('p', {}, 'Không có hào động: tình thế đang ổn định, cứ theo lời Quẻ Chủ.')),
      brief('Quẻ Hỗ', mutual, 'Diễn biến ngầm, điều đang vận động bên trong.'),
      changed ? brief('Quẻ Biến', changed, 'Xu hướng nếu mọi việc tiếp diễn.') : null,
      withActions ? TQ.actionButtons(result) : null);
  };
})();
