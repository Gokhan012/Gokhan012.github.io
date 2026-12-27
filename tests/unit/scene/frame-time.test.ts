import { expect, test } from "vitest";

import { FrameTime } from "../../../src/scene/frame-time";

const run = (times: number[]) => {
  const time = new FrameTime();
  return times.map((now) => time.next(now));
};

test("normal frames keep their length", () => {
  expect(run([10_000, 10_016, 10_033, 10_066]).slice(1)).toEqual([16, 17, 33]);
});

test("one long frame does not make the picture jump", () => {
  expect(run([10_000, 10_016, 10_616, 10_632]).slice(1)).toEqual([16, 50, 16]);
});

test("steady long frames keep to real time, up to half a second each", () => {
  expect(run([10_000, 10_016, 10_316, 10_616, 10_916]).slice(1)).toEqual([16, 50, 300, 300]);
  expect(run([10_000, 10_016, 11_016, 12_016]).slice(1)).toEqual([16, 50, 500]);
});
