import { describe, expect, it, vi } from "vitest";

import { listen } from "../../../src/scene/pointer";
import type { Turntable } from "../../../src/scene/turntable";

function setup() {
  const pad = Object.assign(new EventTarget(), { setPointerCapture: vi.fn(), style: { cursor: "" } });
  const table = { moving: false, grab: vi.fn(), drag: vi.fn(), release: vi.fn(), turnBy: vi.fn() };
  const onTap = vi.fn();
  listen(pad as unknown as HTMLElement, table as unknown as Turntable, {
    width: () => 430,
    locked: () => false,
    keysTurn: () => true,
    onTurn: vi.fn(),
    onTap,
    cursor: () => "",
  });
  const send = (type: string, pointerId: number, clientX: number) => {
    pad.dispatchEvent(Object.assign(new Event(type), { pointerId, clientX, clientY: 100, pointerType: "touch" }));
  };
  return { send, table, onTap };
}

describe("fingers on the model", () => {
  it("keeps turning with the first finger when a second one comes and goes", () => {
    const { send, table, onTap } = setup();
    send("pointerdown", 1, 100);
    send("pointermove", 1, 110);
    send("pointerdown", 2, 300);
    send("pointermove", 2, 340);
    send("pointerup", 2, 340);
    expect(table.grab).toHaveBeenCalledTimes(1);
    expect(table.drag).not.toHaveBeenCalled();
    expect(table.release).not.toHaveBeenCalled();
    send("pointermove", 1, 150);
    expect(table.drag).toHaveBeenCalledTimes(1);
    send("pointerup", 1, 150);
    expect(table.release).toHaveBeenCalledTimes(1);
    expect(onTap).not.toHaveBeenCalled();
  });

  it("lets go when the browser takes the finger away, without a tap", () => {
    const { send, table, onTap } = setup();
    send("pointerdown", 1, 100);
    send("lostpointercapture", 1, 100);
    expect(table.release).toHaveBeenCalledTimes(1);
    expect(onTap).not.toHaveBeenCalled();
  });

  it("taps once, although the capture is lost after every tap", () => {
    const { send, table, onTap } = setup();
    send("pointerdown", 1, 100);
    send("pointerup", 1, 100);
    send("lostpointercapture", 1, 100);
    expect(onTap).toHaveBeenCalledTimes(1);
    expect(table.release).toHaveBeenCalledTimes(1);
  });
});
