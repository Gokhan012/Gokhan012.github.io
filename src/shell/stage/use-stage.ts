import { createContext, useContext, useSyncExternalStore } from "react";

import type { StageController } from "./controller";
import { initialState, type StageState } from "./state";

export const StageContext = createContext<StageController | null>(null);

/** The controller of the first screen, for actions. */
export function useStage(): StageController {
  const stage = useContext(StageContext);
  if (!stage) throw new Error("There is no SiteProvider around this component");
  return stage;
}

/** One value of the first screen's state. `select` must return a part of the state, not a new object. */
export function useStageState<T>(select: (state: StageState) => T): T {
  const stage = useStage();
  return useSyncExternalStore(
    stage.subscribe,
    () => select(stage.state),
    () => select(initialState),
  );
}
