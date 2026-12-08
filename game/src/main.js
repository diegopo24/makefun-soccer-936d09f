import { CLUBS, DURATION, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { createAudio } from './audio.js';

const element = (id) => document.getElementById(id);
const canvas = element('game');
const renderer = createRenderer(canvas);
const seed = Number.parseInt(new URLSearchParams(location.search).get('seed') ?? '', 10);
const world = createWorld(createRandom(Number.isInteger(seed) ? seed : Date.now()));
const audio = createAudio();
const panel = element('panel');
const confirmButton = element('confirm');
const pauseButton = element('pause');
const score = element('score');
const clock = element('clock');
const phase = element('phase');
const toast = element('toast');
const playerLabel = element('player');
const roleLabel = element('role');
const stamina = element('stamina');
const staminaFill = stamina.firstElementChild;
let screen = 'title';
let last = performance.now();
let accumulator = 0;

function announce(message) {
  element('status').textContent = message;
}

function showPanel(tag, title, copy, button) {
  element('panel-tag').textContent = tag;
  element('panel-title').textContent = title;
  element('panel-copy').textContent = copy;
  confirmButton.firstChild.textContent = button + ' ';
  panel.hidden = false;
}

function confirm() {
  if (screen === 'play') return;
  audio.unlock();
  if (screen !== 'paused') {
    world.reset();
    audio.play('start');
  }
  screen = 'play';
  accumulator = 0;
  panel.hidden = true;
  pauseButton.disabled = false;
  pauseButton.textContent = 'Pause';
  confirmButton.blur();
  pauseButton.blur();
  input.clear();
  announce('Playing. Jetty Rangers attack the right goal.');
}

function pause() {
  if (screen === 'paused') {
    confirm();
  } else if (screen === 'play') {
    screen = 'paused';
    input.clear();
    pauseButton.textContent = 'Resume';
    showPanel('MATCH PAUSED', 'Paused', 'Aim at a teammate to pass. Aim into the goal and release Space to shoot.', 'Resume');
    announce('Match paused.');
  }
}

function finish() {
  screen = 'over';
  input.clear();
  pauseButton.disabled = true;
  const [home, away] = world.state.score;
  const result = home === away ? 'Honors even' : home > away ? 'Jetty wins' : 'Ember wins';
  showPanel('FULL TIME', result, `Jetty Rangers ${home} : ${away} Ember Athletic`, 'Play again');
  announce(`Full time. ${result}. Final score ${home} to ${away}.`);
}

const input = createInput(canvas, confirm, pause, () => screen === 'play');
confirmButton.addEventListener('click', confirm);
pauseButton.addEventListener('click', pause);
const soundButton = element('sound');
soundButton.addEventListener('click', () => {
  const enabled = audio.toggle();
  soundButton.textContent = enabled ? 'Sound on' : 'Sound off';
  soundButton.setAttribute('aria-pressed', String(enabled));
  soundButton.blur();
});

function update(element, value) {
  if (element.textContent !== value) element.textContent = value;
}

function draw() {
  const { active, elapsed, notice, noticeTime, delay } = world.state;
  const time = Math.min(DURATION, Math.floor(elapsed + 1e-6));
  const minute = String(Math.floor(time / 60)).padStart(2, '0');
  const second = String(time % 60).padStart(2, '0');
  update(clock, `${minute}:${second}`);
  clock.dateTime = `PT${time}S`;
  update(score, world.state.score.join(' : '));
  update(phase, { title: 'PRE-MATCH', play: delay > 0 ? 'GOAL' : 'IN PLAY', paused: 'PAUSED', over: 'FULL TIME' }[screen]);
  update(playerLabel, `${String(active.number).padStart(2, '0')} · ${active.name.toUpperCase()}`);
  update(roleLabel, active.role.toUpperCase());
  const fitness = Math.round(active.stamina * 100);
  stamina.setAttribute('aria-valuenow', String(fitness));
  staminaFill.style.transform = `scaleX(${fitness / 100})`;
  toast.hidden = !(noticeTime > 0 && screen === 'play');
  if (!toast.hidden) update(toast, notice);
  renderer.draw(world.state, screen === 'play' ? input.preview() : { aim: null, power: 0 });
}

function frame(now) {
  const elapsed = Math.min(.15, (now - last) / 1000);
  last = now;
  if (screen === 'play') {
    accumulator += elapsed;
    while (accumulator >= STEP && screen === 'play') {
      accumulator -= STEP;
      const event = world.step(STEP, input.take());
      audio.play(event);
      if (event === 'fulltime') finish();
      else if (event === 'goal') announce(`Goal for ${CLUBS[1 - world.state.kickoff].name}.`);
    }
  }
  draw();
  requestAnimationFrame(frame);
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden && screen === 'play') pause();
});
window.addEventListener('blur', () => {
  if (screen === 'play') pause();
});

announce('Breakwater Cup. Press Enter or select Kick off to play.');
draw();
requestAnimationFrame(frame);
