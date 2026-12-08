import { CLUBS, FIELD as F, VIEW, clamp } from './config.js';
import { drawGoal, line, oval, paintStadium } from './stadium.js';
import { createRandom } from './random.js';

function drawPlayer(ctx, player, active, target, time, power) {
  const { x, y, vx, vy, fx, fy } = player;
  const club = CLUBS[player.side];
  const shirt = player.keeper ? club.keeper : club.shirt;
  const stride = Math.sin(time * 19 + player.number) * Math.min(5, Math.hypot(vx, vy) / 26);
  oval(ctx, x + 4, y + 4, 14, 7, '#06182278');
  if (active || target) {
    ctx.strokeStyle = active ? '#ffda80' : '#a0ffe7';
    ctx.lineWidth = active ? 2.5 : 1.7;
    ctx.setLineDash(target ? [4, 4] : []);
    ctx.beginPath();
    ctx.ellipse(x, y + 2, 18, 11, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  for (const side of [-1, 1]) {
    line(ctx, [[x + side * 4, y - 5], [x + side * 5 + fx * stride * side, y + fy * stride * side + 2]], club.shorts, 5);
    oval(ctx, x + side * 5 + fx * stride * side, y + fy * stride * side + 2, 3.6, 2.3, '#f0ecd0');
  }
  const skin = ['#d2916b', '#efbb8a', '#9e654c'][player.number % 3];
  for (const side of [-1, 1]) {
    line(ctx, [[x + side * 7, y - 15], [x + side * 10, y - 8 + side * stride / 2]], skin, 4);
    line(ctx, [[x + side * 7, y - 15], [x + side * 9, y - 11]], shirt, 6);
  }
  ctx.fillStyle = shirt;
  ctx.beginPath();
  ctx.roundRect(x - 8, y - 19, 16, 14, 4);
  ctx.fill();
  line(ctx, [[x - 6, y - 13], [x + 6, y - 10]], club.trim, 2.5);
  oval(ctx, x + fx * 2, y - 21 + fy * 2, 5.3, 5.8, skin);
  oval(ctx, x + fx, y - 23 + fy * 2, 4.8, 3.5, '#262b34');
  ctx.fillStyle = active ? '#ffdc88' : '#faefda';
  ctx.font = 'bold 10px monospace';
  ctx.textAlign = 'center';
  ctx.fillText(String(player.number).padStart(2, '0'), x, y + 20);
  if (active) {
    ctx.fillStyle = '#ffdc88';
    ctx.beginPath();
    ctx.moveTo(x - 7, y - 34);
    ctx.lineTo(x + 7, y - 34);
    ctx.lineTo(x, y - 28);
    ctx.fill();
    if (power > 0) {
      ctx.fillStyle = '#0d1c27';
      ctx.fillRect(x - 17, y - 43, 34, 5);
      ctx.fillStyle = power > .8 ? '#ff896b' : '#ffdc88';
      ctx.fillRect(x - 16, y - 42, 32 * power, 3);
    }
  }
}

function drawBall(ctx, ball) {
  const y = ball.y - ball.z * .78;
  oval(ctx, ball.x + 3, ball.y + 2, 7, 3.5, '#0618239b');
  if (!ball.owner && Math.hypot(ball.vx, ball.vy) > 245) {
    const trail = ctx.createLinearGradient(ball.x, y, ball.x - ball.vx * .057, y - ball.vy * .057);
    trail.addColorStop(0, '#fff4beaa');
    trail.addColorStop(1, '#fff4be00');
    line(ctx, [[ball.x, y], [ball.x - ball.vx * .057, y - ball.vy * .057]], trail, 3);
  }
  oval(ctx, ball.x, y, 7.1, 7.1, '#13252b');
  oval(ctx, ball.x, y, 5.7, 5.7, '#fff6db');
  oval(ctx, ball.x + 1, y - 1, 2.5, 2.5, '#263744');
  oval(ctx, ball.x - 3.4, y + 2.2, 1.4, 1.4, '#263744');
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const backdrop = document.createElement('canvas');
  backdrop.width = VIEW.width;
  backdrop.height = VIEW.height;
  paintStadium(backdrop.getContext('2d'));
  const random = createRandom(1600);
  const confetti = Array.from({ length: 112 }, () => ({
    x: random() * VIEW.width, speed: 50 + random() * 110,
    drift: (random() - .5) * 95, offset: random() * 145,
  }));

  function draw(state, input) {
    ctx.drawImage(backdrop, 0, 0);
    const flash = state.delay > 0;
    drawGoal(ctx, F.left, -1, flash && state.kickoff === 0);
    drawGoal(ctx, F.right, 1, flash && state.kickoff === 1);
    if (state.intent && !flash) {
      ctx.setLineDash([5, 7]);
      line(ctx, [[state.active.x, state.active.y], [state.intent.x, state.intent.y]], '#c5ffee7c', 1.5);
      ctx.setLineDash([]);
    }
    if (input.aim && input.power > 0 && state.ball.owner === state.active) {
      const x = F.right;
      const dx = input.aim.x - state.active.x;
      const y = dx > 55
        ? clamp(state.active.y + (input.aim.y - state.active.y) * (x - state.active.x) / dx, F.cy - F.mouth + 8, F.cy + F.mouth - 8)
        : F.cy + (state.active.y <= F.cy ? -37 : 37);
      line(ctx, [[x - 14, y], [x + 7, y]], '#ffde88', 2.5);
      line(ctx, [[x, y - 9], [x, y + 9]], '#ffde88', 2.5);
    }
    for (const player of [...state.players].sort((a, b) => a.y - b.y)) {
      drawPlayer(ctx, player, player === state.active, player === state.intent, state.elapsed, input.power);
    }
    drawBall(ctx, state.ball);
    if (flash) {
      const age = 2.3 - state.delay;
      const color = CLUBS[1 - state.kickoff].shirt;
      for (const [index, piece] of confetti.entries()) {
        const y = 20 + piece.speed * age - piece.offset;
        if (y < 0) continue;
        ctx.fillStyle = index % 3 === 0 ? '#ffdd8c' : color;
        ctx.fillRect(piece.x + piece.drift * age, y, 3 + Math.sin(index + age * 8) * 2, 5);
      }
    }
  }

  return { draw };
}
