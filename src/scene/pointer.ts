import { PI } from "./math";
import type { Turntable } from "./turntable";

interface Drag {
  id: number;
  startX: number;
  startY: number;
  startTime: number;
  x: number;
  time: number;
  /** The finger has moved, so this is no tap. */
  far: boolean;
}

interface Hooks {
  width(): number;
  /** Turning is off, for example while an app is open. */
  locked(): boolean;
  /** Arrow keys turn the model only when nothing else is open. */
  keysTurn(): boolean;
  onTurn(): void;
  onTap(event: PointerEvent): void;
  /** Mouse cursor over this point. */
  cursor(event: PointerEvent): string;
}

/** Turns pointer and keyboard input on the model into turning and taps. Returns a function that removes it. */
export function listen(pad: HTMLElement, table: Turntable, hooks: Hooks): () => void {
  const stop = new AbortController();
  const { signal } = stop;
  let drag: Drag | undefined;

  pad.addEventListener(
    "pointerdown",
    (event) => {
      if (drag) return; // a second finger does not take the model from the first
      const { clientX: x, clientY: y, timeStamp: time, pointerId: id } = event;
      drag = { id, startX: x, startY: y, startTime: time, x, time, far: false };
      table.grab();
      try {
        pad.setPointerCapture(id);
      } catch {
        // The finger has already left; the drag still works inside the pad.
      }
    },
    { signal },
  );

  pad.addEventListener(
    "pointermove",
    (event) => {
      if (!drag) {
        if (event.pointerType === "mouse") pad.style.cursor = hooks.cursor(event);
        return;
      }
      if (event.pointerId !== drag.id || table.moving) return;
      const way = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY);
      if (hooks.locked()) {
        if (way > 10) drag.far = true;
        return;
      }
      if (!drag.far) {
        if (way < 6) return;
        drag.far = true;
        drag.x = event.clientX;
        return;
      }
      const angle = ((event.clientX - drag.x) * 3.6) / Math.min(hooks.width(), 620);
      table.drag(angle, Math.max(8, event.timeStamp - drag.time));
      drag.x = event.clientX;
      drag.time = event.timeStamp;
      hooks.onTurn();
    },
    { signal },
  );

  const release = (event: PointerEvent) => {
    if (event.pointerId !== drag?.id) return;
    const { far, startTime, time } = drag;
    drag = undefined;
    // The tap comes first: while the model is held, a change on a screen draws the whole picture again.
    if (event.type === "pointerup" && !far && event.timeStamp - startTime < 450) hooks.onTap(event);
    table.release(event.timeStamp - time > 90);
  };
  pad.addEventListener("pointerup", release, { signal });
  pad.addEventListener("pointercancel", release, { signal });
  pad.addEventListener("lostpointercapture", release, { signal });

  pad.addEventListener(
    "keydown",
    (event) => {
      const direction = event.key === "ArrowLeft" ? -1 : event.key === "ArrowRight" ? 1 : 0;
      if (!direction || table.moving || !hooks.keysTurn()) return;
      event.preventDefault();
      table.turnBy((direction * PI) / 4);
    },
    { signal },
  );
  return () => {
    stop.abort();
  };
}
