import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { HubDetailPane } from "@/pages/HubPage/components/HubDetailPane";
import type { TranslateFn } from "@/models/conversations";

const labels: Record<string, string> = {
  resourcesAreaTabsLabel: "Resource type",
  resourcesConnectorApps: "App connections",
  resourcesConnectorAppsTab: "Apps",
  resourcesConnectorsSection: "Connectors",
  resourcesKnowledgeBasesLabel: "Knowledge bases",
  resourcesMCPLoading: "Loading MCP servers…",
  resourcesSkillsLabel: "Skills",
  resourcesTemplatesSection: "Templates",
  resourcesLoading: "Loading…",
};

const t: TranslateFn = (key, params) => {
  const value = labels[key] ?? key;
  return params ? Object.entries(params).reduce((acc, [k, v]) => acc.replace(`{${k}}`, String(v)), value) : value;
};

function renderPane(selectedResourceType?: string, onSelectResourceType = vi.fn()) {
  render(
    <HubDetailPane
      t={t}
      hub={
        {
          // `selectedResourceType` is read off detailPaneProps, not the hub root.
          detailPaneProps: {
            error: "",
            loaded: true,
            // Non-empty, or the pane renders its "nothing here yet" branch —
            // which by design has no tabs on it.
            mcpServers: [{ name: "demo", description: "demo server" }],
            selectedResourceType,
            skills: [],
            templates: [],
          },
        } as never
      }
      onSelectResourceType={onSelectResourceType}
    />,
  );
  return onSelectResourceType;
}

describe("HubDetailPane resource tabs", () => {
  it("offers the area's three views as peers of one another", () => {
    renderPane("template");

    // Scoped to the area's own tablist: the views inside it carry tablists of
    // their own (all / remote / local / builtin), which are a different level.
    const areaTabs = screen.getByRole("tablist", { name: "Resource type" });
    expect(within(areaTabs).getAllByRole("tab").map((tab) => tab.textContent)).toEqual([
      "Templates",
      "Skills",
      "Connectors",
    ]);
  });

  it("marks the view the connector pane is actually showing", () => {
    renderPane("knowledge");

    expect(screen.getByRole("tab", { name: "Connectors" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "Templates" })).toHaveAttribute("aria-selected", "false");
  });

  it("opens connectors on apps when you arrive from another view", async () => {
    const onSelect = renderPane("template");

    await userEvent.click(screen.getByRole("tab", { name: "Connectors" }));

    expect(onSelect).toHaveBeenCalledWith("mcp");
  });

  it("stays on the connector half you were already in", async () => {
    // Connectors holds two resource types. Re-picking the tab you are already
    // on must not silently move you from knowledge bases to apps.
    const onSelect = renderPane("knowledge");

    await userEvent.click(screen.getByRole("tab", { name: "Connectors" }));

    expect(onSelect).toHaveBeenCalledWith("knowledge");
  });

  it("splits the connector view into apps and knowledge bases", () => {
    renderPane("mcp");

    expect(screen.getByRole("tab", { name: /Apps/ })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: /Knowledge bases/ })).toBeInTheDocument();
  });

  it("keeps the split out of the other views", () => {
    // Templates and skills have nothing to split, so the second level must not
    // appear there.
    renderPane("template");

    expect(screen.queryByRole("tab", { name: /Knowledge bases/ })).not.toBeInTheDocument();
  });

  it("picks knowledge bases from the connector split", async () => {
    const onSelect = renderPane("mcp");

    await userEvent.click(screen.getByRole("tab", { name: /Knowledge bases/ }));

    expect(onSelect).toHaveBeenCalledWith("knowledge");
  });
});
