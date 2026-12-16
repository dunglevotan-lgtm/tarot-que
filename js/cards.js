'use strict';
/* Vẽ lá bài: ảnh theo giao diện → ảnh RWS → khung SVG tự vẽ (không bao giờ vỡ hình). */

TQ.ROMAN = ['0', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV',
  'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI'];
TQ.SUIT = {
  wands: { symbol: '🜂', label: 'Gậy' }, cups: { symbol: '🜄', label: 'Cốc' },
  swords: { symbol: '🜁', label: 'Kiếm' }, pentacles: { symbol: '🜃', label: 'Tiền' },
};
TQ.cardMark = (card) => (card.arcana === 'major'
  ? { top: TQ.ROMAN[card.number], middle: '✶' }
  : { top: String(card.number), middle: { wands: '♣', cups: '♥', swords: '♠', pentacles: '♦' }[card.suit] });

TQ.svg = function (tag, attrs, text) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, v);
  if (text !== undefined) node.textContent = text;
  return node;
};

TQ.fallbackArt = function (card) {
  const mark = TQ.cardMark(card);
  const svg = TQ.svg('svg', { viewBox: '0 0 300 520', class: 'fallback', role: 'img' });
  const text = (y, size, value) => TQ.svg('text',
    { x: 150, y, 'font-size': size, 'text-anchor': 'middle', fill: 'var(--text)' }, value);
  svg.append(
    TQ.svg('rect', { width: 300, height: 520, fill: 'var(--panel)' }),
    TQ.svg('rect', { x: 14, y: 14, width: 272, height: 492, rx: 12, fill: 'none', stroke: 'var(--frame)', 'stroke-width': 5 }),
    TQ.svg('circle', { cx: 150, cy: 250, r: 92, fill: 'none', stroke: 'var(--frame)', 'stroke-width': 2 }),
    text(80, 40, mark.top), text(285, 100, mark.middle), text(430, 28, card.nameVi), text(466, 18, card.name));
  return svg;
};

TQ.cardSources = function (card, thumb) {
  const list = [];
  if (TQ.theme.artFolder) list.push(`${TQ.theme.artFolder}/${card.id}.jpg`);
  if (thumb) list.push(`assets/thumbs/${card.id}.jpg`);
  list.push(`assets/cards/${card.id}.jpg`);
  return list;
};

/* thumb = ảnh nhỏ, tải trễ (dùng cho thư viện để đỡ tốn dung lượng di động). */
TQ.cardFace = function (card, reversed, thumb) {
  const sources = TQ.cardSources(card, thumb);
  const img = TQ.el('img', { alt: `${card.name} (${card.nameVi})`, loading: thumb ? 'lazy' : 'eager', decoding: 'async' });
  img.addEventListener('error', () => {
    if (sources.length) img.src = sources.shift();
    else img.remove();
  });
  img.src = sources.shift();
  return TQ.el('div', { class: 'card-face' + (reversed ? ' reversed' : '') },
    TQ.el('div', { class: 'art' }, TQ.fallbackArt(card), img));
};

TQ.cardBack = () => TQ.el('div', { class: 'card-back' });

TQ.GROUPS = [['all', 'Tất cả'], ['major', 'Ẩn chính'], ['wands', 'Gậy'], ['cups', 'Cốc'], ['swords', 'Kiếm'], ['pentacles', 'Tiền']];

/* Lá bài lật 3D, có hào quang. Sau khi lật xong có thể chạm/rê để nghiêng lá bài và lóe ánh sáng. */
TQ.flipCard = function (card, reversed) {
  const face = TQ.cardFace(card, reversed);
  const node = TQ.el('div', { class: 'flip', style: 'touch-action: pan-y' },
    TQ.el('div', { class: 'aura' }), TQ.el('div', { class: 'flip-inner' }, TQ.cardBack(), face));
  let tilt = false;
  const reset = () => {
    node.style.setProperty('--rx', '0deg');
    node.style.setProperty('--ry', '0deg');
    face.style.setProperty('--sheen', 0);
  };
  node.addEventListener('pointermove', (e) => {
    if (!tilt) return;
    const r = node.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    node.style.setProperty('--ry', `${((x - 0.5) * 18).toFixed(1)}deg`);
    node.style.setProperty('--rx', `${((0.5 - y) * 14).toFixed(1)}deg`);
    face.style.setProperty('--mx', `${(x * 100).toFixed(0)}%`);
    face.style.setProperty('--my', `${(y * 100).toFixed(0)}%`);
    face.style.setProperty('--sheen', 0.75);
  });
  for (const type of ['pointerleave', 'pointerup', 'pointercancel']) node.addEventListener(type, reset);
  return {
    node,
    flip() {
      node.classList.add('is-flipped');
      setTimeout(() => { node.classList.add('settled'); tilt = true; }, 1700);
      if (node.classList.contains('instant')) return;
      setTimeout(() => {
        const r = node.getBoundingClientRect();
        TQ.burst(r.left + r.width / 2, r.top + r.height / 2);
      }, 650);
    },
  };
};

/* Ảnh cho canvas; trả null nếu không tải được. */
TQ.loadCardImage = function (card) {
  const sources = TQ.cardSources(card);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => {
      if (sources.length) img.src = sources.shift();
      else resolve(null);
    };
    img.src = sources.shift();
  });
};

/* Hình quẻ: lines từ dưới lên (1 dương, 0 âm); moving = vị trí hào động. */
TQ.hexFigure = function (lines, moving = []) {
  const box = TQ.el('div', { class: 'hex', 'aria-label': 'Hình quẻ' });
  for (let i = lines.length - 1; i >= 0; i--) {
    box.append(TQ.el('div', { class: `yao ${lines[i] ? 'yang' : 'yin'}${moving.includes(i) ? ' moving' : ''}`, style: `--n:${i}` },
      TQ.el('i'), lines[i] ? null : TQ.el('i')));
  }
  return box;
};
