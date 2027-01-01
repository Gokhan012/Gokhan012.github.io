import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";

import { homePath } from "../content/projects/pages";
import { defaultLanguage, messages } from "../content/site";
import type { Language } from "../content/types";
import { SiteContext, type Site } from "./site";
import { StageController } from "./stage/controller";
import { initialState } from "./stage/state";
import { StageContext } from "./stage/use-stage";
import { readSetting, saveSetting } from "./storage";

interface Props {
  /** Set on pages that have their own address in each language. The saved language does not change them. */
  fixedLanguage?: Language;
  /** Set on the home page: the language of the address it was opened at. Its address follows the language. */
  homeLanguage?: Language;
  children: ReactNode;
}

/** Holds language, night mode and the state shared by the first screen and the sections. */
export function SiteProvider({ fixedLanguage, homeLanguage, children }: Props) {
  const [stage] = useState(() => new StageController());
  const [language, setLanguageState] = useState<Language>(fixedLanguage ?? homeLanguage ?? defaultLanguage);
  const [night, setNightState] = useState(false);
  const boxLocked = useSyncExternalStore(
    stage.subscribe,
    () => stage.state.boxLocked,
    () => initialState.boxLocked,
  );
  const [quickViewOpen, setQuickViewOpen] = useState(false);

  // The page is prerendered in Turkish by day, so saved settings are applied after hydration.
  // The English address is a choice by itself; the Turkish one is also the address of the site, where a saved choice wins.
  useLayoutEffect(() => {
    if (!fixedLanguage && readSetting("dil") === "en") setLanguageState("en"); // eslint-disable-line react-hooks/set-state-in-effect
    if (readSetting("gece")) setNightState(true);
  }, [fixedLanguage]);
  // The browser may bring this page back as it was left, after the settings were changed on another page.
  useEffect(() => {
    const readAgain = ({ persisted }: PageTransitionEvent) => {
      if (!persisted) return;
      const saved = readSetting("dil");
      if (!fixedLanguage && saved) setLanguageState(saved === "en" ? "en" : "tr");
      setNightState(!!readSetting("gece"));
    };
    addEventListener("pageshow", readAgain);
    return () => {
      removeEventListener("pageshow", readAgain);
    };
  }, [fixedLanguage]);
  useLayoutEffect(() => {
    document.documentElement.lang = language;
    stage.setLanguage(language);
  }, [stage, language]);
  useEffect(() => {
    if (!homeLanguage) return;
    const path = homePath(language);
    // The same page under its other address: no navigation, so the scene goes on.
    if (location.pathname !== path) history.replaceState(history.state, "", path + location.search + location.hash);
  }, [homeLanguage, language]);
  useLayoutEffect(() => {
    document.documentElement.classList.toggle("night", night);
    stage.setNight(night);
  }, [stage, night]);
  useEffect(() => stage.start(), [stage]);
  useEffect(() => {
    stage.setQuickView(quickViewOpen);
  }, [stage, quickViewOpen]);

  const setLanguage = useCallback((next: Language) => {
    saveSetting("dil", next);
    setLanguageState(next);
  }, []);
  const setNight = useCallback((next: boolean) => {
    saveSetting("gece", next ? "1" : "");
    setNightState(next);
  }, []);

  const site = useMemo<Site>(
    () => ({
      language,
      text: messages[language],
      pick: (text) => text[language],
      night,
      setLanguage,
      setNight,
      tryOnLaptop: () => {
        stage.tryOnLaptop();
      },
      playSpeaker: () => {
        stage.playSpeaker();
      },
      playSound: (name) => {
        stage.play(name);
      },
      boxLocked,
      toggleBox: () => {
        stage.toggleBox();
      },
      quickViewOpen,
      setQuickViewOpen,
    }),
    [language, night, setLanguage, setNight, stage, boxLocked, quickViewOpen],
  );
  return (
    <StageContext value={stage}>
      <SiteContext value={site}>{children}</SiteContext>
    </StageContext>
  );
}
