import type { Group } from 'three';
import type { Lights, Model } from './turntable';

export type Time = 'morning' | 'day' | 'sunset' | 'night';
/** The state of the office is plain JavaScript. A stage only sets a few parts. */
export interface OfficeState {
  now: Date;
  reduceMotion: boolean;
  time: Time;
  channel: string;
  ps4: boolean;
  [key: string]: unknown;
}
export interface Piece {
  name: string;
  /** Turns it on or off, for a piece that does something */
  on?: (state: OfficeState, on: boolean, now: number) => void;
  /** A button instead of a switch */
  act?: string;
  /** It follows the channel of the TV */
  channel?: boolean;
  /** The only time of day that it is there */
  time?: Time;
}
export type PieceId =
  | 'desk'
  | 'chair'
  | 'couch'
  | 'table'
  | 'plant'
  | 'lamp'
  | 'cabinet'
  | 'bench'
  | 'media'
  | 'computer'
  | 'portrait'
  | 'laptop'
  | 'mini'
  | 'kvm'
  | 'keyboard'
  | 'lights'
  | 'music'
  | 'coffee'
  | 'tv'
  | 'ps4'
  | 'handheld'
  | 'gamepad'
  | 'pegboard'
  | 'window'
  | 'board'
  | 'calendar'
  | 'clock'
  | 'robot'
  | 'hanging'
  | 'door'
  | 'bag'
  | 'shell'
  | 'fan'
  | 'aircon'
  | 'switcher';
export const pieces: Record<PieceId, Piece>;
export const roomSize: { width: number; height: number };
export function newState(options?: {
  time?: Time;
  on?: boolean;
  still?: boolean;
}): OfficeState;
type Make = (root: Group, lights: Lights) => Model;
export function buildPiece(id: PieceId, state: OfficeState): Make;
export function buildHammy(hammy: {
  time: Time;
  at: (now: number) => { mood: string; age: number };
}): Make;
export function drawPiece(
  id: PieceId,
  ctx: CanvasRenderingContext2D,
  state: OfficeState,
  now: number,
  sheet?: HTMLImageElement,
): void;

export const sheet: { cell: number; columns: number; count: number };
export const moods: string[];
/** The sprite’s left and top on the sheet and its lift above the ground */
export function spriteAt(
  mood: string,
  age: number,
  yaw?: number,
): [left: number, top: number, hop: number];
export function stride(mood: 'walk' | 'run' | 'sprint' | 'carrySeeds'): {
  period: number;
  frames: { time: number; grounded: number }[];
};
export function sunbath(state: OfficeState): void;
/** The moment that shows a mood best when nothing moves */
export const tellingAge: Record<string, number | undefined>;
export const furColors: Record<string, string>;
export const channelColor: Record<string, string>;
/** Sky, ground and sun colors of each time of day, then their two strengths */
export const schemes: Record<
  Time,
  [string, string, string, ambient: number, direct: number]
>;

export function icon(name: string): string;
export const iconNames: string[];
export function landscape(canvas: HTMLCanvasElement, night: boolean): void;
/** What Hammy says about one step of a first visit */
export function tipText(
  step: 'touch' | 'look' | 'start',
  input?: { finger?: boolean; still?: boolean },
): string;
export const collection: { shelf: string; title: string; text: string }[];
export const cardSize: { width: number; height: number };
export function drawCard(index: number, ctx: CanvasRenderingContext2D): void;
export const raceSize: { width: number; height: number };
export function drawRace(ctx: CanvasRenderingContext2D, now: number): void;
export const racers: string[];
export const racerSize: { width: number; height: number };
export interface Racer {
  racer: string;
  color: number;
  view: 'chase' | 'overhead';
  side: number;
  /** Degrees. At 180 it faces the camera. */
  turn: number;
  spin?: boolean;
  time: Time;
  empty: boolean;
}
export function drawRacer(
  ctx: CanvasRenderingContext2D,
  now: number,
  look: Racer,
): void;

export const sights: string[];
export const areas: string[];
export interface Scene {
  sight: string;
  area: string;
  weather: 'clear' | 'rain' | 'mist';
  hearts: number;
  time: Time;
  view: 'chase' | 'overhead';
}
export type SceneRace = { readonly lives: number };
export function raceScene(
  scene: Pick<Scene, 'sight' | 'area' | 'weather' | 'hearts'>,
): SceneRace;
export function drawScene(
  ctx: CanvasRenderingContext2D,
  now: number,
  race: SceneRace,
  look: Pick<Scene, 'time' | 'view'>,
): void;
export interface RoadMap {
  area: string;
  sign:
    | 'nothing'
    | 'traffic jam'
    | 'road works'
    | 'checkpoint'
    | 'jeepney fiesta'
    | 'carabao crossing'
    | 'sharp bend';
  away: number;
  rival: boolean;
}
export const mapSize: { width: number; height: number };
export function drawMap(ctx: CanvasRenderingContext2D, map: RoadMap): void;

/** Sends the chair up, and says how many milliseconds that takes */
export function launchChair(state: OfficeState): number;
export function blow(state: OfficeState, key?: 'aircon' | 'fan'): void;

export function createRoom(
  parent: HTMLElement,
  state: OfficeState,
  view: '2d' | '3d',
  onLost?: () => void,
): {
  rotate: (direction: 1 | -1) => boolean;
  recenter: () => void;
  restChair: () => void;
  refresh: () => void;
  dispose: () => void;
};

export function drawIgnition(root: ShadowRoot, time: Time): void;
