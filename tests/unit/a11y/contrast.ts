export interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

function parseAlpha(rawAlpha: string | undefined): number {
  if (rawAlpha === undefined) return 1;
  const parsed = rawAlpha.endsWith("%") ? Number(rawAlpha.slice(0, -1)) / 100 : Number(rawAlpha);
  return Number.isNaN(parsed) ? Number.NaN : Math.min(1, Math.max(0, parsed));
}

/**
 * Parses CSS computed colour strings:
 * - rgb()/rgba() in comma or space syntax
 * - color(srgb r g b) and color(srgb r g b / a) returned by Chromium for color-mix()
 */
export function parseCssColor(raw: string): Rgba | null {
  const trimmed = raw.trim();

  const rgbMatch =
    /^rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/i.exec(
      trimmed,
    );
  if (rgbMatch) {
    const r = Number(rgbMatch[1]);
    const g = Number(rgbMatch[2]);
    const b = Number(rgbMatch[3]);
    const a = parseAlpha(rgbMatch[4]);
    if ([r, g, b, a].some((n) => Number.isNaN(n))) return null;
    return { r, g, b, a };
  }

  const srgbMatch =
    /^color\(\s*srgb\s+([+-]?[\d.]+)\s+([+-]?[\d.]+)\s+([+-]?[\d.]+)(?:\s*\/\s*([\d.]+%?))?\s*\)$/i.exec(
      trimmed,
    );
  if (srgbMatch) {
    const r = Math.min(1, Math.max(0, Number(srgbMatch[1]))) * 255;
    const g = Math.min(1, Math.max(0, Number(srgbMatch[2]))) * 255;
    const b = Math.min(1, Math.max(0, Number(srgbMatch[3]))) * 255;
    const a = parseAlpha(srgbMatch[4]);
    if ([r, g, b, a].some((n) => Number.isNaN(n))) return null;
    return { r, g, b, a };
  }

  return null;
}

/** Alpha-composites foreground `fg` over opaque or semi-transparent `bg`. */
export function compositeOver(fg: Rgba, bg: Rgba): Rgba {
  const a = fg.a + bg.a * (1 - fg.a);
  if (a === 0) return { r: 0, g: 0, b: 0, a: 0 };
  return {
    r: (fg.r * fg.a + bg.r * bg.a * (1 - fg.a)) / a,
    g: (fg.g * fg.a + bg.g * bg.a * (1 - fg.a)) / a,
    b: (fg.b * fg.a + bg.b * bg.a * (1 - fg.a)) / a,
    a,
  };
}

/** Composites a stack of backgrounds ordered from top (closest to element) to bottom (document root). */
export function compositeStack(layersTopToBottom: readonly Rgba[], base: Rgba): Rgba {
  let acc = base;
  for (let i = layersTopToBottom.length - 1; i >= 0; i--) {
    const layer = layersTopToBottom[i];
    if (layer && layer.a > 0) acc = compositeOver(layer, acc);
  }
  return acc;
}

function linearizeChannel(channel255: number): number {
  const s = Math.min(255, Math.max(0, channel255)) / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

/** WCAG 2.1 relative luminance (0 = black, 1 = white). */
export function relativeLuminance(c: Pick<Rgba, "r" | "g" | "b">): number {
  return (
    0.2126 * linearizeChannel(c.r) +
    0.7152 * linearizeChannel(c.g) +
    0.0722 * linearizeChannel(c.b)
  );
}

/** WCAG 2.1 contrast ratio between foreground and background (1..21). */
export function contrastRatio(fg: Rgba, bg: Rgba): number {
  const effectiveFg = fg.a < 1 ? compositeOver(fg, bg) : fg;
  const l1 = relativeLuminance(effectiveFg);
  const l2 = relativeLuminance(bg);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

/** Returns true when text qualifies as WCAG AA large text (>= 24px, or >= 18.66px bold). */
export function isLargeText(fontSizePx: number, fontWeight: number): boolean {
  return fontSizePx >= 24 || (fontSizePx >= 18.66 && fontWeight >= 700);
}

/** Minimum WCAG AA contrast ratio for the given font size and weight. */
export function requiredContrast(fontSizePx: number, fontWeight: number): number {
  return isLargeText(fontSizePx, fontWeight) ? 3 : 4.5;
}
