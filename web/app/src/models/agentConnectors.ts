import { AGENT_CONNECTORS_STORAGE_KEY } from "@/shared/storage/keys";

/**
 * Which workspace connectors an agent is meant to be allowed to use.
 *
 * ⚠️ NOT ENFORCED YET. The engine's `DefaultConnectorGrantPolicy` still hands
 * connector credentials to the Manager and to nobody else, so choosing an app
 * here records an intention rather than granting anything. The agent asking for
 * a GitHub token still gets 403 whichever list it is on.
 *
 * It is kept in this browser because the agent record has no field to put it in
 * — adding one means changing `contract.AgentSpec`, which the engine reconciles
 * against, and that is deliberately a separate piece of work. When that field
 * lands, this module is what it replaces: read from the record, write through
 * the agent update, and delete the storage key.
 */
export function readAgentConnectors(agentID: string): string[] {
  const all = readAll();
  const stored = all[String(agentID || "").trim()];
  return Array.isArray(stored) ? normalizeConnectorIDs(stored) : [];
}

export function writeAgentConnectors(agentID: string, ids: readonly string[]): string[] {
  const id = String(agentID || "").trim();
  const next = normalizeConnectorIDs(ids);
  if (!id) {
    return next;
  }
  const all = readAll();
  if (next.length) {
    all[id] = next;
  } else {
    delete all[id];
  }
  try {
    window.localStorage.setItem(AGENT_CONNECTORS_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // The choice stays in memory for this session when storage is unavailable.
  }
  return next;
}

/** Lower-cased, de-duplicated and ordered, so two lists that say the same
 *  thing compare equal. */
export function normalizeConnectorIDs(ids: readonly string[]): string[] {
  const seen = new Set<string>();
  for (const raw of ids) {
    const id = String(raw || "")
      .trim()
      .toLocaleLowerCase();
    if (id) {
      seen.add(id);
    }
  }
  return [...seen].sort();
}

function readAll(): Record<string, string[]> {
  try {
    const raw = window.localStorage.getItem(AGENT_CONNECTORS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {};
    }
    const out: Record<string, string[]> = {};
    for (const [agentID, value] of Object.entries(parsed as Record<string, unknown>)) {
      if (Array.isArray(value)) {
        out[agentID] = normalizeConnectorIDs(value.map((item) => String(item ?? "")));
      }
    }
    return out;
  } catch {
    return {};
  }
}
