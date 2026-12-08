import { FIELD as F, VIEW } from './config.js';
import { createRandom } from './random.js';

export function oval(ctx, x, y, rx, ry, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function line(ctx, points, color, width = 1) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.stroke();
}

function crowd(ctx) {
  const random = createRandom(6206);
  const palette = ['#497b78', '#8da097', '#d27e63', '#243b48', '#e3cf9e', '#304650', '#586475'];
  for (const [top, rows] of [[13, 6], [549, 8]]) {
    for (let row = 0; row < rows; row += 1) {
      const y = top + row * 7;
      ctx.fillStyle = row % 2 ? '#192d37' : '#20343b';
      ctx.fillRect(0, y, VIEW.width, 6);
      for (let x = 4; x < VIEW.width; x += 8) {
        if (x % 320 < 22 || random() < .13) continue;
        const px = x + random() * 5;
        ctx.fillStyle = palette[Math.floor(random() * palette.length)];
        ctx.fillRect(px, y + random() * 2, 3 + random() * 2, 4);
      }
    }
  }
}

function hoardings(ctx, y) {
  const slogans = ['PIER 06', 'JETTY RANGERS', 'BREAKWATER CUP', 'EMBER ATHLETIC'];
  for (let i = 0; i < 8; i += 1) {
    const x = 63 + i * 145;
    ctx.fillStyle = i % 2 ? '#273b4b' : '#142831';
    ctx.fillRect(x, y, 143, 17);
    ctx.fillStyle = i % 2 ? '#ffd4ad' : '#a1ded1';
    ctx.font = 'bold 9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(slogans[i % slogans.length], x + 71, y + 12);
  }
}

function markings(ctx) {
  const paint = '#d8f3cbba';
  ctx.strokeStyle = paint;
  ctx.lineWidth = 2;
  ctx.strokeRect(F.left, F.top, F.right - F.left, F.bottom - F.top);
  line(ctx, [[F.cx, F.top], [F.cx, F.bottom]], paint, 2);
  ctx.beginPath();
  ctx.arc(F.cx, F.cy, 64, 0, Math.PI * 2);
  ctx.stroke();
  oval(ctx, F.cx, F.cy, 3, 3, paint);
  for (const [x, sign] of [[F.left, 1], [F.right, -1]]) {
    ctx.strokeStyle = paint;
    ctx.strokeRect(Math.min(x, x + sign * 143), F.cy - 125, 143, 250);
    ctx.strokeRect(Math.min(x, x + sign * 53), F.cy - 84, 53, 168);
    oval(ctx, x + sign * 104, F.cy, 2.5, 2.5, paint);
    ctx.beginPath();
    ctx.arc(x + sign * 104, F.cy, 62, sign > 0 ? -.89 : Math.PI - .89, sign > 0 ? .89 : Math.PI + .89);
    ctx.stroke();
    for (const [y, start] of [[F.top, sign > 0 ? 0 : Math.PI / 2], [F.bottom, sign > 0 ? -Math.PI / 2 : Math.PI]]) {
      ctx.beginPath();
      ctx.arc(x, y, 11, start, start + Math.PI / 2);
      ctx.stroke();
    }
  }
}

export function paintStadium(ctx) {
  ctx.fillStyle = '#10212a';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  crowd(ctx);
  ctx.fillStyle = '#45655f';
  ctx.fillRect(52, 69, 1176, 480);
  ctx.fillStyle = '#204c3e';
  ctx.fillRect(57, 73, 1166, 471);
  ctx.fillStyle = '#2e7051';
  ctx.fillRect(98, 95, 1084, 435);
  for (let i = 0; i < 12; i += 1) {
    ctx.fillStyle = i % 2 ? '#286b4f' : '#327955';
    ctx.fillRect(F.left + i * (F.right - F.left) / 12, F.top, (F.right - F.left) / 12 + .1, F.bottom - F.top);
  }
  const random = createRandom(77);
  for (let i = 0; i < 12000; i += 1) {
    ctx.fillStyle = i % 2 ? '#dbf6bb13' : '#06132118';
    ctx.fillRect(98 + random() * 1084, 95 + random() * 435, 1 + random() * 4, 1);
  }
  const light = ctx.createRadialGradient(635, 243, 60, 635, 243, 580);
  light.addColorStop(0, '#f5ffcb21');
  light.addColorStop(.65, '#bfecc000');
  light.addColorStop(1, '#081d333d');
  ctx.fillStyle = light;
  ctx.fillRect(57, 73, 1166, 471);
  markings(ctx);
  hoardings(ctx, 73);
  hoardings(ctx, 525);
  for (const x of [F.left, F.right]) {
    for (const y of [F.top, F.bottom]) {
      line(ctx, [[x, y], [x, y - 14], [x + 9, y - 11]], '#ffe297', 2);
    }
  }
}

export function drawGoal(ctx, x, sign, flash) {
  const back = x + sign * 34;
  const top = F.cy - F.mouth;
  const bottom = F.cy + F.mouth;
  const lip = 14;
  ctx.fillStyle = flash ? '#f7db8566' : '#142a2fab';
  ctx.beginPath();
  ctx.moveTo(x, top - lip);
  ctx.lineTo(back, top - lip - 7);
  ctx.lineTo(back, bottom - 7);
  ctx.lineTo(x, bottom);
  ctx.closePath();
  ctx.fill();
  for (let y = top - lip; y <= bottom; y += 8) line(ctx, [[x, y], [back, y - 7]], '#d8efdb69');
  for (let n = 1; n <= 4; n += 1) {
    const t = n / 4;
    line(ctx, [[x + sign * 34 * t, top - lip - 7 * t], [x + sign * 34 * t, bottom - 7 * t]], '#e3f4e28f');
  }
  line(ctx, [[x, top], [x, top - lip], [x, bottom - lip], [x, bottom]], '#f7f3dc', 3.5);
  line(ctx, [[x, top - lip], [back, top - lip - 7], [back, bottom - 7], [x, bottom - lip]], '#bfddd0', 2);
}
