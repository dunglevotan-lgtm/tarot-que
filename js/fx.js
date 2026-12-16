'use strict';
/* Hiệu ứng: nền hạt theo thế giới (canvas phía sau) và tia sáng khi lật bài (canvas phía trước).
   Tự tắt khi người dùng bật "giảm chuyển động", khi tab ẩn, hoặc khi bấm nút tắt hiệu ứng. */

(function () {
  const bgCanvas = document.getElementById('fx-bg');
  const fgCanvas = document.getElementById('fx-fg');
  const reduceQuery = matchMedia('(prefers-reduced-motion: reduce)');
  const lite = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 2
    || (navigator.connection && navigator.connection.saveData);
  const FPS = lite ? 24 : 30;
  const bg = bgCanvas.getContext('2d');
  const fg = fgCanvas.getContext('2d');

  let W = 0;
  let H = 0;
  let dpr = 1;
  let world = { type: 'stars', color: '#f3e3b0' };
  let parts = [];
  let sparks = [];
  let enabled = true;
  let raf = 0;
  let fgRaf = 0;
  let last = 0;
  let shooting = null;
  let nextShoot = 0;

  const rand = (a, b) => a + Math.random() * (b - a);
  const rgba = (hex, a) => {
    const [r, g, b] = hex.match(/[0-9a-f]{2}/gi).map((x) => parseInt(x, 16));
    return `rgba(${r},${g},${b},${a})`;
  };

  TQ.fxAllowed = () => !reduceQuery.matches;

  function seed() {
    const area = (W * H) / (dpr * dpr);
    const scale = lite ? 0.55 : 1;
    parts = [];
    if (world.type === 'stars') {
      const n = Math.min(80, Math.round(area / 9000 * scale));
      for (let i = 0; i < n; i++) parts.push({ x: rand(0, W), y: rand(0, H), r: rand(0.5, 1.7) * dpr, ph: rand(0, 6.3), sp: rand(0.6, 2) });
    } else if (world.type === 'dust') {
      const n = Math.min(60, Math.round(area / 12000 * scale));
      for (let i = 0; i < n; i++) parts.push({ x: rand(0, W), y: rand(0, H), r: rand(0.8, 2.6) * dpr, vx: rand(-4, 4) * dpr, vy: rand(-6, -1) * dpr, a: rand(0.12, 0.34), ph: rand(0, 6.3) });
    } else if (world.type === 'nodes') {
      const n = Math.min(44, Math.round(area / 15000 * scale));
      for (let i = 0; i < n; i++) parts.push({ x: rand(0, W), y: rand(0, H), vx: rand(-9, 9) * dpr, vy: rand(-9, 9) * dpr });
    } else {
      const n = Math.min(50, Math.round(area / 12000 * scale));
      for (let i = 0; i < n; i++) parts.push(ember(true));
    }
  }

  function ember(anywhere) {
    return { x: rand(0, W), y: anywhere ? rand(0, H) : H + 10, r: rand(0.8, 2.4) * dpr, vy: -rand(8, 26) * dpr, vx: rand(-6, 6) * dpr, ph: rand(0, 6.3), a: rand(0.3, 0.8) };
  }

  function resize() {
    const w = innerWidth;
    const h = innerHeight;
    const nextDpr = Math.min(devicePixelRatio || 1, 1.5);
    // Thanh địa chỉ trên điện thoại co giãn chiều cao: không gieo lại hạt vì chuyện nhỏ
    if (Math.abs(W - w * nextDpr) < 2 && Math.abs(H - h * nextDpr) < 160 * nextDpr && dpr === nextDpr) return;
    dpr = nextDpr;
    W = bgCanvas.width = fgCanvas.width = Math.round(w * dpr);
    H = bgCanvas.height = fgCanvas.height = Math.round(h * dpr);
    seed();
  }

  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (now - last < 1000 / FPS) return;
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    const t = now / 1000;
    bg.clearRect(0, 0, W, H);

    if (world.type === 'stars') {
      for (const p of parts) {
        bg.fillStyle = rgba(world.color, 0.18 + 0.7 * (0.5 + 0.5 * Math.sin(t * p.sp + p.ph)));
        bg.beginPath();
        bg.arc(p.x, p.y, p.r, 0, 6.283);
        bg.fill();
      }
      if (!shooting && t > nextShoot) {
        shooting = { x: rand(W * 0.2, W), y: rand(0, H * 0.35), life: 0 };
        nextShoot = t + rand(7, 14);
      }
      if (shooting) {
        shooting.life += dt;
        const k = shooting.life / 0.9;
        const x = shooting.x - k * 220 * dpr;
        const y = shooting.y + k * 110 * dpr;
        const g = bg.createLinearGradient(x, y, x + 70 * dpr, y - 35 * dpr);
        g.addColorStop(0, rgba(world.color, 0.9 * (1 - k)));
        g.addColorStop(1, rgba(world.color, 0));
        bg.strokeStyle = g;
        bg.lineWidth = 1.4 * dpr;
        bg.beginPath();
        bg.moveTo(x, y);
        bg.lineTo(x + 70 * dpr, y - 35 * dpr);
        bg.stroke();
        if (k >= 1) shooting = null;
      }
    } else if (world.type === 'dust') {
      for (const p of parts) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.y < -10) p.y = H + 10;
        if (p.x < -10) p.x = W + 10;
        if (p.x > W + 10) p.x = -10;
        bg.fillStyle = rgba(world.color, p.a * (0.7 + 0.3 * Math.sin(t + p.ph)));
        bg.beginPath();
        bg.arc(p.x, p.y, p.r, 0, 6.283);
        bg.fill();
      }
    } else if (world.type === 'nodes') {
      const reach = 120 * dpr;
      for (const p of parts) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        if (p.x < 0 || p.x > W) p.vx *= -1;
        if (p.y < 0 || p.y > H) p.vy *= -1;
      }
      bg.lineWidth = dpr * 0.8;
      for (let i = 0; i < parts.length; i++) {
        for (let j = i + 1; j < parts.length; j++) {
          const d = Math.hypot(parts[i].x - parts[j].x, parts[i].y - parts[j].y);
          if (d < reach) {
            bg.strokeStyle = rgba(world.color, 0.2 * (1 - d / reach));
            bg.beginPath();
            bg.moveTo(parts[i].x, parts[i].y);
            bg.lineTo(parts[j].x, parts[j].y);
            bg.stroke();
          }
        }
        bg.fillStyle = rgba(world.color, 0.55);
        bg.beginPath();
        bg.arc(parts[i].x, parts[i].y, 1.4 * dpr, 0, 6.283);
        bg.fill();
      }
    } else {
      for (let i = 0; i < parts.length; i++) {
        const p = parts[i];
        p.x += (p.vx + Math.sin(t * 1.3 + p.ph) * 6 * dpr) * dt;
        p.y += p.vy * dt;
        if (p.y < -10) parts[i] = ember(false);
        bg.fillStyle = rgba(world.color, p.a * (0.55 + 0.45 * Math.sin(t * 5 + p.ph)) * Math.min(1, p.y / (H * 0.5)));
        bg.beginPath();
        bg.arc(p.x, p.y, p.r, 0, 6.283);
        bg.fill();
      }
    }
  }

  function start() {
    if (raf || !enabled || document.hidden || reduceQuery.matches) return;
    last = 0;
    raf = requestAnimationFrame(frame);
  }

  function stop() {
    cancelAnimationFrame(raf);
    raf = 0;
    bg.clearRect(0, 0, W, H);
  }

  /* ---- Tia sáng khi lật bài ---- */
  function sparkFrame(now) {
    const dt = Math.min((now - (sparkFrame.t || now)) / 1000, 0.05);
    sparkFrame.t = now;
    fg.clearRect(0, 0, W, H);
    fg.globalCompositeOperation = 'lighter';
    sparks = sparks.filter((s) => (s.life += dt) < s.max);
    for (const s of sparks) {
      s.vy += 120 * dpr * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      const k = 1 - s.life / s.max;
      fg.fillStyle = rgba(s.color, k * 0.9);
      const r = s.size * dpr * (0.4 + k);
      fg.beginPath();
      fg.moveTo(s.x, s.y - r * 1.8);
      fg.lineTo(s.x + r * 0.45, s.y);
      fg.lineTo(s.x, s.y + r * 1.8);
      fg.lineTo(s.x - r * 0.45, s.y);
      fg.closePath();
      fg.fill();
      fg.beginPath();
      fg.arc(s.x, s.y, r * 0.5, 0, 6.283);
      fg.fill();
    }
    fg.globalCompositeOperation = 'source-over';
    if (sparks.length) fgRaf = requestAnimationFrame(sparkFrame);
    else {
      fgRaf = 0;
      sparkFrame.t = 0;
      fg.clearRect(0, 0, W, H);
    }
  }

  /* Tỏa tia sáng từ một điểm (toạ độ màn hình CSS px). */
  TQ.burst = function (x, y, color) {
    if (!enabled || reduceQuery.matches) return;
    const base = color || TQ.theme.vars['--accent'];
    const n = lite ? 16 : 34;
    for (let i = 0; i < n; i++) {
      const a = rand(0, 6.283);
      const v = rand(60, 260) * dpr;
      sparks.push({ x: x * dpr, y: y * dpr, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60 * dpr, life: 0, max: rand(0.7, 1.4), size: rand(1.5, 4), color: Math.random() < 0.3 ? '#ffffff' : base });
    }
    if (!fgRaf) fgRaf = requestAnimationFrame(sparkFrame);
  };

  TQ.fx = {
    setWorld(conf) {
      world = conf || world;
      seed();
    },
    set(on) {
      enabled = Boolean(on) && !reduceQuery.matches;
      document.documentElement.classList.toggle('fx-on', enabled);
      if (enabled) start();
      else stop();
    },
    get on() { return enabled; },
  };

  resize();
  let timer;
  addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(resize, 200); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); else start(); });
  reduceQuery.addEventListener('change', () => TQ.fx.set(TQ.state.fx !== false));
})();
