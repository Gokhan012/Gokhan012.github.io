import { useCallback, useLayoutEffect, useMemo, useState, type ReactNode } from "react";

import { defaultLanguage, messages } from "../content/site";
import type { Language } from "../content/types";
import { SiteContext, type Site } from "./site";
import { readSetting, saveSetting } from "./storage";

type Actions = Partial<Pick<Site, "tryOnLaptop" | "playSpeaker" | "playSound">>;

/** Holds language, night mode and the state shared by the first screen and the sections. */
export function SiteProvider({ actions, children }: { actions?: Actions; children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(defaultLanguage);
  const [night, setNightState] = useState(false);
  const [boxLocked, setBoxLocked] = useState(false);
  const [quickViewOpen, setQuickViewOpen] = useState(false);

  // The page is prerendered in Turkish by day, so saved settings are applied after hydration.
  useLayoutEffect(() => {
    if (readSetting("dil") === "en") setLanguageState("en"); // eslint-disable-line react-hooks/set-state-in-effect
    if (readSetting("gece")) setNightState(true);
  }, []);
  useLayoutEffect(() => {
    document.documentElement.lang = language;
  }, [language]);
  useLayoutEffect(() => {
    document.documentElement.classList.toggle("night", night);
  }, [night]);

  const setLanguage = useCallback((next: Language) => {
    saveSetting("dil", next);
    setLanguageState(next);
  }, []);
  const setNight = useCallback((next: boolean) => {
    saveSetting("gece", next ? "1" : "");
    setNightState(next);
  }, []);
  const toggleBox = useCallback(() => setBoxLocked((locked) => !locked), []);

  const site = useMemo<Site>(
    () => ({
      language,
      text: messages[language],
      pick: (text) => text[language],
      night,
      setLanguage,
      setNight,
      tryOnLaptop: () => undefined,
      playSpeaker: () => undefined,
      playSound: () => undefined,
      ...actions,
      boxLocked,
      toggleBox,
      quickViewOpen,
      setQuickViewOpen,
    }),
    [language, night, setLanguage, setNight, actions, boxLocked, toggleBox, quickViewOpen],
  );
  return <SiteContext value={site}>{children}</SiteContext>;
}
