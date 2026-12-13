export type Difficulty = 'kolay' | 'orta' | 'zor' | 'serbest';

export type MapId =
  | 'acik-sehir'
  | 'kolay-1'
  | 'kolay-2'
  | 'kolay-3'
  | 'orta-1'
  | 'orta-2'
  | 'orta-3'
  | 'zor-1'
  | 'zor-2'
  | 'zor-3';

export type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'VICTORY';

export interface Platform3D {
  id: string;
  x: number;
  topY: number;
  z: number;
  w: number;
  h: number;
  d: number;
  kind?: 'rooftop' | 'bridge' | 'duct' | 'wall';
  moveX?: number;
  moveY?: number;
  moveZ?: number;
  speed?: number;
  crumbling?: boolean;
  crumbleDelay?: number;
}

export interface Ramp3D {
  id: string;
  x: number;
  bottomY: number;
  topY: number;
  z: number;
  w: number;
  d: number;
  dir: 'north' | 'south' | 'east' | 'west';
}

export interface CarSpawn3D {
  id: string;
  x: number;
  y: number;
  z: number;
  yaw: number;
  color: string;
}

export interface Hazard3D {
  id: string;
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  d: number;
  kind: 'spikes' | 'laser';
}

export interface SpringPad3D {
  id: string;
  x: number;
  y: number;
  z: number;
  w: number;
  d: number;
  power?: number;
}

export interface Checkpoint3D {
  id: string;
  x: number;
  y: number;
  z: number;
  label: string;
}

export interface Collectible3D {
  id: string;
  x: number;
  y: number;
  z: number;
}

export interface LevelTheme3D {
  skyTop: string;
  skyHorizon: string;
  fogColor: string;
  fogDensity: number;
  sunColor: string;
  sunIntensity: number;
  hemiSky: string;
  hemiGround: string;
  rooftopColor: string;
  buildingColor: string;
  bridgeColor: string;
  accentColor: string;
  cityColor: string;
  windowGlow: string;
}

export interface LevelData3D {
  id: MapId;
  difficulty: Difficulty;
  difficultyLabel: string;
  orderLabel: string;
  name: string;
  environmentTag: string;
  description: string;
  badgeText: string;
  parTime: number;
  fallLimit: number;
  startPos: [number, number, number];
  finishPos: [number, number, number];
  theme: LevelTheme3D;
  platforms: Platform3D[];
  ramps: Ramp3D[];
  cars: CarSpawn3D[];
  hazards: Hazard3D[];
  springs: SpringPad3D[];
  checkpoints: Checkpoint3D[];
  collectibles: Collectible3D[];
}

export interface BestRecord {
  bestTime: number | null;
  bestScore: number;
  stars: number;
  completions: number;
}

export type RecordsMap = Record<MapId, BestRecord>;

export interface HudSnapshot {
  elapsedTime: number;
  progress: number;
  score: number;
  collectedCount: number;
  totalCollectibles: number;
  checkpointsReached: number;
  totalCheckpoints: number;
  attempts: number;
  speedKmh: number;
  isWallRunning: boolean;
  isSliding: boolean;
  pointerLocked: boolean;
  inCar: boolean;
  nearCar: boolean;
  nitroPct: number;
  onStreetLevel: boolean;
}

export interface RunResult {
  mapId: MapId;
  difficulty: Difficulty;
  elapsedTime: number;
  score: number;
  collectedCount: number;
  totalCollectibles: number;
  attempts: number;
  stars: number;
  isNewBestTime: boolean;
  isNewBestScore: boolean;
}
