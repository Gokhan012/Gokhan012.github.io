/** Saved settings use the same keys as the vanilla site, so returning visitors keep theirs. */
export type SettingKey = "dil" | "gece" | "ses";

// Storage throws in some private modes; the site then simply forgets the setting.
export function readSetting(key: SettingKey): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function saveSetting(key: SettingKey, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // nothing to do
  }
}
