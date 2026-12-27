export type TurnikeMode = "canli" | "foto";

export const SAMPLE_COUNT = 60;
export const BASELINE_OPENNESS = 0.3;

export function createBaselineSamples(): number[] {
  return Array.from({ length: SAMPLE_COUNT }, () => BASELINE_OPENNESS);
}

/** Computes the eye openness value and visual eye scale at a given elapsed time (ms). */
export function sampleEyeOpenness(
  mode: TurnikeMode,
  elapsedMs: number,
): { openness: number; eyeScale: number } {
  if (mode === "foto") {
    return { openness: BASELINE_OPENNESS, eyeScale: 1 };
  }
  const d = (elapsedMs - 700) / 150;
  const openness = BASELINE_OPENNESS - 0.24 * Math.exp(-d * d) + Math.sin(elapsedMs / 90) * 0.008;
  const eyeScale = Math.max(0.08, Math.min(1, (openness - 0.05) / 0.25));
  return { openness, eyeScale };
}

/** Converts openness samples into an SVG polyline path across a 300x100 viewBox. */
export function buildCurvePath(samples: readonly number[]): string {
  const last = Math.max(1, samples.length - 1);
  return samples
    .map((v, i) => `${i ? "L" : "M"}${((i / last) * 300).toFixed(1)} ${(94 - v * 240).toFixed(1)}`)
    .join("");
}

/** Builds a completed sample curve for instant (reduced-motion) display. */
export function buildFinalSamples(mode: TurnikeMode): number[] {
  const samples = createBaselineSamples();
  const duration = mode === "canli" ? 1700 : 2200;
  for (let t = 0; t <= duration; t += 33) {
    samples.push(sampleEyeOpenness(mode, t).openness);
    samples.shift();
  }
  return samples;
}
