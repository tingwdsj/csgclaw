import { describe, expect, it } from "vitest";
import {
  artifactAgeLabel,
  conversationStartedAtUnix,
  recentArtifactEntries,
} from "@/models/conversationArtifacts";
import type { IMConversation } from "@/models/conversations";
import type { WorkspaceEntry } from "@/models/workspace";

function conversation(extra: Partial<IMConversation> = {}): IMConversation {
  return {
    description: "",
    id: "room-1",
    is_direct: true,
    members: ["u-admin", "user-manager"],
    messages: [],
    title: "manager",
    ...extra,
  } as IMConversation;
}

function file(path: string, modifiedAt: number): WorkspaceEntry {
  return { modified_at: modifiedAt, name: path.split("/").pop(), path, size: 10, type: "file" };
}

describe("recentArtifactEntries", () => {
  const since = 1_000;

  it("keeps files touched since the conversation started, newest first", () => {
    const entries = [
      file("old.md", 900),
      file("a.md", 1_100),
      file("b.md", 1_500),
      file("exactly.md", 1_000),
    ];

    expect(recentArtifactEntries(entries, since).map((entry) => entry.path)).toEqual([
      "b.md",
      "a.md",
      "exactly.md",
    ]);
  });

  it("leaves out directories and entries carrying no modification time", () => {
    // Embedded listings have no mtime. Treating that as "just now" would invent
    // output that was never produced.
    const entries = [
      { name: "sub", path: "sub", type: "dir" } as WorkspaceEntry,
      { name: "embedded.md", path: "embedded.md", type: "file" } as WorkspaceEntry,
      file("real.md", 1_200),
    ];

    expect(recentArtifactEntries(entries, since).map((entry) => entry.path)).toEqual(["real.md"]);
  });

  it("treats an unreadable conversation start as 'show everything'", () => {
    const entries = [file("a.md", 1), file("b.md", 2)];

    expect(recentArtifactEntries(entries, 0).map((entry) => entry.path)).toEqual(["b.md", "a.md"]);
    expect(recentArtifactEntries(entries, Number.NaN).map((entry) => entry.path)).toEqual(["b.md", "a.md"]);
  });

  it("handles an empty or missing listing", () => {
    expect(recentArtifactEntries([], since)).toEqual([]);
    expect(recentArtifactEntries(null, since)).toEqual([]);
  });
});

describe("conversationStartedAtUnix", () => {
  it("anchors on the earliest message, whatever order they arrive in", () => {
    const room = conversation({
      messages: [
        { created_at: "2026-03-04T05:10:00Z" },
        { created_at: "2026-03-04T05:06:07Z" },
        { created_at: "2026-03-04T05:30:00Z" },
      ],
    } as Partial<IMConversation>);

    expect(conversationStartedAtUnix(room)).toBe(1772600767);
  });

  it("returns null when there is nothing to anchor on", () => {
    // The caller decides what an unanchored conversation shows; a bare 0 here
    // would silently mean "show the whole workspace history".
    expect(conversationStartedAtUnix(conversation())).toBeNull();
    expect(conversationStartedAtUnix(null)).toBeNull();
    expect(
      conversationStartedAtUnix(conversation({ messages: [{ created_at: "not a date" }] } as Partial<IMConversation>)),
    ).toBeNull();
  });
});

describe("artifactAgeLabel", () => {
  const now = 1_800_000_000_000; // ms

  it("picks a unit that fits the gap", () => {
    expect(artifactAgeLabel(now / 1000 - 5, now, "en")).toBe("5 seconds ago");
    expect(artifactAgeLabel(now / 1000 - 300, now, "en")).toBe("5 minutes ago");
    expect(artifactAgeLabel(now / 1000 - 7200, now, "en")).toBe("2 hours ago");
    expect(artifactAgeLabel(now / 1000 - 172800, now, "en")).toBe("2 days ago");
  });

  it("speaks the requested language", () => {
    expect(artifactAgeLabel(now / 1000 - 300, now, "zh-CN")).toContain("分钟");
  });

  it("does not produce a negative age for a clock-skewed future timestamp", () => {
    expect(artifactAgeLabel(now / 1000 + 60, now, "en")).toBe("now");
  });
});
