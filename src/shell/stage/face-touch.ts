import type { FaceEngine } from "../../face/contract";

const LOOK_BACK_MS = 2500;
const share = (value: number) => Math.min(1, Math.max(-1, value));

/** Lets the face look at the pointer, and feel it on its own canvas. */
export class FaceTouch {
  visible = false;
  private canvas: HTMLCanvasElement | undefined;
  private engine: FaceEngine | undefined;
  private finger: [number, number] | undefined;
  private looking: ReturnType<typeof setTimeout> | undefined;
  private signal: AbortSignal | undefined;

  start(signal: AbortSignal) {
    this.signal = signal;
    const passive = { signal, passive: true };
    for (const name of ["pointermove", "pointerdown"] as const) {
      addEventListener(
        name,
        (event) => {
          this.follow(event);
        },
        passive,
      );
    }
    for (const name of ["pointerup", "pointercancel"]) {
      addEventListener(
        name,
        () => {
          this.finger = undefined;
        },
        passive,
      );
    }
    signal.addEventListener("abort", () => {
      clearTimeout(this.looking);
    });
  }

  connect(canvas: HTMLCanvasElement, engine: FaceEngine) {
    this.canvas = canvas;
    this.engine = engine;
    const signal = this.signal ? { signal: this.signal } : {};
    canvas.addEventListener(
      "pointerdown",
      (event) => {
        this.finger = this.place(event);
        engine.touch(...this.finger);
      },
      signal,
    );
    // Without the observer the face counts as visible and simply keeps moving.
    this.visible = !("IntersectionObserver" in window);
    const seen = this.visible
      ? undefined
      : new IntersectionObserver(([entry]) => {
          this.visible = entry?.isIntersecting ?? false;
        });
    seen?.observe(canvas);
    const sizes = new ResizeObserver(() => {
      engine.resize();
    });
    sizes.observe(canvas);
    this.signal?.addEventListener("abort", () => {
      seen?.disconnect();
      sizes.disconnect();
    });
  }

  /** From -1 to 1: on the canvas while it is on the screen, otherwise in the window. */
  private place({ clientX, clientY }: PointerEvent): [number, number] {
    const box = this.visible ? this.canvas?.getBoundingClientRect() : undefined;
    if (box && box.top < innerHeight && box.bottom > 60) {
      return [share(((clientX - box.left) / box.width) * 2 - 1), share(((clientY - box.top) / box.height) * 2 - 1)];
    }
    return [share((clientX / innerWidth) * 2 - 1), share((clientY / innerHeight) * 2 - 1)];
  }

  private follow(event: PointerEvent) {
    const { engine, finger } = this;
    if (!engine) return;
    const [x, y] = this.place(event);
    engine.look(x, y);
    clearTimeout(this.looking);
    this.looking = setTimeout(() => {
      engine.lookFree();
    }, LOOK_BACK_MS);
    if (!finger || event.type !== "pointermove") return;
    engine.stroke(Math.hypot(x - finger[0], y - finger[1]));
    this.finger = [x, y];
  }
}
