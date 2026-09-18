import { render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import { ManagerSetupGuide } from "@/pages/AgentPage/components/AgentDetailPane/ManagerSetupGuide";
import type { ModelProviderCatalog } from "@/models/modelProviders";
import type { TranslateFn } from "@/models/conversations";

const labels: Record<string, string> = {
  setupGuideTitle: "{count} steps to go",
  setupGuideWhy: "why it matters",
  setupStepModelProvider: "Add a model provider",
  setupStepModel: "Choose a model",
  setupStepDone: "Done",
  setupStepTodo: "To do",
  setupGuideProgress: "Step {done} of {total}",
  setupRuntimeReady: "runtime ok",
  setupRuntimeUnavailable: "runtime unavailable, skip for now",
};

const t: TranslateFn = (key, params = {}) =>
  (labels[key] ?? key).replace(/\{(\w+)\}/g, (_, name) => String(params[name] ?? ""));

function catalogWithProviders(count: number): ModelProviderCatalog {
  return {
    builtinProviders: [],
    customProviders: [],
    providers: Array.from({ length: count }, (_, index) => ({
      builtin: true,
      display_name: `Provider ${index}`,
      id: `provider-${index}`,
      kind: "openai",
      models: ["model-1"],
      preset: "openai",
      status: "connected",
    })),
  } as unknown as ModelProviderCatalog;
}

function renderGuide(props: Parameters<typeof ManagerSetupGuide>[0]) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <ManagerSetupGuide {...props} />
    </QueryClientProvider>,
  );
}

describe("ManagerSetupGuide", () => {
  it("says how many steps are left when nothing is configured", () => {
    renderGuide({ incomplete: true, modelID: "", modelProviderID: "", modelProviders: null, t });

    expect(screen.getByText("2 steps to go")).toBeInTheDocument();
    expect(screen.getByText("Step 0 of 2")).toBeInTheDocument();
  });

  it("counts the steps that are already done", () => {
    renderGuide({
      incomplete: true,
      modelID: "model-1",
      modelProviderID: "provider-0",
      modelProviders: catalogWithProviders(1),
      t,
    });

    expect(screen.getByText("0 steps to go")).toBeInTheDocument();
    expect(screen.getByText("Step 2 of 2")).toBeInTheDocument();
    expect(screen.getAllByText("Done")).toHaveLength(2);
  });

  it("renders nothing once the Manager is configured", () => {
    renderGuide({ incomplete: false, modelID: "model-1", modelProviderID: "provider-0", t });

    expect(screen.queryByText("why it matters")).not.toBeInTheDocument();
  });
});
