import { LEVELS } from './levels';
import {
  EchoFrame,
  EchoTrack,
  GameState,
  InputState,
  LevelDef,
  PhaseDoorDef,
  PlayerState,
  Rect,
  RunProgress,
  Vec2
} from './types';

export const FIXED_DT = 1 / 60;
const PLAYER_RADIUS = 14;
const MOVE_SPEED = 250;
const DASH_SPEED = 660;
const DASH_TICKS = 8;
const DASH_COOLDOWN_TICKS = 32;
const FIRE_COOLDOWN_TICKS = 18;
const EMP_SPEED = 560;
const TURRET_BOLT_SPEED = 360;

const ECHO_COLORS = ['#FFB800', '#FF2E97', '#7BFF4F'];

function createPlayer(level: LevelDef): PlayerState {
  return {
    x: level.spawn.x,
    y: level.spawn.y,
    vx: 0,
    vy: 0,
    radius: PLAYER_RADIUS,
    aimAngle: 0,
    dashTimer: 0,
    dashCooldown: 0,
    dashDirX: 1,
    dashDirY: 0,
    fireCooldown: 0
  };
}

export function createLevelState(levelIndex: number): GameState {
  const safeIndex = ((levelIndex % LEVELS.length) + LEVELS.length) % LEVELS.length;
  const level = LEVELS[safeIndex];
  return {
    levelIndex: safeIndex,
    level,
    tick: 0,
    maxTicks: Math.round(level.loopSeconds * 60),
    player: createPlayer(level),
    currentRecording: [],
    echoes: [],
    plates: level.plates.map((p) => ({ ...p, active: false })),
    doors: level.doors.map((d) => ({ ...d, open: false, openProgress: 0 })),
    generators: (level.generators ?? []).map((g) => ({ ...g, disabled: false })),
    laserGates: (level.laserGates ?? []).map((l) => ({ ...l, active: true })),
    turrets: (level.turrets ?? []).map((t) => ({
      ...t,
      angle: t.initialAngle,
      disabled: false,
      fireTimer: Math.floor((t.fireIntervalTicks ?? 75) * 0.6)
    })),
    projectiles: [],
    levelCleared: false,
    clearTimer: 0,
    shiftFlash: 0,
    paradoxFlash: 0,
    statusMessage: null,
    statusTimer: 0,
    events: []
  };
}

function rewindLoop(state: GameState): void {
  state.tick = 0;
  state.player = createPlayer(state.level);
  state.currentRecording = [];
  state.projectiles = [];
  state.plates.forEach((p) => {
    p.active = false;
  });
  state.doors.forEach((d) => {
    d.open = false;
    d.openProgress = 0;
  });
  state.generators.forEach((g) => {
    g.disabled = false;
  });
  state.laserGates.forEach((l) => {
    l.active = true;
  });
  state.turrets.forEach((t) => {
    t.angle = t.initialAngle;
    t.disabled = false;
    t.fireTimer = Math.floor((t.fireIntervalTicks ?? 75) * 0.6);
  });
  state.shiftFlash = 1.0;
}

export function triggerShift(state: GameState): void {
  if (state.levelCleared) return;

  if (state.echoes.length < state.level.maxEchoes && state.currentRecording.length > 0) {
    const idx = state.echoes.length;
    const track: EchoTrack = {
      id: idx + 1,
      frames: state.currentRecording,
      color: ECHO_COLORS[idx % ECHO_COLORS.length]
    };
    state.echoes.push(track);
    setStatus(state, `ECHO ${track.id} LOCKED`);
  } else if (state.echoes.length >= state.level.maxEchoes) {
    setStatus(state, 'MAX ECHOES — [Z] UNDO LAST OR [R] RESET');
  }

  state.events.push({ type: 'shift', x: state.player.x, y: state.player.y, color: '#00F0FF' });
  rewindLoop(state);
}

export function undoLastEcho(state: GameState): void {
  if (state.levelCleared) return;
  if (state.echoes.length > 0) {
    const removed = state.echoes.pop()!;
    setStatus(state, `ECHO ${removed.id} ERASED`);
  } else {
    setStatus(state, 'LOOP RESTARTED');
  }
  state.events.push({ type: 'undo', x: state.player.x, y: state.player.y, color: '#FF2E97' });
  rewindLoop(state);
}

export function resetLevel(state: GameState): GameState {
  const next = createLevelState(state.levelIndex);
  setStatus(next, 'TIMELINE RESET');
  next.events.push({ type: 'reset', x: next.player.x, y: next.player.y, color: '#FF3B5C' });
  return next;
}

function triggerHazardReset(state: GameState, reason: string): void {
  state.paradoxFlash = 1.0;
  setStatus(state, reason);
  state.events.push({ type: 'paradox', x: state.player.x, y: state.player.y, color: '#FF3B5C' });
  rewindLoop(state);
}

function setStatus(state: GameState, msg: string): void {
  state.statusMessage = msg;
  state.statusTimer = 110;
}

function pointInRect(x: number, y: number, r: Rect): boolean {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

function resolveCircleRect(cx: number, cy: number, r: number, rect: Rect): Vec2 {
  const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  const dx = cx - closestX;
  const dy = cy - closestY;
  const distSq = dx * dx + dy * dy;

  if (distSq >= r * r) {
    return { x: cx, y: cy };
  }

  if (distSq > 0.0001) {
    const dist = Math.sqrt(distSq);
    const overlap = r - dist;
    return {
      x: cx + (dx / dist) * overlap,
      y: cy + (dy / dist) * overlap
    };
  }

  const leftPen = cx - rect.x;
  const rightPen = rect.x + rect.w - cx;
  const topPen = cy - rect.y;
  const bottomPen = rect.y + rect.h - cy;
  const minPen = Math.min(leftPen, rightPen, topPen, bottomPen);

  if (minPen === leftPen) return { x: rect.x - r, y: cy };
  if (minPen === rightPen) return { x: rect.x + rect.w + r, y: cy };
  if (minPen === topPen) return { x: cx, y: rect.y - r };
  return { x: cx, y: rect.y + rect.h + r };
}

function resolvePhaseDoor(
  prevX: number,
  prevY: number,
  cx: number,
  cy: number,
  r: number,
  pd: PhaseDoorDef
): Vec2 {
  const closestX = Math.max(pd.x, Math.min(cx, pd.x + pd.w));
  const closestY = Math.max(pd.y, Math.min(cy, pd.y + pd.h));
  const distSq = (cx - closestX) ** 2 + (cy - closestY) ** 2;
  if (distSq >= r * r) return { x: cx, y: cy };

  // Allow passage if moving in allowDir or already past the entry edge
  if (pd.allowDir === 'right' && prevX <= pd.x + pd.w * 0.6 && cx >= prevX) return { x: cx, y: cy };
  if (pd.allowDir === 'left' && prevX >= pd.x + pd.w * 0.4 && cx <= prevX) return { x: cx, y: cy };
  if (pd.allowDir === 'down' && prevY <= pd.y + pd.h * 0.6 && cy >= prevY) return { x: cx, y: cy };
  if (pd.allowDir === 'up' && prevY >= pd.y + pd.h * 0.4 && cy <= prevY) return { x: cx, y: cy };

  return resolveCircleRect(cx, cy, r, pd);
}

function distToSegment(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

function normalizeAngle(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function hasLineOfSight(ax: number, ay: number, bx: number, by: number, blockers: Rect[]): boolean {
  const steps = Math.max(4, Math.ceil(Math.hypot(bx - ax, by - ay) / 14));
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const x = ax + (bx - ax) * t;
    const y = ay + (by - ay) * t;
    for (const r of blockers) {
      if (pointInRect(x, y, r)) return false;
    }
  }
  return true;
}

export function getEchoFrameAt(echo: EchoTrack, tick: number): EchoFrame {
  const idx = Math.min(tick, echo.frames.length - 1);
  return echo.frames[Math.max(0, idx)];
}

export function stepSimulation(state: GameState, input: InputState, progress?: RunProgress): GameState {
  if (state.shiftFlash > 0) {
    state.shiftFlash = Math.max(0, state.shiftFlash - 0.05);
  }
  if (state.paradoxFlash > 0) {
    state.paradoxFlash = Math.max(0, state.paradoxFlash - 0.05);
  }
  if (state.statusTimer > 0) {
    state.statusTimer -= 1;
    if (state.statusTimer === 0) state.statusMessage = null;
  }

  if (progress && !progress.victory && !progress.showLevelSelect && !state.levelCleared) {
    progress.totalTicks += 1;
  }

  if (state.levelCleared) {
    state.clearTimer += 1;
    if (state.clearTimer >= 75) {
      if (progress && state.levelIndex === LEVELS.length - 1) {
        progress.victory = true;
        return state;
      }
      return createLevelState(state.levelIndex + 1);
    }
    return state;
  }

  if (input.resetPressed) return resetLevel(state);
  if (input.undoPressed) {
    undoLastEcho(state);
    return state;
  }
  if (input.shiftPressed) {
    triggerShift(state);
    return state;
  }

  const p = state.player;
  const prevX = p.x;
  const prevY = p.y;
  p.aimAngle = Math.atan2(input.aimWorld.y - p.y, input.aimWorld.x - p.x);

  // Movement input
  let mx = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  let my = (input.down ? 1 : 0) - (input.up ? 1 : 0);
  const mag = Math.hypot(mx, my);
  if (mag > 0) {
    mx /= mag;
    my /= mag;
  }

  if (p.dashCooldown > 0) p.dashCooldown -= 1;
  if (p.fireCooldown > 0) p.fireCooldown -= 1;

  let dashedThisTick = false;
  if (input.dashPressed && p.dashCooldown === 0 && p.dashTimer === 0) {
    p.dashTimer = DASH_TICKS;
    p.dashCooldown = DASH_COOLDOWN_TICKS;
    if (mag > 0) {
      p.dashDirX = mx;
      p.dashDirY = my;
    } else {
      p.dashDirX = Math.cos(p.aimAngle);
      p.dashDirY = Math.sin(p.aimAngle);
    }
    dashedThisTick = true;
    state.events.push({ type: 'dash', x: p.x, y: p.y, color: '#00F0FF' });
  }

  if (p.dashTimer > 0) {
    p.vx = p.dashDirX * DASH_SPEED;
    p.vy = p.dashDirY * DASH_SPEED;
    p.dashTimer -= 1;
  } else {
    p.vx = mx * MOVE_SPEED;
    p.vy = my * MOVE_SPEED;
  }

  // Conveyors
  for (const conv of state.level.conveyors ?? []) {
    if (pointInRect(p.x, p.y, conv)) {
      p.vx += conv.vx;
      p.vy += conv.vy;
    }
  }

  p.x += p.vx * FIXED_DT;
  p.y += p.vy * FIXED_DT;

  // Collide against walls, closed doors, and one-way phase doors
  for (const wall of state.level.walls) {
    const res = resolveCircleRect(p.x, p.y, p.radius, wall);
    p.x = res.x;
    p.y = res.y;
  }
  for (const door of state.doors) {
    if (!door.open) {
      const res = resolveCircleRect(p.x, p.y, p.radius, door);
      p.x = res.x;
      p.y = res.y;
    }
  }
  for (const pd of state.level.phaseDoors ?? []) {
    const res = resolvePhaseDoor(prevX, prevY, p.x, p.y, p.radius, pd);
    p.x = res.x;
    p.y = res.y;
  }

  // Player EMP fire
  let firedThisTick = false;
  if (input.firePressed && p.fireCooldown === 0) {
    p.fireCooldown = FIRE_COOLDOWN_TICKS;
    firedThisTick = true;
    state.projectiles.push({
      x: p.x + Math.cos(p.aimAngle) * (p.radius + 6),
      y: p.y + Math.sin(p.aimAngle) * (p.radius + 6),
      vx: Math.cos(p.aimAngle) * EMP_SPEED,
      vy: Math.sin(p.aimAngle) * EMP_SPEED,
      radius: 5,
      color: '#00F0FF',
      owner: 'player'
    });
    state.events.push({ type: 'fire', x: p.x, y: p.y, color: '#00F0FF' });
  }

  // Record deterministic 60Hz frame
  state.currentRecording.push({
    x: p.x,
    y: p.y,
    aimAngle: p.aimAngle,
    fired: firedThisTick,
    dashed: dashedThisTick
  });

  // Collect active actors (player + echoes) & spawn echo EMPs
  const actors: { x: number; y: number; isPlayer: boolean }[] = [{ x: p.x, y: p.y, isPlayer: true }];
  for (const echo of state.echoes) {
    const f = getEchoFrameAt(echo, state.tick);
    actors.push({ x: f.x, y: f.y, isPlayer: false });
    if (state.tick < echo.frames.length && f.fired) {
      state.projectiles.push({
        x: f.x + Math.cos(f.aimAngle) * (PLAYER_RADIUS + 6),
        y: f.y + Math.sin(f.aimAngle) * (PLAYER_RADIUS + 6),
        vx: Math.cos(f.aimAngle) * EMP_SPEED,
        vy: Math.sin(f.aimAngle) * EMP_SPEED,
        radius: 5,
        color: echo.color,
        owner: 'echo'
      });
      state.events.push({ type: 'fire', x: f.x, y: f.y, color: echo.color });
    }
  }

  // Evaluate plates
  for (const plate of state.plates) {
    const wasActive = plate.active;
    plate.active = actors.some(
      (a) => Math.hypot(a.x - plate.x, a.y - plate.y) <= plate.radius + p.radius * 0.5
    );
    if (!wasActive && plate.active) {
      state.events.push({ type: 'plate_on', x: plate.x, y: plate.y, color: plate.color ?? '#FFB800' });
    }
  }

  // Evaluate doors (plates + generators)
  for (const door of state.doors) {
    const wasOpen = door.open;
    const platesOk = door.requiredPlates.every(
      (pid) => state.plates.find((pl) => pl.id === pid)?.active ?? false
    );
    const gensOk = (door.requiredGenerators ?? []).every(
      (gid) => state.generators.find((g) => g.id === gid)?.disabled ?? false
    );
    door.open = platesOk && gensOk;
    if (!wasOpen && door.open) {
      state.events.push({
        type: 'door_open',
        x: door.x + door.w / 2,
        y: door.y + door.h / 2,
        color: '#7BFF4F'
      });
    }
    const target = door.open ? 1 : 0;
    door.openProgress += (target - door.openProgress) * 0.25;
  }

  // Evaluate laser gates
  for (const gate of state.laserGates) {
    const disabledByPlate = gate.disabledByPlate
      ? (state.plates.find((pl) => pl.id === gate.disabledByPlate)?.active ?? false)
      : false;
    const disabledByGen = gate.disabledByGenerator
      ? (state.generators.find((g) => g.id === gate.disabledByGenerator)?.disabled ?? false)
      : false;

    if (disabledByPlate || disabledByGen) {
      gate.active = false;
    } else if (gate.cycleTicks && gate.onTicks) {
      const phase = (state.tick + (gate.phaseOffset ?? 0)) % gate.cycleTicks;
      gate.active = phase < gate.onTicks;
    } else {
      gate.active = true;
    }

    if (gate.active && distToSegment(p.x, p.y, gate.x1, gate.y1, gate.x2, gate.y2) <= p.radius + 3) {
      triggerHazardReset(state, 'LASER BREACH — LOOP REWOUND');
      return state;
    }
  }

  // Evaluate turrets
  const solidBlockers: Rect[] = [...state.level.walls, ...state.doors.filter((d) => !d.open)];
  for (const turret of state.turrets) {
    if (turret.disabled) continue;

    // Track nearest actor in line-of-sight (echoes can bait turret agro!)
    let targetActor: { x: number; y: number } | null = null;
    let bestDist = Infinity;
    for (const a of actors) {
      const d = Math.hypot(a.x - turret.x, a.y - turret.y);
      if (d < bestDist && hasLineOfSight(turret.x, turret.y, a.x, a.y, solidBlockers)) {
        bestDist = d;
        targetActor = a;
      }
    }

    if (targetActor) {
      const desired = Math.atan2(targetActor.y - turret.y, targetActor.x - turret.x);
      const diff = normalizeAngle(desired - turret.angle);
      const maxTurn = 0.045;
      turret.angle = normalizeAngle(turret.angle + Math.max(-maxTurn, Math.min(maxTurn, diff)));

      turret.fireTimer -= 1;
      if (turret.fireTimer <= 0 && Math.abs(diff) < 0.25) {
        turret.fireTimer = turret.fireIntervalTicks ?? 75;
        state.projectiles.push({
          x: turret.x + Math.cos(turret.angle) * (turret.radius + 6),
          y: turret.y + Math.sin(turret.angle) * (turret.radius + 6),
          vx: Math.cos(turret.angle) * TURRET_BOLT_SPEED,
          vy: Math.sin(turret.angle) * TURRET_BOLT_SPEED,
          radius: 5,
          color: '#FF3B5C',
          owner: 'turret'
        });
        state.events.push({ type: 'fire', x: turret.x, y: turret.y, color: '#FF3B5C' });
      }
    }
  }

  // Step projectiles & collisions
  for (let i = state.projectiles.length - 1; i >= 0; i--) {
    const proj = state.projectiles[i];
    proj.x += proj.vx * FIXED_DT;
    proj.y += proj.vy * FIXED_DT;

    // Wall / closed door hit
    if (solidBlockers.some((r) => pointInRect(proj.x, proj.y, r))) {
      state.projectiles.splice(i, 1);
      continue;
    }

    // EMP hits generator
    if (proj.owner === 'player' || proj.owner === 'echo') {
      let consumed = false;
      for (const gen of state.generators) {
        if (!gen.disabled && Math.hypot(proj.x - gen.x, proj.y - gen.y) <= gen.radius + proj.radius) {
          gen.disabled = true;
          consumed = true;
          state.events.push({ type: 'emp_hit', x: gen.x, y: gen.y, color: '#FFB800' });
          setStatus(state, `GENERATOR ${gen.id} OFFLINE`);
          break;
        }
      }
      if (consumed) {
        state.projectiles.splice(i, 1);
        continue;
      }

      // EMP hits turret (blocked by front ±75 deg shield, disables from behind)
      for (const turret of state.turrets) {
        if (!turret.disabled && Math.hypot(proj.x - turret.x, proj.y - turret.y) <= turret.radius + proj.radius) {
          const hitAngle = Math.atan2(proj.y - turret.y, proj.x - turret.x);
          const relAngle = Math.abs(normalizeAngle(hitAngle - turret.angle));
          if (relAngle <= Math.PI * 0.42) {
            // Deflected by front shield
            state.events.push({ type: 'fire', x: proj.x, y: proj.y, color: '#00F0FF' });
          } else {
            turret.disabled = true;
            state.events.push({ type: 'emp_hit', x: turret.x, y: turret.y, color: '#7BFF4F' });
            setStatus(state, `TURRET ${turret.id} DISABLED`);
          }
          consumed = true;
          break;
        }
      }
      if (consumed) {
        state.projectiles.splice(i, 1);
        continue;
      }
    }

    // Echo EMP hits player -> TEMPORAL PARADOX!
    if (proj.owner === 'echo' && Math.hypot(proj.x - p.x, proj.y - p.y) <= p.radius + proj.radius) {
      triggerHazardReset(state, 'TEMPORAL PARADOX — HIT BY OWN ECHO');
      return state;
    }

    // Turret bolt hits player -> loop reset
    if (proj.owner === 'turret' && Math.hypot(proj.x - p.x, proj.y - p.y) <= p.radius + proj.radius) {
      triggerHazardReset(state, 'TURRET HIT — LOOP REWOUND');
      return state;
    }
  }

  // Check goal
  const distToGoal = Math.hypot(p.x - state.level.goal.x, p.y - state.level.goal.y);
  if (distToGoal <= state.level.goal.radius + p.radius * 0.4) {
    state.levelCleared = true;
    state.clearTimer = 0;
    if (progress) {
      progress.cleared[state.levelIndex] = true;
      const used = state.echoes.length;
      const prev = progress.bestEchoes[state.levelIndex];
      if (prev === null || used < prev) {
        progress.bestEchoes[state.levelIndex] = used;
      }
    }
    setStatus(state, 'VAULT BREACHED');
    state.events.push({ type: 'clear', x: state.level.goal.x, y: state.level.goal.y, color: '#7BFF4F' });
    return state;
  }

  state.tick += 1;
  if (state.tick >= state.maxTicks) {
    triggerShift(state);
  }

  return state;
}
