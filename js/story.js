'use strict';
/* Ảnh lưu niệm dọc 9:16 (1080×1920) vẽ bằng Canvas. */

(function () {
  const W = 1080;
  const H = 1920;
  const FONT = 'Cambria, "Palatino Linotype", "Noto Serif", Georgia, serif';

  function wrap(ctx, text, maxWidth) {
    const lines = [];
    let line = '';
    for (const word of text.split(/\s+/)) {
      const next = line ? `${line} ${word}` : word;
      if (line && ctx.measureText(next).width > maxWidth) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    if (line) lines.push(line);
    return lines;
  }

  function write(ctx, text, y, size, color, style = '') {
    ctx.fillStyle = color;
    ctx.font = `${style} ${size}px ${FONT}`;
    ctx.fillText(text, W / 2, y, W - 120);
  }

  function drawCard(ctx, card, reversed, img, x, y, w, h, colors) {
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,.45)';
    ctx.shadowBlur = 40;
    ctx.shadowOffsetY = 18;
    ctx.fillStyle = colors['--panel'];
    ctx.fillRect(x - 14, y - 14, w + 28, h + 28);
    ctx.restore();
    ctx.save();
    ctx.translate(x + w / 2, y + h / 2);
    if (reversed) ctx.rotate(Math.PI);
    if (img) {
      if ('filter' in ctx) ctx.filter = colors['--art-filter'];
      ctx.drawImage(img, -w / 2, -h / 2, w, h);
    } else {
      const mark = TQ.cardMark(card);
      ctx.fillStyle = colors['--text'];
      ctx.font = `${w / 6}px ${FONT}`;
      ctx.fillText(mark.top, 0, -h / 3);
      ctx.font = `${w / 2.6}px ${FONT}`;
      ctx.fillText(mark.middle, 0, h / 12);
      ctx.font = `${w / 11}px ${FONT}`;
      ctx.fillText(card.nameVi, 0, h / 2.8, w - 30);
    }
    ctx.restore();
    ctx.strokeStyle = colors['--frame'];
    ctx.lineWidth = 6;
    ctx.strokeRect(x - 14, y - 14, w + 28, h + 28);
  }

  function drawHex(ctx, hex, moving, cx, y, width, colors, label) {
    const bar = width * 0.12;
    const gap = width * 0.075;
    ctx.fillStyle = colors['--ink'];
    for (let i = 0; i < 6; i++) {
      const top = y + (5 - i) * (bar + gap);
      if (hex.lines[i]) ctx.fillRect(cx - width / 2, top, width, bar);
      else {
        ctx.fillRect(cx - width / 2, top, width * 0.43, bar);
        ctx.fillRect(cx + width * 0.07, top, width * 0.43, bar);
      }
      if (moving.includes(i)) {
        ctx.beginPath();
        ctx.arc(cx + width / 2 + bar * 0.7, top + bar / 2, bar * 0.28, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    const bottom = y + 6 * bar + 5 * gap;
    ctx.font = `bold ${Math.max(34, width * 0.1)}px ${FONT}`;
    ctx.fillText(`${hex.id}. ${hex.name}`, cx, bottom + 80, width + 80);
    if (label) {
      ctx.font = `italic 32px ${FONT}`;
      ctx.fillText(label, cx, bottom + 135);
    }
  }

  TQ.drawStory = async function (result) {
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    const c = TQ.theme.vars;

    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, c['--bg2']);
    bg.addColorStop(1, c['--bg']);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = c['--frame'];
    ctx.lineWidth = 4;
    ctx.strokeRect(36, 36, W - 72, H - 72);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(52, 52, W - 104, H - 104);
    ctx.textAlign = 'center';

    write(ctx, 'TAROT & QUẺ HÔM NAY', 150, 58, c['--accent'], 'bold');
    write(ctx, `Ngày ${TQ.viDate(result.date)}`, 212, 38, c['--muted']);

    if (result.cards) {
      const images = await Promise.all(result.cards.map((x) => TQ.loadCardImage(x.card)));
      const single = result.cards.length === 1;
      const w = single ? 540 : 285;
      const h = w * 1.72;
      const gap = 45;
      let x = (W - (result.cards.length * w + (result.cards.length - 1) * gap)) / 2;
      const y = single ? 280 : 420;
      ctx.textAlign = 'center';
      result.cards.forEach((item, i) => {
        drawCard(ctx, item.card, item.reversed, images[i], x, y, w, h, c);
        if (!single) {
          ctx.fillStyle = c['--accent'];
          ctx.font = `bold 34px ${FONT}`;
          ctx.fillText(item.label, x + w / 2, y - 40);
          ctx.fillStyle = c['--text'];
          ctx.font = `30px ${FONT}`;
          ctx.fillText(item.card.nameVi, x + w / 2, y + h + 62, w + 30);
          if (item.reversed) ctx.fillText('(ngược)', x + w / 2, y + h + 102);
        }
        x += w + gap;
      });
    } else {
      ctx.fillStyle = c['--board'];
      ctx.fillRect(90, 270, W - 180, 940);
      const cast = result.cast;
      if (cast.changed) {
        drawHex(ctx, cast.primary, cast.moving, 320, 460, 330, c, 'Quẻ Chủ');
        drawHex(ctx, cast.changed, [], 760, 460, 330, c, 'Quẻ Biến');
      } else {
        drawHex(ctx, cast.primary, [], W / 2, 340, 520, c, cast.primary.han);
      }
    }

    write(ctx, result.headline, 1355, 56, c['--text'], 'bold');
    if (result.verdict) write(ctx, result.verdict, 1455, 88, c['--accent'], 'bold');

    ctx.font = `italic 52px ${FONT}`;
    const quote = wrap(ctx, `“${result.quote}”`, W - 200).slice(0, 4);
    const start = result.verdict ? 1565 : 1495;
    quote.forEach((line, i) => write(ctx, line, start + i * 72, 52, c['--text'], 'italic'));

    const host = /^(localhost|127\.|\[::1\])/.test(location.host) ? '' : location.host;
    write(ctx, host || 'Tarot & Quẻ Hôm Nay', H - 90, 36, c['--accent']);
    return canvas;
  };

  /* Hiện ảnh trước: điện thoại có thể nhấn giữ để lưu, hoặc bấm chia sẻ thẳng lên Story. */
  TQ.showStory = async function (result) {
    TQ.toast('Đang tạo ảnh…');
    const canvas = await TQ.drawStory(result);
    const name = `tarot-que-${result.date}.png`;
    canvas.toBlob((blob) => {
      if (!blob) {
        TQ.toast('Không tạo được ảnh trên trình duyệt này.');
        return;
      }
      const data = canvas.toDataURL('image/png');
      const file = new File([blob], name, { type: 'image/png' });
      const canShare = Boolean(navigator.canShare && navigator.canShare({ files: [file] }));
      const download = () => {
        const link = TQ.el('a', { href: data, download: name });
        document.body.append(link);
        link.click();
        link.remove();
      };
      document.getElementById('toast').hidden = true;
      TQ.openModal(
        TQ.el('img', { class: 'story-preview', src: data, alt: 'Ảnh Story vừa tạo' }),
        TQ.el('p', { class: 'note' }, 'Có thể nhấn giữ vào ảnh để lưu.'),
        TQ.el('div', { class: 'row' },
          canShare ? TQ.el('button', {
            type: 'button', class: 'btn primary',
            onclick: () => navigator.share({ files: [file] }).catch(() => {}),
          }, 'Chia sẻ') : null,
          TQ.el('button', { type: 'button', class: canShare ? 'btn' : 'btn primary', onclick: download }, 'Tải ảnh về')));
    }, 'image/png');
  };
})();
