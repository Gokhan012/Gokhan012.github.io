/**
 * Collects leaf string pairs from two parallel translation trees (`tr` and `en`)
 * and returns strings that belong exclusively to one language.
 */
export function collectExclusiveStrings(
  trTree: unknown,
  enTree: unknown,
  minLength = 5,
): { trOnly: string[]; enOnly: string[] } {
  const trAll = new Set<string>();
  const enAll = new Set<string>();
  const trCandidates = new Set<string>();
  const enCandidates = new Set<string>();

  const normalize = (s: string) => s.replace(/\s+/g, " ").trim();

  function walk(trNode: unknown, enNode: unknown): void {
    if (typeof trNode === "string" && typeof enNode === "string") {
      const t = normalize(trNode);
      const e = normalize(enNode);
      if (t) trAll.add(t);
      if (e) enAll.add(e);
      if (t !== e) {
        if (t.length >= minLength) trCandidates.add(t);
        if (e.length >= minLength) enCandidates.add(e);
      }
      return;
    }
    if (Array.isArray(trNode) && Array.isArray(enNode)) {
      const len = Math.min(trNode.length, enNode.length);
      for (let i = 0; i < len; i++) walk(trNode[i], enNode[i]);
      return;
    }
    if (trNode && enNode && typeof trNode === "object" && typeof enNode === "object") {
      const trObj = trNode as Record<string, unknown>;
      const enObj = enNode as Record<string, unknown>;
      for (const key of Object.keys(trObj)) {
        if (key in enObj) walk(trObj[key], enObj[key]);
      }
    }
  }

  walk(trTree, enTree);

  const trOnly = [...trCandidates].filter((s) => !enAll.has(s));
  const enOnly = [...enCandidates].filter((s) => !trAll.has(s));
  return { trOnly, enOnly };
}
