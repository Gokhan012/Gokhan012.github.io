// The contract between the page parts. Only the conductor changes this file.
import { createContext, useContext } from "react";

import { messages, type Messages } from "../content/site";
import type { Language, Localized } from "../content/types";

/** Short sound effects. Silent until the visitor turns sound on. */
export type SoundName = "tik" | "tak" | "cek" | "kapak" | "ac" | "kilit" | "bip" | "kon" | "lamba";

export interface Site {
  language: Language;
  /** All interface texts in the current language. */
  text: Messages;
  /** Picks the current language out of a content text. */
  pick(text: Localized): string;
  night: boolean;
  setLanguage(language: Language): void;
  setNight(night: boolean): void;

  /** Goes to the laptop on the first screen and asks the first sample question. */
  tryOnLaptop(): void;
  /** Goes to the laptop on the first screen and plays the speaker next to it. */
  playSpeaker(): void;
  playSound(name: SoundName): void;

  /** The lock of the box demo. The board on the first screen shows and changes the same lock. */
  boxLocked: boolean;
  toggleBox(): void;

  quickViewOpen: boolean;
  setQuickViewOpen(open: boolean): void;
}

const nothing = () => undefined;

export const SiteContext = createContext<Site>({
  language: "tr",
  text: messages.tr,
  pick: (text) => text.tr,
  night: false,
  setLanguage: nothing,
  setNight: nothing,
  tryOnLaptop: nothing,
  playSpeaker: nothing,
  playSound: nothing,
  boxLocked: false,
  toggleBox: nothing,
  quickViewOpen: false,
  setQuickViewOpen: nothing,
});

export const useSite = () => useContext(SiteContext);
