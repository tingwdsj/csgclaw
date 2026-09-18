import { get } from "@/api/client";
import { ApiEndpoints } from "@/shared/constants/api";

export type SandboxStatus = {
  available: boolean;
  provider: string;
  reason: string;
};

export function fetchSandboxStatus(): Promise<unknown> {
  return get(ApiEndpoints.sandboxStatus, { cache: "no-store" });
}
