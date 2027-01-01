import { describe, expect, it } from "vitest";

import type { Content } from "../../api.ts";
import { removeProject, restoreProject, withDraft } from "./projects.ts";

const content = {
  site: { quickOrder: ["a", "b"], skillOrder: ["b"], slideOrder: ["a"], profile: { certificates: [] } },
  projects: [{ id: "a" }, { id: "b" }, { id: "c" }],
  skills: [{ id: "s", projects: ["a", "b"] }],
} as unknown as Content;

describe("projects and the lists that name them", () => {
  it("removes every mention and puts everything back", () => {
    const after = removeProject(content, 0);
    expect(after).toMatchObject({
      site: { quickOrder: ["b"], skillOrder: ["b"], slideOrder: [] },
      projects: [{ id: "b" }, { id: "c" }],
      skills: [{ projects: ["b"] }],
    });
    expect(restoreProject(content, after, after, 0)).toEqual(content);
  });

  it("keeps what was changed between deleting and undoing", () => {
    const after = removeProject(content, 1);
    const now = { ...after, skills: [{ id: "s", projects: [] }] } as unknown as Content;
    expect(restoreProject(content, after, now, 1)).toMatchObject({ skills: [{ projects: ["b"] }], projects: [{ id: "a" }, { id: "b" }, { id: "c" }] });
  });

  it("shows a hidden draft in the preview without touching the content", () => {
    expect(withDraft(content, "projects", { id: "d", visible: false }).projects).toHaveLength(4);
    expect((withDraft(content, "projects", { id: "d", visible: false }).projects as unknown[])[3]).toEqual({ id: "d", visible: true });
    expect(content.projects).toHaveLength(3);
    expect(withDraft(content, "certificates", { id: "x" }).site).toMatchObject({ profile: { certificates: [{ id: "x" }] } });
  });
});
