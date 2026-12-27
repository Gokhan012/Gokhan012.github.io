import type { FaceState } from "./contract";
import type { Rgb, TimeOfDay } from "./math";

export interface Pose {
  // Eye shape and lids: eyeWidth/eyeHeight scale (1 = normal), lid/lidRight cover (0..1), eyeAngle tilt (-0.5..0.5 rad)
  eyeWidth: number;
  eyeHeight: number;
  lid: number;
  lidRight: number;
  eyeAngle: number;
  // Eye expression: happy/sleep blend (0..1), shine scale (0..1.5), crossEye inward shift (0..1)
  happy: number;
  sleep: number;
  shine: number;
  crossEye: number;
  // Eyebrows: browY vertical offset (units), browAngle tilt (rad), browDiff right-minus-left (units), browVis opacity (0..1)
  browY: number;
  browAngle: number;
  browDiff: number;
  browVis: number;
  // Gaze and head transform: gazeX/gazeY (-1..1), tilt (rad), headX/headY (-1..1), stretch/scale factor (1 = normal)
  gazeX: number;
  gazeY: number;
  tilt: number;
  headX: number;
  headY: number;
  stretch: number;
  scale: number;
  // Mouth: mouthWidth half-width (units), mouthCurve curve (-5..6), mouthOpen height (0..12), mouthVis opacity (0..1)
  mouthWidth: number;
  mouthCurve: number;
  mouthOpen: number;
  mouthVis: number;
  // Face accents: cheek blush (0..2), reflect/puff/sweat/night overlay strengths (0..1)
  cheek: number;
  reflect: number;
  puff: number;
  sweat: number;
  night: number;
  // Special details: eyeSpin (rad), magnifier/binoculars zoom (0..1), teeth/tongue/quiver blend (0..1)
  eyeSpin: number;
  magnifier: number;
  binoculars: number;
  teeth: number;
  tongue: number;
  quiver: number;
}

export type PoseKey = keyof Pose;

export type DrawItemId =
  | "can"
  | "apple"
  | "cup"
  | "orange"
  | "ball"
  | "teddy"
  | "book"
  | "banana";

export type InternalActId =
  | "greet"
  | "dance"
  | "disco"
  | "coffee"
  | "juggle"
  | "heart"
  | "bubblegum"
  | "butterfly"
  | "clap"
  | "robotDance"
  | "snowflake"
  | "yawn"
  | "newYear"
  | "grumpy"
  | "bored"
  | "lookAround"
  | "browDance"
  | "puffCheeks"
  | "sniff"
  | "stretch"
  | "beat"
  | "tongueOut"
  | "chinRest"
  | "pointAtYou"
  | "thumbsUp"
  | "whistle"
  | "fly"
  | "binoculars"
  | "music"
  | "doze"
  | "read"
  | "daydream"
  | "waltz"
  | "folkDance"
  | "rain"
  | "dust"
  | "cat"
  | "holdLaugh";

export type EmotionId = "joy" | "sadness" | "anger" | "shyness";

export type HandPose =
  | "open"
  | "stop"
  | "fist"
  | "thumb"
  | "point"
  | "two"
  | "three"
  | "heart";

export interface HandSpec {
  x: number;
  y: number;
  rot: number;
  side: number;
  pose?: HandPose;
  prevPose?: HandPose;
  poseMix?: number;
  scale?: number;
  above?: number;
}

export interface PropItemSpec {
  item: DrawItemId;
  x: number;
  y: number;
  scale: number;
  rot: number;
  grip?: number;
}

export interface FlySpec {
  x: number;
  y: number;
  landed: boolean;
  fancy?: number;
}

export interface ButterflySpec {
  x: number;
  y: number;
  landed: boolean;
  color?: string;
}

export interface CatSpec {
  x: number;
  y: number;
  stopped: boolean;
  s: number;
  kitten?: number;
}

export interface DusterSpec {
  x: number;
  y: number;
  rot: number;
}

export interface OpenBookSpec {
  q: number;
  flip: number;
}

export interface HandkerchiefSpec {
  x: number;
  y: number;
  q: number;
  w: number;
}

export interface SnowflakeSpec {
  x: number;
  y: number;
  rot: number;
}

export interface Overlay {
  hands?: HandSpec[];
  sceneItem?: PropItemSpec;
  fly?: FlySpec;
  butterfly?: ButterflySpec;
  butterfly2?: ButterflySpec;
  cat?: CatSpec;
  duster?: DusterSpec;
  snowflake?: SnowflakeSpec;
  openBook?: OpenBookSpec;
  handkerchief?: HandkerchiefSpec;
  eyeMode?: "counter";
  countdown?: number;
  year?: number;
  fireworks?: number;
  disco?: number;
  ground?: string;
  headphones?: number;
  thoughtBubble?: number;
  thoughtItemVis?: number;
  thoughtItem?: DrawItemId;
  bubblegum?: number;
  gumSplat?: number;
  juggle?: number;
  juggleT?: number;
  stars?: number;
  showCard?: number;
  rain?: number;
  rainT?: number;
  heartVis?: number;
  heartX?: number;
  heartY?: number;
}

export type ParticleKind = "star" | "heart" | "z" | "confetti" | "gum" | "puff" | "note";

export interface Particle {
  kind: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  rot: number;
  life: number;
  gravity: number;
  color?: string;
}

export interface ParticleExtra {
  vx?: number;
  vy?: number;
  r?: number;
  rot?: number;
  life?: number;
  gravity?: number;
  color?: string;
}

export type TriggerFn = (at: number, fn: () => void) => void;

export interface ActHost {
  readonly t: number;
  readonly halfWidth: number;
  readonly ox: number;
  readonly oy: number;
  readonly episode: number;
  readonly v: Pose;
  daydreamOffset: number;
  random(): number;
  newYear(): number;
  hit(strength?: number): void;
  spawn(kind: ParticleKind, x: number, y: number, extra?: ParticleExtra): void;
  burst(kind: ParticleKind, count: number, x: number, y: number, spread: number): void;
}

export interface ActDef {
  duration: number;
  run(s: number, h: Pose, S: Overlay, at: TriggerFn, m: ActHost): void;
}

export interface DrawContextState {
  pose: Pose;
  ground: Rgb;
  ink: Rgb;
  t: number;
  blink: [number, number];
  particles: Particle[];
  item: DrawItemId;
  overlay: Overlay;
  eyeMode?: "counter";
  state: FaceState;
  sway: number;
  bounce: number;
  dayPeriod: TimeOfDay;
  shakeOffset: [number, number] | null;
}
