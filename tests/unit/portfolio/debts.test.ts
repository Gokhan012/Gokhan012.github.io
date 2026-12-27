import { describe, expect, it } from "vitest";

import { calculateDebts } from "../../../src/demos/crewup/debts";

describe("calculateDebts", () => {
  const people = ["Ece", "Mert", "Gökhan"];

  it("computes the default CrewUp transfer", () => {
    const result = calculateDebts(people, [
      { amount: 480, payer: 0 },
      { amount: 360, payer: 1 },
      { amount: 600, payer: 2 },
    ]);
    expect(result.share).toBe(480);
    expect(result.transfers).toEqual([{ from: "Mert", to: "Gökhan", amount: 120 }]);
  });

  it("returns no transfers when everyone paid equally", () => {
    const result = calculateDebts(people, [
      { amount: 300, payer: 0 },
      { amount: 300, payer: 1 },
      { amount: 300, payer: 2 },
    ]);
    expect(result.share).toBe(300);
    expect(result.transfers).toEqual([]);
  });

  it("handles one person paying everything", () => {
    const result = calculateDebts(people, [
      { amount: 480, payer: 0 },
      { amount: 360, payer: 0 },
      { amount: 600, payer: 0 },
    ]);
    expect(result.share).toBe(480);
    expect(result.transfers).toEqual([
      { from: "Mert", to: "Ece", amount: 480 },
      { from: "Gökhan", to: "Ece", amount: 480 },
    ]);
  });

  it("handles empty people list safely", () => {
    expect(calculateDebts([], [{ amount: 100, payer: 0 }])).toEqual({ share: 0, transfers: [] });
  });
});
