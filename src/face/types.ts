import type { FaceState } from "./contract";
import type { Rgb, TimeOfDay } from "./math";

export interface Pose {
  en: number;
  boy: number;
  kapak: number;
  kapakR: number;
  aci: number;
  mutlu: number;
  uyku: number;
  parilti: number;
  sasi: number;
  kasY: number;
  kasA: number;
  kasFark: number;
  kasG: number;
  gx: number;
  gy: number;
  egim: number;
  bx: number;
  by: number;
  esne: number;
  boyut: number;
  agizEn: number;
  agizK: number;
  agizA: number;
  agizG: number;
  yanak: number;
  yansi: number;
  balon: number;
  ter: number;
  gece: number;
  gozD: number;
  mercek: number;
  durbun: number;
  dis: number;
  dil: number;
  buk: number;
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
  | "tanidik"
  | "dans"
  | "dansDisko"
  | "kahve"
  | "jonglor"
  | "kalpYap"
  | "sakiz"
  | "kelebek"
  | "alkis"
  | "dansRobot"
  | "kar"
  | "esne"
  | "yilbasi"
  | "huysuz"
  | "sikil"
  | "etraf"
  | "kasOyna"
  | "sisir"
  | "kokla"
  | "gerin"
  | "tempo"
  | "dilli"
  | "cene"
  | "seniGoster"
  | "tamamdir"
  | "islik"
  | "sinek"
  | "durbun"
  | "muzik"
  | "uyukla"
  | "oku"
  | "hayal"
  | "dansVals"
  | "dansHalay"
  | "yagmur"
  | "tozal"
  | "kedi"
  | "gulmeTut";

export type EmotionId = "sevinc" | "uzuntu" | "kizgin" | "utanc";

export type HandPose =
  | "acik"
  | "dur"
  | "yumruk"
  | "basparmak"
  | "isaret"
  | "iki"
  | "uc"
  | "kalp";

export interface HandSpec {
  x: number;
  y: number;
  d: number;
  i: number;
  poz?: HandPose;
  pozE?: HandPose;
  pq?: number;
  b?: number;
  ustte?: number;
}

export interface PropItemSpec {
  ad: DrawItemId;
  x: number;
  y: number;
  o: number;
  d: number;
  tut?: number;
}

export interface FlySpec {
  x: number;
  y: number;
  kon: boolean;
  suslu?: number;
}

export interface ButterflySpec {
  x: number;
  y: number;
  kon: boolean;
  renk?: string;
}

export interface CatSpec {
  x: number;
  y: number;
  dur: boolean;
  s: number;
  yavru?: number;
}

export interface DusterSpec {
  x: number;
  y: number;
  d: number;
}

export interface OpenBookSpec {
  q: number;
  cevir: number;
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
  d: number;
}

export interface Overlay {
  eller?: HandSpec[];
  sahneEsya?: PropItemSpec;
  sinek?: FlySpec;
  kelebek?: ButterflySpec;
  kelebek2?: ButterflySpec;
  kedi?: CatSpec;
  toz?: DusterSpec;
  tane?: SnowflakeSpec;
  acikKitap?: OpenBookSpec;
  mendil?: HandkerchiefSpec;
  gozTur?: "sayac";
  sayi?: number;
  yil?: number;
  fisek?: number;
  disko?: number;
  zemin?: string;
  kulaklik?: number;
  balonB?: number;
  balonEsya?: number;
  balonAd?: DrawItemId;
  sakiz?: number;
  yapis?: number;
  jong?: number;
  jongT?: number;
  yildizlar?: number;
  numara?: number;
  damla?: number;
  damlaT?: number;
  kalpQ?: number;
  kalpX?: number;
  kalpY?: number;
}

export type ParticleKind = "star" | "heart" | "z" | "confetti" | "gum" | "puff" | "note";

export interface Particle {
  tur: ParticleKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  d: number;
  o: number;
  g: number;
  renk?: string;
}

export interface ParticleExtra {
  vx?: number;
  vy?: number;
  r?: number;
  d?: number;
  o?: number;
  g?: number;
  renk?: string;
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
  sure: number;
  f(s: number, h: Pose, S: Overlay, an: TriggerFn, m: ActHost): void;
}

export interface DrawContextState {
  p: Pose;
  zemin: Rgb;
  murekkep: Rgb;
  t: number;
  kirp: [number, number];
  parca: Particle[];
  esya: DrawItemId;
  S: Overlay;
  gozTur?: "sayac";
  ad: FaceState;
  sal: number;
  zip: number;
  vakit: TimeOfDay;
  sarsinti: [number, number] | null;
}
