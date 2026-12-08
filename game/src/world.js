import { FIELD as F, DURATION, FORMATION, clamp, direction, distance, goalX, unit } from './config.js';
import { carrierTarget, choosePass, formationTarget, keeperTarget, nearest } from './tactics.js';

const AWAY_NAMES = ['Ash', 'Flint', 'Coal', 'Spark', 'Soot', 'Torch'];

export function createWorld(random) {
  const teams = [0, 1].map((side) => FORMATION.map(([depth, lane, number, role, name], index) => ({
    side, number, role, name: side === 0 ? name : AWAY_NAMES[index], keeper: index === 0,
    homeX: goalX(1 - side) + depth * direction(side), homeY: F.cy + lane,
  })));
  const players = teams.flat();
  const ball = {};
  const state = { players, teams, ball, score: [0, 0] };

  function giveBall(player, protection = .26) {
    Object.assign(ball, { owner: player, last: player, z: 0, vz: 0, vx: 0, vy: 0, time: 0 });
    player.safe = protection;
    player.possession = 0;
    carryBall();
  }

  function carryBall() {
    const player = ball.owner;
    ball.x = clamp(player.x + player.fx * 16, F.left + 2, F.right - 2);
    ball.y = clamp(player.y + player.fy * 16, F.top + 2, F.bottom - 2);
  }

  function kickoff(side) {
    for (const player of players) {
      Object.assign(player, {
        x: player.homeX, y: player.homeY, vx: 0, vy: 0, fx: direction(player.side), fy: 0,
        safe: 0, tackle: 0, recovery: 0,
      });
    }
    const forward = teams[side].at(-1);
    forward.x = F.cx - direction(side) * 16;
    state.active = teams[0].at(-1);
    state.kickoff = side;
    state.press = 0;
    state.intent = null;
    giveBall(forward, 1.4);
  }

  function reset() {
    state.score.fill(0);
    Object.assign(state, { elapsed: 0, delay: 0, notice: '', noticeTime: 0, press: 0, intent: null, ended: false });
    for (const player of players) player.stamina = 1;
    kickoff(0);
  }

  function move(player, dx, dy, speed, dt) {
    const blend = Math.min(1, dt * 13);
    player.vx += (dx * speed - player.vx) * blend;
    player.vy += (dy * speed - player.vy) * blend;
    player.x = clamp(player.x + player.vx * dt, F.left + 11, F.right - 11);
    player.y = clamp(player.y + player.vy * dt, F.top + 11, F.bottom - 11);
    if (dx || dy) {
      player.fx = dx;
      player.fy = dy;
    }
  }

  function runTo(player, point, speed, dt) {
    const axis = unit(point.x - player.x, point.y - player.y);
    move(player, axis.x, axis.y, speed * Math.min(1, distance(player, point) / 22), dt);
  }

  function kick(player, x, y, speed, loft) {
    const axis = unit(x - player.x, y - player.y);
    player.fx = axis.x;
    player.fy = axis.y;
    player.safe = 0;
    Object.assign(ball, {
      owner: null, last: player, x: player.x + axis.x * 16, y: player.y + axis.y * 16,
      vx: axis.x * speed, vy: axis.y * speed, z: 2, vz: loft, time: 0,
    });
  }

  function pass(player, aim) {
    const teammate = choosePass(player, teams[player.side], teams[1 - player.side], aim);
    const x = teammate.x + teammate.vx * .27;
    const y = teammate.y + teammate.vy * .27;
    kick(player, x, y, clamp(170 + distance(player, teammate) * .92, 285, 650), 12);
    if (player.side === 0) state.active = teammate;
  }

  function shoot(player, power, aim) {
    const d = direction(player.side);
    const goal = goalX(player.side);
    const aimedAtGoal = aim && (aim.x - player.x) * d > 55;
    const targetY = aimedAtGoal
      ? clamp(player.y + (aim.y - player.y) * (goal - player.x) / (aim.x - player.x), F.cy - F.mouth + 8, F.cy + F.mouth - 8)
      : F.cy + (player.y <= F.cy ? -37 : 37);
    kick(player, goal + d * 5, targetY, 410 + power * 475, 75 + power * 100);
  }

  function tell(notice, seconds = 1.2) {
    state.notice = notice;
    state.noticeTime = seconds;
  }

  function restartAt(x, y, side, notice) {
    const player = nearest(teams[side], { x, y });
    player.x = clamp(x, F.left + 12, F.right - 12);
    player.y = clamp(y, F.top + 12, F.bottom - 12);
    player.fx = direction(side);
    player.fy = 0;
    giveBall(player, .85);
    if (side === 0) state.active = player;
    tell(notice);
  }

  function advanceBall(dt) {
    if (ball.owner) {
      carryBall();
      return '';
    }
    ball.time += dt;
    const oldX = ball.x;
    const oldY = ball.y;
    ball.x += ball.vx * dt;
    ball.y += ball.vy * dt;
    ball.z += ball.vz * dt;
    ball.vz -= 410 * dt;
    const drag = Math.exp(-(ball.z > 3 ? .23 : .92) * dt);
    ball.vx *= drag;
    ball.vy *= drag;
    if (ball.z <= 0) {
      ball.z = 0;
      ball.vz = ball.vz < -47 ? -ball.vz * .29 : 0;
    }
    if (ball.x < F.left || ball.x > F.right) {
      const line = ball.x < F.left ? F.left : F.right;
      const y = oldY + (ball.y - oldY) * (line - oldX) / (ball.x - oldX);
      const side = line === F.right ? 0 : 1;
      if (Math.abs(y - F.cy) < F.mouth - 4 && ball.z < 36) {
        state.score[side] += 1;
        state.delay = 2.3;
        state.kickoff = 1 - side;
        ball.vx = 0;
        ball.vy = 0;
        tell(side === 0 ? 'GOAL · JETTY RANGERS' : 'GOAL · EMBER ATHLETIC', state.delay);
        return 'goal';
      }
      const corner = ball.last.side !== side;
      restartAt(line - direction(side) * (corner ? 15 : 35),
        corner ? (y < F.cy ? F.top + 14 : F.bottom - 14) : F.cy,
        corner ? side : 1 - side, corner ? 'CORNER' : 'GOAL KICK');
      return 'restart';
    }
    if (ball.y < F.top || ball.y > F.bottom) {
      restartAt(ball.x, ball.y, 1 - ball.last.side, 'KICK-IN');
      return 'restart';
    }
    const receiver = nearest(players.filter((p) => p !== ball.last || ball.time > .33), ball);
    const speed = Math.hypot(ball.vx, ball.vy);
    const reach = receiver.keeper ? (speed > 555 ? 17 : 24) : (speed > 555 ? 12 : 17);
    if (ball.z < (receiver.keeper ? 32 : 15) && distance(receiver, ball) < reach) {
      giveBall(receiver);
      if (receiver.side === 0) state.active = receiver;
      return receiver.keeper && speed > 385 ? 'save' : 'receive';
    }
    return '';
  }

  function defend(player, owner) {
    if (player.recovery > 0 || owner.safe > 0 || distance(player, owner) > (player.tackle > 0 ? 31 : 19)) return false;
    giveBall(player, .62);
    owner.recovery = .8;
    if (player.side === 0) state.active = player;
    tell('BALL WON', .7);
    return true;
  }

  function steerAI(player, chaser, dt) {
    const owner = ball.owner;
    const attack = owner?.side === player.side;
    if (owner === player) {
      player.possession += dt;
      const close = Math.abs(player.x - goalX(player.side)) < 305 && Math.abs(player.y - F.cy) < 145;
      if (player.possession > .53 && close) {
        shoot(player, .48 + random() * .32, { x: goalX(player.side), y: F.cy + (random() < .5 ? -49 : 49) });
        return 'shot';
      }
      if (player.possession > (player.keeper ? .42 : 1.05)) {
        const rival = nearest(teams[1 - player.side], player);
        if (player.keeper || distance(player, rival) < 55 || player.possession > 3) {
          pass(player);
          return 'pass';
        }
      }
      runTo(player, carrierTarget(player, teams[1 - player.side]), 108, dt);
    } else if ((!attack && player === chaser) || (player.keeper && !attack && distance(player, ball) < 57)) {
      const lead = ball.owner ? .04 : .15;
      runTo(player, { x: ball.x + ball.vx * lead, y: ball.y + ball.vy * lead }, player.side ? 147 : 154, dt);
      if (owner && player.side !== owner.side && defend(player, owner)) return 'tackle';
    } else {
      runTo(player, player.keeper ? keeperTarget(player, ball) : formationTarget(player, ball, attack), 103, dt);
    }
    return '';
  }

  function pickSwitch() {
    const field = teams[0].filter((player) => !player.keeper);
    const closest = nearest(field, ball);
    state.active = state.active === closest ? nearest(field.filter((player) => player !== closest), ball) : closest;
    state.press = 0;
  }

  function step(dt, input) {
    if (state.ended) return '';
    state.noticeTime = Math.max(0, state.noticeTime - dt);
    if (state.delay > 0) {
      state.delay = Math.max(0, state.delay - dt);
      if (state.delay === 0) kickoff(state.kickoff);
      return '';
    }
    state.elapsed = Math.min(DURATION, state.elapsed + dt);
    if (DURATION - state.elapsed < 1e-6) {
      state.elapsed = DURATION;
      state.ended = true;
      return 'fulltime';
    }

    if (input.switch && ball.owner?.side !== 0) pickSwitch();
    const active = state.active;
    state.intent = ball.owner === active && input.aim ? choosePass(active, teams[0], teams[1], input.aim) : null;
    let event = '';
    if (ball.owner === active && (input.shoot || input.click)) {
      if (input.shoot) {
        shoot(active, input.power, input.aim);
        event = 'shot';
      } else {
        pass(active, input.aim);
        event = 'pass';
      }
    } else if (input.click && active.recovery <= 0 && ball.owner?.side !== 0) {
      state.press = .48;
      active.tackle = .48;
      active.recovery = .75;
      active.stamina = Math.max(0, active.stamina - .10);
    }

    const chasers = teams.map((team) => nearest(team.filter((player) => !player.keeper), ball));
    state.press = Math.max(0, state.press - dt);
    for (const player of players) {
      player.safe = Math.max(0, player.safe - dt);
      player.recovery = Math.max(0, player.recovery - dt);
      player.tackle = Math.max(0, player.tackle - dt);
      if (player !== state.active) {
        player.stamina = Math.min(1, player.stamina + dt * .17);
        event = steerAI(player, chasers[player.side], dt) || event;
        continue;
      }

      const sprint = input.sprint && player.stamina > .03 && (input.x || input.y);
      player.stamina = clamp(player.stamina + dt * (sprint ? -.26 : .16), 0, 1);
      const speed = (ball.owner === player ? 153 : 173) + (sprint ? 73 : 0);
      if (state.press > 0 && ball.owner?.side !== 0) {
        runTo(player, ball.owner ?? ball, 237, dt);
        if (ball.owner && distance(player, ball.owner) < 29 && ball.owner.safe <= 0) {
          giveBall(player, .65);
          state.press = 0;
          tell('BALL WON', .75);
          event = 'tackle';
        }
      } else if (!input.x && !input.y && !ball.owner && ball.last.side === 0 && ball.last !== player && ball.z < 13 && ball.time < 1.7) {
        runTo(player, { x: ball.x + ball.vx * .15, y: ball.y + ball.vy * .15 }, 126, dt);
      } else {
        move(player, input.x, input.y, speed, dt);
      }
    }
    return advanceBall(dt) || event;
  }

  reset();
  return { state, step, reset };
}
