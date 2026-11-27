import { LevelDef, Rect } from './types';

export const WORLD_WIDTH = 960;
export const WORLD_HEIGHT = 600;
const WALL_T = 24;

function borderWalls(): Rect[] {
  return [
    { x: 0, y: 0, w: WORLD_WIDTH, h: WALL_T },
    { x: 0, y: WORLD_HEIGHT - WALL_T, w: WORLD_WIDTH, h: WALL_T },
    { x: 0, y: 0, w: WALL_T, h: WORLD_HEIGHT },
    { x: WORLD_WIDTH - WALL_T, y: 0, w: WALL_T, h: WORLD_HEIGHT }
  ];
}

export const LEVELS: LevelDef[] = [
  {
    id: 1,
    name: '01 // FIRST ECHO',
    subtitle: 'Stand on plate A, press SHIFT, then walk through while your echo holds it.',
    maxEchoes: 2,
    loopSeconds: 8,
    spawn: { x: 140, y: 320 },
    goal: { x: 820, y: 320, radius: 26 },
    walls: [
      ...borderWalls(),
      { x: 520, y: WALL_T, w: 28, h: 230 },
      { x: 520, y: 386, w: 28, h: 190 }
    ],
    plates: [{ id: 'A', x: 300, y: 180, radius: 26, color: '#FFB800' }],
    doors: [{ x: 524, y: 254, w: 20, h: 132, requiredPlates: ['A'] }]
  },
  {
    id: 2,
    name: '02 // DUAL LOCK',
    subtitle: 'Two security nodes. Coordinate two echoes to unseal the vault.',
    maxEchoes: 3,
    loopSeconds: 8,
    spawn: { x: 120, y: 320 },
    goal: { x: 840, y: 320, radius: 26 },
    walls: [
      ...borderWalls(),
      { x: 360, y: 220, w: 28, h: 200 },
      { x: 600, y: WALL_T, w: 28, h: 236 },
      { x: 600, y: 380, w: 28, h: 196 }
    ],
    plates: [
      { id: 'A', x: 240, y: 150, radius: 24, color: '#FFB800' },
      { id: 'B', x: 480, y: 490, radius: 24, color: '#FF2E97' }
    ],
    doors: [{ x: 604, y: 260, w: 20, h: 120, requiredPlates: ['A', 'B'] }]
  },
  {
    id: 3,
    name: '03 // LASER TIMING',
    subtitle: 'Dash past the cyclic beam while an echo holds plate A to drop the exit laser.',
    maxEchoes: 2,
    loopSeconds: 8,
    spawn: { x: 110, y: 330 },
    goal: { x: 850, y: 330, radius: 26 },
    walls: [
      ...borderWalls(),
      { x: 360, y: WALL_T, w: 28, h: 220 },
      { x: 360, y: 410, w: 28, h: 166 },
      { x: 680, y: WALL_T, w: 28, h: 230 },
      { x: 680, y: 400, w: 28, h: 176 }
    ],
    plates: [{ id: 'A', x: 220, y: 160, radius: 24, color: '#FFB800' }],
    doors: [],
    laserGates: [
      { id: 'L1', x1: 374, y1: 244, x2: 374, y2: 410, cycleTicks: 150, onTicks: 80, phaseOffset: 0 },
      { id: 'L2', x1: 694, y1: 254, x2: 694, y2: 400, disabledByPlate: 'A' }
    ]
  },
  {
    id: 4,
    name: '04 // BLIND SPOT',
    subtitle: 'Turret shields block front EMPs. Bait its aim with an echo, then flank from behind.',
    maxEchoes: 3,
    loopSeconds: 9,
    spawn: { x: 120, y: 330 },
    goal: { x: 840, y: 330, radius: 26 },
    walls: [
      ...borderWalls(),
      { x: 280, y: 240, w: 28, h: 180 },
      { x: 680, y: WALL_T, w: 28, h: 236 },
      { x: 680, y: 380, w: 28, h: 196 }
    ],
    plates: [],
    doors: [{ x: 684, y: 260, w: 20, h: 120, requiredPlates: [], requiredGenerators: ['1'] }],
    generators: [{ id: '1', x: 590, y: 145, radius: 20 }],
    turrets: [{ id: 'T1', x: 500, y: 330, radius: 18, initialAngle: Math.PI, fireIntervalTicks: 65 }]
  },
  {
    id: 5,
    name: '05 // PHASE VAULT',
    subtitle: 'One-way phase doors lock behind you. Send an echo inside to hold plate A.',
    maxEchoes: 2,
    loopSeconds: 8,
    spawn: { x: 120, y: 330 },
    goal: { x: 840, y: 170, radius: 26 },
    walls: [
      ...borderWalls(),
      // Lower trap room for plate A
      { x: 300, y: 340, w: 28, h: 100 },
      { x: 300, y: 520, w: 28, h: 56 },
      { x: 300, y: 340, w: 280, h: 24 },
      { x: 552, y: 340, w: 28, h: 236 },
      // Upper exit wall
      { x: 660, y: WALL_T, w: 28, h: 100 },
      { x: 660, y: 240, w: 28, h: 336 }
    ],
    phaseDoors: [{ x: 304, y: 440, w: 20, h: 80, allowDir: 'right' }],
    plates: [{ id: 'A', x: 440, y: 460, radius: 24, color: '#FFB800' }],
    doors: [{ x: 664, y: 124, w: 20, h: 116, requiredPlates: ['A'] }]
  },
  {
    id: 6,
    name: '06 // CONVEYOR GRID',
    subtitle: 'Ride the boost lane to snipe G:1 while an echo holds A against the drift.',
    maxEchoes: 3,
    loopSeconds: 9,
    spawn: { x: 110, y: 330 },
    goal: { x: 850, y: 330, radius: 26 },
    walls: [
      ...borderWalls(),
      { x: 460, y: 240, w: 28, h: 180 },
      { x: 700, y: WALL_T, w: 28, h: 230 },
      { x: 700, y: 400, w: 28, h: 176 }
    ],
    conveyors: [
      { x: 200, y: 120, w: 240, h: 90, vx: 150, vy: 0 },
      { x: 200, y: 440, w: 260, h: 90, vx: -135, vy: 0 }
    ],
    plates: [{ id: 'A', x: 350, y: 485, radius: 24, color: '#FFB800' }],
    generators: [{ id: '1', x: 580, y: 150, radius: 20 }],
    doors: [{ x: 704, y: 254, w: 20, h: 146, requiredPlates: ['A'], requiredGenerators: ['1'] }]
  },
  {
    id: 7,
    name: '07 // SNIPER LINE',
    subtitle: 'Disable G:1 through the north corridor, hold A in the south, and breach.',
    maxEchoes: 3,
    loopSeconds: 9,
    spawn: { x: 110, y: 330 },
    goal: { x: 850, y: 330, radius: 26 },
    walls: [
      ...borderWalls(),
      { x: 280, y: 220, w: 260, h: 24 },
      { x: 280, y: 410, w: 260, h: 24 },
      { x: 660, y: WALL_T, w: 28, h: 230 },
      { x: 660, y: 400, w: 28, h: 176 }
    ],
    phaseDoors: [{ x: 280, y: 120, w: 20, h: 100, allowDir: 'right' }],
    plates: [{ id: 'A', x: 410, y: 500, radius: 24, color: '#FF2E97' }],
    generators: [{ id: '1', x: 560, y: 140, radius: 20 }],
    doors: [{ x: 664, y: 254, w: 20, h: 146, requiredPlates: ['A'] }],
    laserGates: [{ id: 'L1', x1: 760, y1: 230, x2: 760, y2: 430, disabledByGenerator: '1' }]
  },
  {
    id: 8,
    name: '08 // CROSSFIRE',
    subtitle: 'Two turrets guard the dual-plate vault. Bait, flank, and synchronize.',
    maxEchoes: 3,
    loopSeconds: 10,
    spawn: { x: 110, y: 330 },
    goal: { x: 850, y: 330, radius: 26 },
    walls: [
      ...borderWalls(),
      { x: 260, y: 240, w: 24, h: 180 },
      { x: 690, y: WALL_T, w: 28, h: 236 },
      { x: 690, y: 380, w: 28, h: 196 }
    ],
    plates: [
      { id: 'A', x: 480, y: 140, radius: 24, color: '#FFB800' },
      { id: 'B', x: 480, y: 500, radius: 24, color: '#FF2E97' }
    ],
    doors: [{ x: 694, y: 260, w: 20, h: 120, requiredPlates: ['A', 'B'] }],
    turrets: [
      { id: 'T1', x: 480, y: 245, radius: 18, initialAngle: Math.PI, fireIntervalTicks: 70 },
      { id: 'T2', x: 480, y: 405, radius: 18, initialAngle: Math.PI, fireIntervalTicks: 70 }
    ]
  },
  {
    id: 9,
    name: '09 // OVERDRIVE',
    subtitle: 'Shut down both generators and hold plate A while dodging cyclic lasers.',
    maxEchoes: 3,
    loopSeconds: 10,
    spawn: { x: 105, y: 330 },
    goal: { x: 855, y: 330, radius: 26 },
    walls: [
      ...borderWalls(),
      { x: 340, y: WALL_T, w: 24, h: 200 },
      { x: 340, y: 410, w: 24, h: 166 },
      { x: 680, y: WALL_T, w: 28, h: 230 },
      { x: 680, y: 400, w: 28, h: 176 }
    ],
    conveyors: [{ x: 410, y: 260, w: 200, h: 140, vx: 130, vy: 0 }],
    plates: [{ id: 'A', x: 220, y: 495, radius: 24, color: '#FFB800' }],
    generators: [
      { id: '1', x: 230, y: 145, radius: 19 },
      { id: '2', x: 560, y: 495, radius: 19 }
    ],
    doors: [{ x: 684, y: 254, w: 20, h: 146, requiredPlates: ['A'], requiredGenerators: ['1', '2'] }],
    laserGates: [
      { id: 'L1', x1: 352, y1: 224, x2: 352, y2: 410, cycleTicks: 140, onTicks: 70, phaseOffset: 20 }
    ]
  },
  {
    id: 10,
    name: '10 // THE CORE',
    subtitle: 'Final heist: 3 synchronized echoes to disable G:1, hold A & B, and claim the Core.',
    maxEchoes: 3,
    loopSeconds: 10,
    spawn: { x: 105, y: 330 },
    goal: { x: 855, y: 330, radius: 28 },
    walls: [
      ...borderWalls(),
      { x: 280, y: 220, w: 24, h: 220 },
      { x: 520, y: WALL_T, w: 24, h: 170 },
      { x: 520, y: 440, w: 24, h: 136 },
      { x: 710, y: WALL_T, w: 28, h: 236 },
      { x: 710, y: 394, w: 28, h: 182 }
    ],
    phaseDoors: [{ x: 714, y: 260, w: 20, h: 134, allowDir: 'right' }],
    plates: [
      { id: 'A', x: 390, y: 140, radius: 24, color: '#FFB800' },
      { id: 'B', x: 390, y: 505, radius: 24, color: '#FF2E97' }
    ],
    generators: [{ id: '1', x: 615, y: 140, radius: 20 }],
    doors: [{ x: 524, y: 194, w: 20, h: 246, requiredPlates: ['A', 'B'] }],
    laserGates: [{ id: 'L1', x1: 650, y1: 236, x2: 650, y2: 414, disabledByGenerator: '1' }],
    turrets: [{ id: 'T1', x: 430, y: 330, radius: 18, initialAngle: Math.PI, fireIntervalTicks: 65 }]
  }
];
