'use strict';
/* Họa tiết SVG cho từng "thế giới" (giao diện tuần). Sinh ra lúc chạy, đặt vào biến CSS,
   nên thêm giao diện mới chỉ cần thêm một khối trong TQ.WORLDS. */

(function () {
  const NS = 'xmlns="http://www.w3.org/2000/svg"';
  const url = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
  const star4 = (cx, cy, r) => `M${cx} ${cy - r}L${cx + r * 0.28} ${cy - r * 0.28}L${cx + r} ${cy}L${cx + r * 0.28} ${cy + r * 0.28}L${cx} ${cy + r}L${cx - r * 0.28} ${cy + r * 0.28}L${cx - r} ${cy}L${cx - r * 0.28} ${cy - r * 0.28}Z`;

  /* Mỗi thế giới: nền, họa tiết lưng bài, biểu tượng lưng bài, ô trang trí góc, đường kẻ phân cách. */
  TQ.WORLDS = {
    rws: {
      bg: (c) => `<svg ${NS} width="360" height="360"><g fill="${c.frame}">${[
        [30, 40, 1.2, .5], [120, 90, 1.6, .7], [220, 30, 1, .4], [310, 120, 1.4, .6], [60, 200, 1, .4], [170, 170, 1.8, .8],
        [260, 240, 1.2, .5], [340, 300, 1.6, .6], [90, 320, 1.2, .5], [200, 330, 1, .4], [20, 130, 1, .3], [300, 20, 1.2, .5]]
        .map(([x, y, r, o]) => `<circle cx="${x}" cy="${y}" r="${r}" opacity="${o}"/>`).join('')}
        <path d="${star4(120, 90, 6)}${star4(260, 240, 5)}${star4(60, 200, 4)}" opacity=".6"/></g>
        <path d="M120 90L170 170L260 240M170 170L220 30" stroke="${c.frame}" stroke-width=".6" fill="none" opacity=".18"/></svg>`,
      back: (c) => `<svg ${NS} width="22" height="22"><path d="${star4(11, 11, 4.500)}" fill="${c.frame}" opacity=".55"/><circle cx="0" cy="0" r="1" fill="${c.frame}" opacity=".5"/><circle cx="22" cy="22" r="1" fill="${c.frame}" opacity=".5"/><circle cx="22" cy="0" r="1" fill="${c.frame}" opacity=".5"/><circle cx="0" cy="22" r="1" fill="${c.frame}" opacity=".5"/></svg>`,
      emblem: (c) => `<svg ${NS} width="64" height="64" fill="none" stroke="${c.frame}" stroke-width="1.6"><circle cx="32" cy="32" r="26"/><circle cx="32" cy="32" r="20" opacity=".5"/><path d="M40 20a14 14 0 1 0 0 24 11 11 0 0 1 0-24z" fill="${c.frame}" stroke="none"/><path d="${star4(44, 24, 5)}" fill="${c.frame}" stroke="none"/></svg>`,
      mark: (c) => `<circle cx="11" cy="11" r="2.500" fill="${c.frame}"/>`,
      divider: (c) => `<path d="${star4(120, 12, 7)}" fill="${c.frame}"/><circle cx="100" cy="12" r="1.800" fill="${c.frame}"/><circle cx="140" cy="12" r="1.800" fill="${c.frame}"/>`,
    },
    marseille: {
      bg: () => `<svg ${NS} width="240" height="240"><filter id="n"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .42  0 0 0 0 .3  0 0 0 0 .15  0 0 0 .13 0"/></filter><rect width="100%" height="100%" filter="url(#n)"/></svg>`,
      back: (c) => `<svg ${NS} width="16" height="16"><path d="M8 0L16 8L8 16L0 8Z" fill="none" stroke="${c.frame}" stroke-width=".8" opacity=".55"/><circle cx="8" cy="8" r="1.300" fill="${c.frame}" opacity=".7"/></svg>`,
      emblem: (c) => `<svg ${NS} width="64" height="64" fill="${c.frame}"><path d="M32 6c3 7 9 10 9 18 0 4-3 7-6 8 4 0 8-3 11-7 0 9-5 15-14 17v8h-4v-8c-9-2-14-8-14-17 3 4 7 7 11 7-3-1-6-4-6-8 0-8 6-11 9-18z" opacity=".92"/><rect x="22" y="47" width="20" height="3" rx="1.500"/><rect x="26" y="52" width="12" height="3" rx="1.500"/></svg>`,
      mark: (c) => `<rect x="8" y="8" width="6" height="6" transform="rotate(45 11 11)" fill="${c.frame}"/>`,
      divider: (c) => `<rect x="115" y="7" width="10" height="10" transform="rotate(45 120 12)" fill="none" stroke="${c.frame}" stroke-width="1.400"/><circle cx="120" cy="12" r="2" fill="${c.frame}"/><circle cx="100" cy="12" r="1.500" fill="${c.frame}"/><circle cx="140" cy="12" r="1.500" fill="${c.frame}"/>`,
    },
    wirth: {
      bg: (c) => `<svg ${NS} width="200" height="200" fill="none" stroke="${c.frame}" stroke-width=".7" opacity=".16"><circle cx="100" cy="100" r="50"/><circle cx="150" cy="100" r="50"/><circle cx="50" cy="100" r="50"/><circle cx="125" cy="143" r="50"/><circle cx="75" cy="143" r="50"/><circle cx="125" cy="57" r="50"/><circle cx="75" cy="57" r="50"/></svg>`,
      back: (c) => `<svg ${NS} width="22" height="22" fill="none" stroke="${c.frame}" stroke-width=".8" opacity=".6"><circle cx="11" cy="11" r="9"/><circle cx="11" cy="11" r="4.500"/><circle cx="11" cy="11" r="1" fill="${c.frame}"/></svg>`,
      emblem: (c) => `<svg ${NS} width="64" height="64" fill="none" stroke="${c.frame}" stroke-width="1.600"><circle cx="32" cy="32" r="26"/><circle cx="32" cy="32" r="3.500" fill="${c.frame}"/><path d="M32 6v10M32 48v10M6 32h10M48 32h10" /><path d="M32 14l13 22H19z" opacity=".7"/></svg>`,
      mark: (c) => `<circle cx="11" cy="11" r="3.500" fill="none" stroke="${c.frame}" stroke-width="1.400"/><circle cx="11" cy="11" r="1" fill="${c.frame}"/>`,
      divider: (c) => `<circle cx="120" cy="12" r="6" fill="none" stroke="${c.frame}" stroke-width="1.300"/><circle cx="120" cy="12" r="1.800" fill="${c.frame}"/><circle cx="102" cy="12" r="2.800" fill="none" stroke="${c.frame}" stroke-width="1.100"/><circle cx="138" cy="12" r="2.800" fill="none" stroke="${c.frame}" stroke-width="1.100"/>`,
    },
    solabusca: {
      bg: (c) => `<svg ${NS} width="160" height="160" stroke="${c.frame}" stroke-width=".6" opacity=".12"><path d="M0 20h160M0 60h160M0 100h160M0 140h160" /><path d="M20 0v160M60 0v160M100 0v160M140 0v160" opacity=".6"/></svg>`,
      back: (c) => `<svg ${NS} width="20" height="20" fill="none" stroke="${c.frame}" stroke-width=".9" opacity=".6"><circle cx="10" cy="5" r="3.500"/><circle cx="10" cy="15" r="3.500"/><circle cx="5" cy="10" r="3.500"/><circle cx="15" cy="10" r="3.500"/></svg>`,
      emblem: (c) => `<svg ${NS} width="64" height="64" fill="none" stroke="${c.frame}" stroke-width="1.600"><rect x="10" y="10" width="44" height="44" transform="rotate(45 32 32)"/><circle cx="32" cy="32" r="14"/><path d="M32 22v20M22 32h20" opacity=".7"/></svg>`,
      mark: (c) => `<rect x="8" y="8" width="6" height="6" transform="rotate(45 11 11)" fill="none" stroke="${c.frame}" stroke-width="1.300"/>`,
      divider: (c) => `<path d="M120 5l7 7-7 7-7-7z" fill="none" stroke="${c.frame}" stroke-width="1.300"/><circle cx="120" cy="12" r="1.600" fill="${c.frame}"/><path d="M100 12h6M134 12h6" stroke="${c.frame}" stroke-width="1.300"/>`,
    },
  };

  /* Đường kẻ phân cách: hai vạch mờ dần ra hai đầu + ô trang trí ở giữa. */
  const divider = (w, c) => `<svg ${NS} width="240" height="24" viewBox="0 0 240 24">
    <defs><linearGradient id="l" x1="0" x2="1"><stop offset="0" stop-color="${c.frame}" stop-opacity="0"/><stop offset="1" stop-color="${c.frame}" stop-opacity=".9"/></linearGradient>
    <linearGradient id="r" x1="1" x2="0"><stop offset="0" stop-color="${c.frame}" stop-opacity="0"/><stop offset="1" stop-color="${c.frame}" stop-opacity=".9"/></linearGradient></defs>
    <rect x="8" y="11.200" width="84" height="1.200" fill="url(#l)"/><rect x="148" y="11.200" width="84" height="1.200" fill="url(#r)"/>${w.divider(c)}</svg>`;

  /* Ô trang trí 4 góc: đường cong + ký hiệu riêng của thế giới. flip = [x, y]. */
  const corner = (w, c, fx, fy) => `<svg ${NS} width="28" height="28" viewBox="0 0 28 28"><g transform="translate(${fx < 0 ? 28 : 0} ${fy < 0 ? 28 : 0}) scale(${fx} ${fy})"><path d="M2 26V11Q2 2 11 2H26" fill="none" stroke="${c.frame}" stroke-width="1.400" opacity=".8"/><g transform="translate(-3 -3)" opacity=".9">${w.mark(c)}</g></g></svg>`;

  /* Gọi khi đổi giao diện: đặt họa tiết vào biến CSS của :root. */
  TQ.applyWorld = function (theme) {
    const w = TQ.WORLDS[theme.id] || TQ.WORLDS.rws;
    const c = { frame: theme.vars['--frame'] };
    const root = document.documentElement.style;
    root.setProperty('--bg-art', url(w.bg(c)));
    root.setProperty('--back-art', url(w.back(c)));
    root.setProperty('--emblem', url(w.emblem(c)));
    root.setProperty('--divider', url(divider(w, c)));
    root.setProperty('--corner-tl', url(corner(w, c, 1, 1)));
    root.setProperty('--corner-tr', url(corner(w, c, -1, 1)));
    root.setProperty('--corner-bl', url(corner(w, c, 1, -1)));
    root.setProperty('--corner-br', url(corner(w, c, -1, -1)));
  };
})();
