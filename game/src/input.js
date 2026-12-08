import { VIEW, unit } from './config.js';

const MOVEMENT = new Set(['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);
const CHARGE_TIME = .85;

export function createInput(canvas, confirm, pause, canPlay) {
  const held = new Set();
  let aim = null;
  let clicked = false;
  let switched = false;
  let shot = null;
  let chargedAt = null;

  function power() {
    return chargedAt === null ? 0 : Math.min(1, Math.max(.08, (performance.now() - chargedAt) / 1000 / CHARGE_TIME));
  }

  function setAim(event) {
    const rect = canvas.getBoundingClientRect();
    aim = {
      x: (event.clientX - rect.left) * VIEW.width / rect.width,
      y: (event.clientY - rect.top) * VIEW.height / rect.height,
    };
  }

  window.addEventListener('keydown', (event) => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const { code } = event;
    if (code === 'KeyP' || code === 'Escape') {
      event.preventDefault();
      if (!event.repeat) pause();
    } else if (code === 'Enter' && !canPlay() && !event.target.closest('button')) {
      event.preventDefault();
      if (!event.repeat) confirm();
    } else if (canPlay() && code === 'Space' && !event.target.closest('button')) {
      event.preventDefault();
      if (!event.repeat) chargedAt = performance.now();
    } else if (MOVEMENT.has(code) || code === 'ShiftLeft' || code === 'ShiftRight') {
      if (canPlay()) event.preventDefault();
      held.add(code);
    } else if (canPlay() && code === 'KeyQ' && !event.repeat) {
      switched = true;
    }
  });

  window.addEventListener('keyup', (event) => {
    held.delete(event.code);
    if (event.code === 'Space' && chargedAt !== null) {
      shot = { power: power(), aim };
      chargedAt = null;
    }
  });

  canvas.addEventListener('pointermove', setAim);
  canvas.addEventListener('pointerleave', () => { aim = null; });
  canvas.addEventListener('pointerdown', (event) => {
    if (!canPlay() || !event.isPrimary || event.button !== 0) return;
    event.preventDefault();
    document.activeElement?.blur();
    setAim(event);
    clicked = true;
  });

  function clear() {
    held.clear();
    clicked = false;
    switched = false;
    shot = null;
    chargedAt = null;
  }

  window.addEventListener('blur', clear);
  return {
    clear,
    preview: () => ({ aim, power: power() }),
    take() {
      const x = Number(held.has('KeyD') || held.has('ArrowRight')) - Number(held.has('KeyA') || held.has('ArrowLeft'));
      const y = Number(held.has('KeyS') || held.has('ArrowDown')) - Number(held.has('KeyW') || held.has('ArrowUp'));
      const input = {
        ...unit(x, y), aim: shot ? shot.aim : aim, power: shot?.power ?? 0, shoot: shot !== null,
        click: clicked, switch: switched, sprint: held.has('ShiftLeft') || held.has('ShiftRight'),
      };
      clicked = false;
      switched = false;
      shot = null;
      return input;
    },
  };
}
