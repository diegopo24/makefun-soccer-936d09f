import { FIELD, clamp, direction, distance, goalX } from './config.js';

export function nearest(players, point) {
  return players.reduce((best, player) => distance(player, point) < distance(best, point) ? player : best);
}

function laneClearance(from, to, rivals) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const lengthSquared = dx ** 2 + dy ** 2 || 1;
  return Math.min(...rivals.map((rival) => {
    const t = clamp(((rival.x - from.x) * dx + (rival.y - from.y) * dy) / lengthSquared, 0, 1);
    return distance(rival, { x: from.x + dx * t, y: from.y + dy * t });
  }));
}

export function choosePass(player, teammates, rivals, aim) {
  let best;
  let highest = -Infinity;
  for (const other of teammates) {
    if (other === player) continue;
    const length = distance(player, other);
    const progress = (other.x - player.x) * direction(player.side);
    const clearance = Math.min(95, laneClearance(player, other, rivals));
    const rating = aim
      ? -distance(other, aim) + clearance * .16
      : progress * .22 + clearance * 1.15 - Math.abs(length - 190) * .28 - (other.keeper ? 90 : 0);
    if (rating > highest) {
      best = other;
      highest = rating;
    }
  }
  return best;
}

export function formationTarget(player, ball, attack) {
  const d = direction(player.side);
  const shift = clamp((ball.x - FIELD.cx) * .42, -170, 170);
  const phase = attack ? 61 : -30;
  return {
    x: player.homeX + shift + phase * d,
    y: player.homeY + (ball.y - FIELD.cy) * .24,
  };
}

export function keeperTarget(player, ball) {
  const advance = clamp(130 - Math.abs(ball.x - player.homeX), 0, 83);
  return {
    x: player.homeX + direction(player.side) * advance * .53,
    y: clamp(ball.y, FIELD.cy - FIELD.mouth + 12, FIELD.cy + FIELD.mouth - 12),
  };
}

export function carrierTarget(player, rivals) {
  const goal = goalX(player.side);
  const rival = nearest(rivals.filter((p) => !p.keeper), player);
  const dodge = distance(rival, player) < 78 ? (player.y < rival.y ? -60 : 60) : 0;
  return { x: goal - direction(player.side) * 42, y: FIELD.cy + dodge };
}
