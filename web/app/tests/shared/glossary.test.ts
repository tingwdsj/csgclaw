import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { messages } from "@/shared/i18n/messages";

/**
 * Guards the product glossary in `CSGClaw-UIUX实施规范.md` §1.
 *
 * The UI has one word per concept. These terms crept in as synonyms over time
 * ("房间" / "私信" / "会话" all describing the same thing), and every one of them
 * costs a user a moment of "wait, is this a different thing?". Keeping the
 * check here means a new string that reintroduces one fails in CI instead of
 * shipping.
 */

/** Values that legitimately contain a banned word. Keep this list short and
 * justify every entry — it is the only way the guard can be wrong. */
const ALLOWED = new Set<string>([
  // Public API / engine names, not user-facing vocabulary.
  "sessionDemoTitle",
  "sessionDemoSubtitle",
  "sessionDemoDirectEngine",
  // Placeholder for the agent's display name: `{agent}` is a template variable,
  // not text the user ever reads literally.
  "turnNotificationTitle",
]);

const BANNED_ZH: ReadonlyArray<{ label: string; pattern: RegExp }> = [
  { label: "房间", pattern: /房间/ },
  { label: "私信", pattern: /私信/ },
  { label: "会话", pattern: /会话/ },
  { label: "通道", pattern: /通道/ },
  { label: "电脑", pattern: /电脑/ },
  { label: "人类", pattern: /人类/ },
  { label: "经理", pattern: /经理/ },
  { label: "运行时", pattern: /运行时/ },
  { label: "沙箱", pattern: /沙箱/ },
  { label: "Sandbox", pattern: /Sandbox/ },
  { label: "Agent（英文词）", pattern: /(?<!AgenticHub)(?<!Agent Engine)(?<!Agent Session API)\b[Aa]gents?\b/ },
  { label: "Worker", pattern: /\b[Ww]orkers?\b/ },
  { label: "Bot", pattern: /\b[Bb]ot\b/ },
  { label: "Team（英文词）", pattern: /\bTeams?\b/ },
  { label: "Skill（英文词）", pattern: /\bSkills?\b/ },
];

const CJK = /[一-鿿]/;

function chineseEntries(): ReadonlyArray<{ key: string; value: string }> {
  return Object.entries(messages.zh)
    .filter((entry): entry is [string, string] => typeof entry[1] === "string")
    .map(([key, value]) => ({ key, value }));
}

describe("product glossary", () => {
  it("finds translatable strings to check", () => {
    // Guards against the scan silently matching nothing (e.g. a catalogue
    // restructure) and reporting success forever.
    expect(chineseEntries().length).toBeGreaterThan(100);
  });

  for (const { label, pattern } of BANNED_ZH) {
    it(`keeps “${label}” out of Chinese user-facing strings`, () => {
      const offenders = chineseEntries()
        .filter(({ key, value }) => CJK.test(value) && !ALLOWED.has(key) && pattern.test(value))
        .map(({ key, value }) => `${key} = ${value}`);

      expect(offenders).toEqual([]);
    });
  }
});

/**
 * The i18n catalogue is where user-facing text belongs, but not all of it lives
 * there: slash-command labels and a few picker strings are hardcoded in
 * TypeScript. Those are user-visible too, so scan the sources as well.
 *
 * Only *string literals* are checked, so a matcher such as
 * /(创建|新建)…(房间|room)/ — which must keep accepting the words users
 * actually type — is not flagged.
 */
const SOURCE_ALLOWLIST = new Set<string>([
  // Keeps recognising the synonym users may still type; not display text.
  'if (/(创建|新建).{0,12}(协作任务|房间|room)/iu.test(normalized)) {',
]);

function sourceFiles(dir: string, found: string[] = []): string[] {
  for (const entry of readdirSync(dir)) {
    if (entry === "node_modules" || entry === "dist") {
      continue;
    }
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) {
      sourceFiles(path, found);
    } else if (
      /\.tsx?$/.test(entry) &&
      !/\.test\.tsx?$/.test(entry) &&
      // The catalogue has its own scan with its own allowlist above.
      !path.endsWith(join("shared", "i18n", "messages.ts"))
    ) {
      found.push(path);
    }
  }
  return found;
}

describe("glossary in source files", () => {
  const srcDir = join(__dirname, "..", "..", "src");

  it("scans the source tree", () => {
    expect(sourceFiles(srcDir).length).toBeGreaterThan(50);
  });

  it("keeps banned terms out of hardcoded Chinese strings", () => {
    const stringLiteral = /(["'`])((?:\\.|(?!\1)[^\\])*)\1/g;
    const offenders: string[] = [];

    for (const file of sourceFiles(srcDir)) {
      for (const [index, line] of readFileSync(file, "utf8").split("\n").entries()) {
        const trimmed = line.trim();
        if (trimmed.startsWith("//") || trimmed.startsWith("*") || SOURCE_ALLOWLIST.has(trimmed)) {
          continue;
        }
        for (const match of line.matchAll(stringLiteral)) {
          const value = match[2];
          if (!CJK.test(value)) {
            continue;
          }
          for (const { label, pattern } of BANNED_ZH) {
            if (pattern.test(value)) {
              offenders.push(`${relative(srcDir, file)}:${index + 1} [${label}] ${value}`);
            }
          }
        }
      }
    }

    expect(offenders).toEqual([]);
  });
});
