import { SoundEngine } from './audio';
import { FIXED_DT, createLevelState, getEchoFrameAt, stepSimulation } from './engine';
import { LEVELS, WORLD_HEIGHT, WORLD_WIDTH } from './levels';
import { getLevelCardRect, renderGame } from './renderer';
import { InputState, RunProgress } from './types';
import { VfxSystem } from './vfx';

const canvas = document.getElementById('game') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;

canvas.width = WORLD_WIDTH;
canvas.height = WORLD_HEIGHT;

function resizeCanvas(): void {
  const scale = Math.min(window.innerWidth / WORLD_WIDTH, window.innerHeight / WORLD_HEIGHT);
  canvas.style.width = `${Math.floor(WORLD_WIDTH * scale)}px`;
  canvas.style.height = `${Math.floor(WORLD_HEIGHT * scale)}px`;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

const sound = new SoundEngine();
const vfx = new VfxSystem();

function createProgress(showTitle = false): RunProgress {
  return {
    totalTicks: 0,
    cleared: LEVELS.map(() => false),
    bestEchoes: LEVELS.map(() => null),
    victory: false,
    showLevelSelect: false,
    showTitle
  };
}

let progress = createProgress(true);
let state = createLevelState(0);

const keys = new Set<string>();
const pendingEdge = {
  dash: false,
  fire: false,
  shift: false,
  undo: false,
  reset: false
};
const aimWorld = { x: WORLD_WIDTH / 2, y: WORLD_HEIGHT / 2 };

function jumpToLevel(idx: number): void {
  state = createLevelState(idx);
  progress.showLevelSelect = false;
  progress.victory = false;
  vfx.particles = [];
}

window.addEventListener('keydown', (e) => {
  sound.unlock();
  const code = e.code;
  if (
    code === 'Space' ||
    code === 'ShiftLeft' ||
    code === 'ShiftRight' ||
    code === 'Tab' ||
    code.startsWith('Arrow')
  ) {
    e.preventDefault();
  }

  if (!keys.has(code)) {
    if (progress.showTitle) {
      if (code === 'Enter' || code === 'Space' || code === 'ShiftLeft' || code === 'ShiftRight') {
        progress.showTitle = false;
        sound.playShift();
      }
      keys.add(code);
      return;
    }

    if (code === 'Tab' || code === 'KeyL') {
      progress.showLevelSelect = !progress.showLevelSelect;
    } else if (code === 'Escape' && progress.showLevelSelect) {
      progress.showLevelSelect = false;
    } else if (progress.showLevelSelect && /^Digit[0-9]$/.test(code)) {
      const num = Number(code.replace('Digit', ''));
      const idx = num === 0 ? 9 : num - 1;
      if (idx < LEVELS.length) jumpToLevel(idx);
    } else if (progress.victory && (code === 'Enter' || code === 'KeyR')) {
      progress = createProgress();
      state = createLevelState(0);
      vfx.particles = [];
    } else if (!progress.showLevelSelect && !progress.victory) {
      if (code === 'ShiftLeft' || code === 'ShiftRight' || code === 'KeyE') {
        pendingEdge.shift = true;
      } else if (code === 'Space') {
        pendingEdge.dash = true;
      } else if (code === 'KeyZ' || code === 'Backspace') {
        pendingEdge.undo = true;
      } else if (code === 'KeyR') {
        pendingEdge.reset = true;
      }
    }

    if (code === 'KeyM') {
      sound.toggleMute();
    }
  }
  keys.add(code);
});

window.addEventListener('keyup', (e) => {
  keys.delete(e.code);
});

canvas.addEventListener('mousemove', (e) => {
  const rect = canvas.getBoundingClientRect();
  aimWorld.x = ((e.clientX - rect.left) / rect.width) * WORLD_WIDTH;
  aimWorld.y = ((e.clientY - rect.top) / rect.height) * WORLD_HEIGHT;
});

canvas.addEventListener('mousedown', (e) => {
  sound.unlock();
  const rect = canvas.getBoundingClientRect();
  const wx = ((e.clientX - rect.left) / rect.width) * WORLD_WIDTH;
  const wy = ((e.clientY - rect.top) / rect.height) * WORLD_HEIGHT;

  if (progress.showTitle) {
    progress.showTitle = false;
    sound.playShift();
    return;
  }

  if (progress.showLevelSelect && e.button === 0) {
    for (let i = 0; i < LEVELS.length; i++) {
      const r = getLevelCardRect(i);
      if (wx >= r.x && wx <= r.x + r.w && wy >= r.y && wy <= r.y + r.h) {
        jumpToLevel(i);
        return;
      }
    }
    return;
  }

  if (e.button === 0) pendingEdge.fire = true;
  if (e.button === 2) pendingEdge.dash = true;
});

canvas.addEventListener('contextmenu', (e) => e.preventDefault());

function buildInput(): InputState {
  const input: InputState = {
    up: keys.has('KeyW') || keys.has('ArrowUp'),
    down: keys.has('KeyS') || keys.has('ArrowDown'),
    left: keys.has('KeyA') || keys.has('ArrowLeft'),
    right: keys.has('KeyD') || keys.has('ArrowRight'),
    aimWorld: { x: aimWorld.x, y: aimWorld.y },
    dashPressed: pendingEdge.dash,
    firePressed: pendingEdge.fire,
    shiftPressed: pendingEdge.shift,
    undoPressed: pendingEdge.undo,
    resetPressed: pendingEdge.reset
  };
  pendingEdge.dash = false;
  pendingEdge.fire = false;
  pendingEdge.shift = false;
  pendingEdge.undo = false;
  pendingEdge.reset = false;
  return input;
}

function processEvents(): void {
  while (state.events.length > 0) {
    const ev = state.events.shift()!;
    const x = ev.x ?? state.player.x;
    const y = ev.y ?? state.player.y;
    const color = ev.color ?? '#00F0FF';

    switch (ev.type) {
      case 'shift':
        sound.playShift();
        vfx.addShake(10);
        vfx.spawnBurst(x, y, color, 24, 280);
        break;
      case 'dash':
        sound.playDash();
        vfx.addShake(4);
        vfx.spawnBurst(x, y, color, 10, 160);
        break;
      case 'plate_on':
        sound.playPlateOn();
        vfx.spawnBurst(x, y, color, 12, 140);
        break;
      case 'door_open':
        sound.playDoorOpen();
        vfx.addShake(5);
        vfx.spawnBurst(x, y, '#7BFF4F', 16, 180);
        break;
      case 'undo':
        sound.playUndo();
        vfx.addShake(6);
        vfx.spawnBurst(x, y, color, 14, 200);
        break;
      case 'reset':
        sound.playUndo();
        vfx.addShake(8);
        break;
      case 'clear':
        sound.playClear();
        vfx.addShake(12);
        vfx.spawnBurst(x, y, '#7BFF4F', 36, 320);
        break;
      case 'fire':
        sound.playFire();
        vfx.spawnBurst(x, y, color, 5, 110);
        break;
      case 'emp_hit':
        sound.playEmpHit();
        vfx.addShake(8);
        vfx.spawnBurst(x, y, color, 20, 240);
        break;
      case 'paradox':
        sound.playParadox();
        vfx.addShake(15);
        vfx.spawnBurst(x, y, '#FF3B5C', 28, 300);
        break;
    }
  }
}

let lastTime = performance.now();
let accumulator = 0;

function frame(now: number): void {
  const delta = Math.min((now - lastTime) / 1000, 0.1);
  lastTime = now;
  accumulator += delta;

  while (accumulator >= FIXED_DT) {
    if (!progress.showTitle && !progress.showLevelSelect && !progress.victory) {
      state = stepSimulation(state, buildInput(), progress);
      processEvents();

      if (state.tick % 2 === 0) {
        if (Math.hypot(state.player.vx, state.player.vy) > 40) {
          vfx.spawnTrail(state.player.x, state.player.y, '#00F0FF');
        }
        for (const echo of state.echoes) {
          const f = getEchoFrameAt(echo, state.tick);
          if (f.dashed) {
            vfx.spawnBurst(f.x, f.y, echo.color, 8, 130);
          }
        }
      }
    }

    vfx.update(FIXED_DT);
    accumulator -= FIXED_DT;
  }

  sound.tickMusic(state.echoes.length, state.levelCleared || progress.showLevelSelect || progress.victory);
  renderGame(ctx, state, aimWorld, vfx, sound.isMuted(), progress);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
