/**
 * Collects leaf string pairs from parallel translation trees (`tr` and `en`)
 * AND from any nested `{ tr: string, en: string }` Localized objects,
 * returning strings that belong exclusively to one language.
 */
export function collectExclusiveStrings(
  trTree: unknown,
  enTree: unknown,
  localizedSources: readonly unknown[] = [],
  minLength = 5,
): { trOnly: string[]; enOnly: string[] } {
  const trAll = new Set<string>();
  const enAll = new Set<string>();
  const trCandidates = new Set<string>();
  const enCandidates = new Set<string>();

  const normalize = (s: string) => s.replace(/\s+/g, " ").trim();

  const recordPair = (rawTr: string, rawEn: string): void => {
    const t = normalize(rawTr);
    const e = normalize(rawEn);
    if (t) trAll.add(t);
    if (e) enAll.add(e);
    if (t !== e) {
      if (t.length >= minLength) trCandidates.add(t);
      if (e.length >= minLength) enCandidates.add(e);
    }
  };

  function walkParallel(trNode: unknown, enNode: unknown): void {
    if (typeof trNode === "string" && typeof enNode === "string") {
      recordPair(trNode, enNode);
      return;
    }
    if (Array.isArray(trNode) && Array.isArray(enNode)) {
      const len = Math.min(trNode.length, enNode.length);
      for (let i = 0; i < len; i++) walkParallel(trNode[i], enNode[i]);
      return;
    }
    if (trNode && enNode && typeof trNode === "object" && typeof enNode === "object") {
      const trObj = trNode as Record<string, unknown>;
      const enObj = enNode as Record<string, unknown>;
      for (const key of Object.keys(trObj)) {
        if (key in enObj) walkParallel(trObj[key], enObj[key]);
      }
    }
  }

  function walkLocalized(node: unknown): void {
    if (!node || typeof node !== "object") return;
    if (Array.isArray(node)) {
      for (const item of node) walkLocalized(item);
      return;
    }
    const obj = node as Record<string, unknown>;
    if (typeof obj.tr === "string" && typeof obj.en === "string") {
      recordPair(obj.tr, obj.en);
      return;
    }
    for (const val of Object.values(obj)) {
      walkLocalized(val);
    }
  }

  walkParallel(trTree, enTree);
  for (const src of localizedSources) walkLocalized(src);

  const trOnly = [...trCandidates].filter((s) => !enAll.has(s));
  const enOnly = [...enCandidates].filter((s) => !trAll.has(s));
  return { trOnly, enOnly };
}
