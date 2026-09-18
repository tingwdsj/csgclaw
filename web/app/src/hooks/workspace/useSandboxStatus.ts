import { useQuery } from "@tanstack/react-query";
import { fetchSandboxStatus } from "@/api/sandbox";
import type { SandboxStatus } from "@/api/sandbox";
import { workspaceQueryKeys } from "@/hooks/workspace/workspaceQueries";

export type SandboxStatusController = {
  loaded: boolean;
  status: SandboxStatus | null;
};

/**
 * Whether the configured sandbox provider can actually run. The server checks
 * its engine, so this also catches a runtime that is installed but not started
 * — the failure a user otherwise meets only once they create a sandboxed agent.
 */
export function useSandboxStatus(): SandboxStatusController {
  const query = useQuery({
    queryKey: workspaceQueryKeys.sandboxStatus(),
    queryFn: fetchNormalizedSandboxStatus,
    retry: 0,
  });
  return { loaded: query.isSuccess, status: query.data ?? null };
}

async function fetchNormalizedSandboxStatus(): Promise<SandboxStatus> {
  const raw = (await fetchSandboxStatus()) as Partial<SandboxStatus> | null;
  return {
    available: raw?.available !== false,
    provider: String(raw?.provider ?? ""),
    reason: String(raw?.reason ?? ""),
  };
}
