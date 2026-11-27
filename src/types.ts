import type { GameEvent } from './audio';

export interface Vec2 {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Recorded at a strict 60Hz fixed timestep for deterministic echo playback. */
export interface EchoFrame {
  x: number;
  y: number;
  aimAngle: number;
  fired: boolean;
  dashed: boolean;
}

export interface EchoTrack {
  id: number;
  frames: EchoFrame[];
  color: string;
}

export interface InputState {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  aimWorld: Vec2;
  dashPressed: boolean;
  firePressed: boolean;
  shiftPressed: boolean;
  undoPressed: boolean;
  resetPressed: boolean;
}

export interface PlateDef {
  id: string;
  x: number;
  y: number;
  radius: number;
  color?: string;
}

export interface DoorDef {
  x: number;
  y: number;
  w: number;
  h: number;
  /** All listed plate IDs must be held down simultaneously to open this door. */
  requiredPlates: string[];
  /** All listed generator IDs must be disabled to open this door. */
  requiredGenerators?: string[];
}

export interface GeneratorDef {
  id: string;
  x: number;
  y: number;
  radius: number;
}

export interface LaserGateDef {
  id: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  /** Optional cyclic timing (in 60Hz ticks). If omitted, stays on unless disabled. */
  cycleTicks?: number;
  onTicks?: number;
  phaseOffset?: number;
  /** Disabled when any listed plate is active or generator is disabled. */
  disabledByPlate?: string;
  disabledByGenerator?: string;
}

export interface TurretDef {
  id: string;
  x: number;
  y: number;
  radius: number;
  initialAngle: number;
  fireIntervalTicks?: number;
}

export type CardinalDir = 'up' | 'down' | 'left' | 'right';

export interface PhaseDoorDef {
  x: number;
  y: number;
  w: number;
  h: number;
  allowDir: CardinalDir;
}

export interface ConveyorDef {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
}

export interface LevelDef {
  id: number;
  name: string;
  subtitle: string;
  maxEchoes: number;
  loopSeconds: number;
  spawn: Vec2;
  goal: { x: number; y: number; radius: number };
  walls: Rect[];
  plates: PlateDef[];
  doors: DoorDef[];
  generators?: GeneratorDef[];
  laserGates?: LaserGateDef[];
  turrets?: TurretDef[];
  phaseDoors?: PhaseDoorDef[];
  conveyors?: ConveyorDef[];
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  aimAngle: number;
  dashTimer: number;
  dashCooldown: number;
  dashDirX: number;
  dashDirY: number;
  fireCooldown: number;
}

export interface Projectile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  owner: 'player' | 'echo' | 'turret';
}

export interface RuntimeGenerator extends GeneratorDef {
  disabled: boolean;
}

export interface RuntimeLaserGate extends LaserGateDef {
  active: boolean;
}

export interface RuntimeTurret extends TurretDef {
  angle: number;
  disabled: boolean;
  fireTimer: number;
}

export interface RuntimePlate extends PlateDef {
  active: boolean;
}

export interface RuntimeDoor extends DoorDef {
  open: boolean;
  openProgress: number; // 0 = closed, 1 = open
}

export interface GameState {
  levelIndex: number;
  level: LevelDef;
  tick: number;
  maxTicks: number;
  player: PlayerState;
  currentRecording: EchoFrame[];
  echoes: EchoTrack[];
  plates: RuntimePlate[];
  doors: RuntimeDoor[];
  generators: RuntimeGenerator[];
  laserGates: RuntimeLaserGate[];
  turrets: RuntimeTurret[];
  projectiles: Projectile[];
  levelCleared: boolean;
  clearTimer: number;
  shiftFlash: number;
  paradoxFlash: number;
  statusMessage: string | null;
  statusTimer: number;
  events: GameEvent[];
}

export interface RunProgress {
  totalTicks: number;
  cleared: boolean[];
  bestEchoes: (number | null)[];
  victory: boolean;
  showLevelSelect: boolean;
  showTitle: boolean;
}
