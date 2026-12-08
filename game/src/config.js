export const VIEW = { width: 1280, height: 620 };
export const FIELD = { left: 110, right: 1170, top: 107, bottom: 518, cx: 640, cy: 312.5, mouth: 66 };
export const STEP = 1 / 60;
export const DURATION = 180;

export const CLUBS = [
  { name: 'Jetty Rangers', shirt: '#80f5dd', trim: '#175965', shorts: '#152b49', keeper: '#ffdc88' },
  { name: 'Ember Athletic', shirt: '#ff8666', trim: '#8b3540', shorts: '#572735', keeper: '#ddbcff' },
];

export const FORMATION = [
  [34, 0, 1, 'Keeper', 'Bay'],
  [190, -88, 4, 'Back', 'Moss'],
  [190, 88, 5, 'Back', 'Pike'],
  [360, -135, 7, 'Wing', 'Gull'],
  [360, 135, 11, 'Wing', 'Cove'],
  [486, 0, 9, 'Forward', 'Reef'],
];

export const clamp = (value, low, high) => Math.min(high, Math.max(low, value));
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const direction = (side) => side === 0 ? 1 : -1;
export const goalX = (side) => side === 0 ? FIELD.right : FIELD.left;

export function unit(x, y) {
  const length = Math.hypot(x, y) || 1;
  return { x: x / length, y: y / length };
}
