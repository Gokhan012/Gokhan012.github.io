import { describe, expect, it } from "vitest";

import { toggleVote, type VoteItem } from "../../../src/demos/fiksera/votes";

describe("toggleVote", () => {
  const initial: VoteItem[] = [
    { id: "dolap", votes: 128, voted: false },
    { id: "harita", votes: 126, voted: false },
    { id: "arsiv", votes: 125, voted: false },
  ];

  it("adds 3 votes and reorders when voting for a lower-ranked idea", () => {
    const next = toggleVote(initial, "harita");
    expect(next.map((item) => [item.id, item.votes, item.voted])).toEqual([
      ["harita", 129, true],
      ["dolap", 128, false],
      ["arsiv", 125, false],
    ]);
  });

  it("removes 3 votes and restores order when unvoting", () => {
    const voted = toggleVote(initial, "harita");
    const restored = toggleVote(voted, "harita");
    expect(restored.map((item) => [item.id, item.votes, item.voted])).toEqual([
      ["dolap", 128, false],
      ["harita", 126, false],
      ["arsiv", 125, false],
    ]);
  });

  it("handles ties stably when the third idea matches the first", () => {
    const next = toggleVote(initial, "arsiv");
    expect(next.map((item) => [item.id, item.votes])).toEqual([
      ["dolap", 128],
      ["arsiv", 128],
      ["harita", 126],
    ]);
  });
});
