import type { IMConversation } from "./conversations";
import type { WorkspaceEntry } from "./workspace";

/**
 * Files touched at or after `sinceUnix`, newest first.
 *
 * Entries without a modification time are left out rather than treated as
 * fresh: embedded listings carry no mtime, and reporting those as "just
 * produced" would invent activity that never happened.
 */
export function recentArtifactEntries(
  entries: readonly WorkspaceEntry[] | null | undefined,
  sinceUnix: number,
): WorkspaceEntry[] {
  const since = Number.isFinite(sinceUnix) ? sinceUnix : 0;
  return (entries ?? [])
    .filter((entry) => entry?.type === "file" && String(entry.path ?? "").trim() !== "")
    .filter((entry) => {
      const modified = Number(entry.modified_at ?? 0);
      return modified > 0 && modified >= since;
    })
    .sort((left, right) => Number(right.modified_at ?? 0) - Number(left.modified_at ?? 0));
}

/**
 * Unix seconds when this conversation started producing things.
 *
 * Rooms carry no creation timestamp, so the earliest message stands in — which
 * is the better anchor anyway: it is the moment work could first have begun.
 * Returns null when there is nothing to anchor on, leaving the caller to decide
 * what an unanchored conversation should show.
 */
export function conversationStartedAtUnix(
  conversation: IMConversation | null | undefined,
): number | null {
  let earliest = Number.POSITIVE_INFINITY;
  for (const message of conversation?.messages ?? []) {
    const parsed = Date.parse(String(message?.created_at ?? ""));
    if (Number.isFinite(parsed)) {
      earliest = Math.min(earliest, parsed);
    }
  }
  return Number.isFinite(earliest) ? Math.floor(earliest / 1000) : null;
}

/** "5 分钟前" / "5 minutes ago", via the platform's own relative formatter. */
export function artifactAgeLabel(modifiedAt: number, nowMs: number, locale: string): string {
  const seconds = Math.max(0, Math.round(nowMs / 1000 - Number(modifiedAt ?? 0)));
  const format = new Intl.RelativeTimeFormat(locale, { numeric: "auto" });
  if (seconds < 60) {
    return format.format(-seconds, "second");
  }
  const minutes = Math.round(seconds / 60);
  if (minutes < 60) {
    return format.format(-minutes, "minute");
  }
  const hours = Math.round(minutes / 60);
  if (hours < 24) {
    return format.format(-hours, "hour");
  }
  return format.format(-Math.round(hours / 24), "day");
}
