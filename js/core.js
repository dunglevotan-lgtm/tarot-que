'use strict';
/* Tiện ích chung, dữ liệu, lưu trữ (localStorage) và giao diện tuần. */
const TQ = {};

TQ.el = function (tag, attrs, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs || {})) {
    if (value === null || value === undefined || value === false) continue;
    if (key === 'class') node.className = value;
    else if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else node.setAttribute(key, value === true ? '' : value);
  }
  for (const child of children.flat()) {
    if (child === null || child === undefined || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
};

/* Thay nội dung của một phần tử, bỏ qua null/false (replaceChildren sẽ in chữ "null"). */
TQ.mount = (root, ...nodes) => root.replaceChildren(...nodes.flat().filter(Boolean));

/* ---------- Ngày, tuần, ngẫu nhiên ---------- */
TQ.pad = (n) => String(n).padStart(2, '0');
TQ.dateKey = (d = new Date()) => `${d.getFullYear()}-${TQ.pad(d.getMonth() + 1)}-${TQ.pad(d.getDate())}`;
TQ.viDate = (key) => key.split('-').reverse().join('/');

/* Số tuần ISO theo giờ máy: đổi lúc 0h thứ Hai. */
TQ.isoWeek = function (date = new Date()) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  d.setUTCDate(d.getUTCDate() + 4 - (d.getUTCDay() || 7));
  return Math.ceil(((d - Date.UTC(d.getUTCFullYear(), 0, 1)) / 86400000 + 1) / 7);
};

TQ.randInt = function (max) {
  const buf = new Uint32Array(1);
  const limit = Math.floor(0x100000000 / max) * max;
  do { crypto.getRandomValues(buf); } while (buf[0] >= limit);
  return buf[0] % max;
};

TQ.shuffle = function (list) {
  const a = list.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = TQ.randInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/* Băm chuỗi: cùng ngày + cùng lá/quẻ luôn ra cùng màu, số, giờ. */
TQ.hash = function (text) {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.codePointAt(0), 16777619) >>> 0;
  return h;
};

/* ---------- Lưu trữ ---------- */
TQ.STORE_KEY = 'tarot_que_v1';
TQ.emptyState = () => ({ daily: {}, seen: {}, visits: { last: '', streak: 0, best: 0 }, history: [], useOriginal: false, fx: true });

TQ.loadState = function () {
  try {
    return Object.assign(TQ.emptyState(), JSON.parse(localStorage.getItem(TQ.STORE_KEY)) || {});
  } catch (err) {
    return TQ.emptyState();
  }
};
TQ.state = TQ.loadState();

TQ.save = function () {
  try {
    localStorage.setItem(TQ.STORE_KEY, JSON.stringify(TQ.state));
  } catch (err) {
    TQ.toast('Trình duyệt không cho lưu dữ liệu (chế độ ẩn danh hoặc đầy bộ nhớ).');
  }
};

TQ.touchVisit = function () {
  const today = TQ.dateKey();
  const visits = TQ.state.visits;
  if (visits.last === today) return;
  const y = new Date();
  y.setDate(y.getDate() - 1);
  visits.streak = visits.last === TQ.dateKey(y) ? visits.streak + 1 : 1;
  visits.best = Math.max(visits.best || 0, visits.streak);
  visits.last = today;
  TQ.save();
};

TQ.markSeen = function (key) {
  TQ.state.seen[key] = TQ.dateKey();
  TQ.save();
};

TQ.addHistory = function (type, question, summary, quote) {
  TQ.state.history.unshift({
    id: `${Date.now().toString(36)}-${TQ.randInt(1e6).toString(36)}`,
    ts: Date.now(), type, question: question || '', summary, quote: quote || '', note: '',
  });
  TQ.save();
};

/* ---------- Thông báo ---------- */
let toastTimer;
TQ.toast = function (message) {
  const box = document.getElementById('toast');
  box.textContent = message;
  box.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { box.hidden = true; }, 3200);
};

TQ.openModal = function (...nodes) {
  const modal = document.getElementById('modal');
  document.getElementById('modal-body').replaceChildren(...nodes);
  if (!modal.open) {
    modal.showModal();
    history.pushState({ modal: true }, ''); // để nút Back của điện thoại đóng hộp thay vì thoát web
  }
  modal.scrollTop = 0;
};

TQ.initModal = function () {
  const modal = document.getElementById('modal');
  modal.querySelector('.close').addEventListener('click', () => modal.close());
  modal.addEventListener('click', (e) => { if (e.target === modal) modal.close(); }); // chạm ra ngoài
  modal.addEventListener('close', () => { if (history.state && history.state.modal) history.back(); });
  window.addEventListener('popstate', () => { if (modal.open) modal.close(); });
};

/* ---------- Dữ liệu ---------- */
TQ.loadData = async function () {
  const get = async (name) => {
    const res = await fetch(`data/${name}`, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`${name}: ${res.status}`);
    return res.json();
  };
  const [tarot, iching, themes] = await Promise.all(
    ['tarot-78.json', 'iching-64.json', 'themes.json'].map(get));
  TQ.cards = tarot.cards;
  TQ.cardMap = new Map(TQ.cards.map((c) => [c.id, c]));
  TQ.hexes = iching.hexagrams;
  TQ.hexByLines = new Map(TQ.hexes.map((h) => [h.lines.join(''), h]));
  TQ.themes = themes.themes;
};

/* ---------- Giao diện tuần ---------- */
TQ.weekTheme = () => TQ.themes[(TQ.isoWeek() - 1) % TQ.themes.length];

TQ.applyTheme = function () {
  const weekly = TQ.weekTheme();
  const original = TQ.themes[0];
  const overridden = TQ.state.useOriginal && weekly !== original;
  TQ.theme = overridden ? original : weekly;
  const root = document.documentElement;
  root.dataset.theme = TQ.theme.id;
  for (const [key, value] of Object.entries(TQ.theme.vars)) root.style.setProperty(key, value);
  // Thanh trình duyệt, bàn phím và danh sách chọn theo đúng tông sáng/tối
  const [r, g, b] = TQ.theme.vars['--bg'].match(/[0-9a-f]{2}/gi).map((x) => parseInt(x, 16));
  root.style.colorScheme = (r * 299 + g * 587 + b * 114) / 1000 > 128 ? 'light' : 'dark';
  document.querySelector('meta[name="theme-color"]').content = TQ.theme.vars['--bg2'];
  document.getElementById('theme-name').textContent = weekly.label;
  document.getElementById('theme-sub').textContent =
    `Kinh Dịch: ${weekly.ichingLabel}` + (overridden ? ' · đang xem bộ gốc' : '');
  const toggle = document.getElementById('theme-toggle');
  toggle.hidden = weekly === original;
  toggle.textContent = overridden ? 'Theo chủ đề tuần' : 'Dùng bộ gốc';
  TQ.applyWorld(TQ.theme);
  TQ.fx.setWorld(TQ.theme.fx);
};
