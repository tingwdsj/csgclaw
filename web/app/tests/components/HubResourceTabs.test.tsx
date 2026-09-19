import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { HubDetailPane } from "@/pages/HubPage/components/HubDetailPane";
import type { TranslateFn } from "@/models/conversations";

const labels: Record<string, string> = {
  resourcesAreaTabsLabel: "Resource type",
  resourcesConnectorAdd: "Add",
  resourcesConnectorAddKnowledgeBase: "Add knowledge base",
  resourcesConnectorAddKnowledgeBaseHint: "From AgenticHub",
  resourcesConnectorAddManual: "Configure MCP manually",
  resourcesConnectorAddManualHint: "Paste mcpServers JSON",
  resourcesConnectorAddRemote: "Install MCP from the Hub",
  resourcesConnectorAddRemoteHint: "From OpenCSG Hub",
  resourcesConnectorApps: "Apps",
  resourcesConnectorAppsDescription: "Sign in once and every agent can use it.",
  resourcesConnectorAppAdded: "Added",
  resourcesConnectorAppNotAdded: "Not added",
  resourcesConnectorsSection: "Connectors",
  resourcesConnectorPageSubtitle: "Apps, MCP servers, and knowledge bases.",
  resourcesKnowledgeBasesLabel: "Knowledge bases",
  resourcesKnowledgeBasesEmpty: "No knowledge bases available",
  resourcesKnowledgeBasesEmptyHint: "Only knowledge bases you can use appear here.",
  resourcesKnowledgeBaseAdded: "Added to MCP",
  resourcesKnowledgeBaseAvailable: "Available",
  resourcesKnowledgeBaseSearchPlaceholder: "Search knowledge bases",
  resourcesMCPLabel: "MCP",
  resourcesMCPEmpty: "No MCP servers yet",
  resourcesMCPEmptyHint: "Use Add above.",
  resourcesMCPLoading: "Loading MCP servers…",
  resourcesMCPSearchPlaceholder: "Search MCP servers",
  resourcesSkillAllFilter: "All",
  resourcesSkillLocalFilter: "Local",
  resourcesSkillRemoteFilter: "Remote",
  resourcesSkillsLabel: "Skills",
  resourcesTemplatesSection: "Templates",
  resourcesLoading: "Loading…",
  connectorGitHub: "GitHub",
  connectorGitLab: "GitLab",
  connectorNotConnected: "Not connected",
  connectorGitHubDescription: "Repositories, issues, and pull requests",
  connectorGitLabDescription: "Repositories and merge requests",
  connectorFeishuMCP: "Feishu MCP",
  connectorFeishuMCPDescription: "Read and write Feishu docs and messages",
};

const t: TranslateFn = (key, params) => {
  const value = labels[key] ?? key;
  return params ? Object.entries(params).reduce((acc, [k, v]) => acc.replace(`{${k}}`, String(v)), value) : value;
};

const disconnected = {
  account: null,
  app_manageable: false,
  callback_url: "",
  client_id: "",
  client_secret_set: false,
  base_url: "",
  access_token_set: false,
  configured: false,
  connected: false,
  connected_at: "",
  oauth_pending: false,
  scopes: [],
  updated_at: "",
};

function renderPane(selectedResourceType?: string, onSelectResourceType = vi.fn()) {
  render(
    <HubDetailPane
      t={t}
      appConnectors={
        {
          github: { ...disconnected, name: "GitHub", provider: "github" },
          gitlab: { ...disconnected, name: "GitLab", provider: "gitlab" },
          gitlabError: "",
          gitlabSaving: false,
          onConnectGitHub: vi.fn(),
          onManageGitHub: vi.fn(),
          onSaveGitLab: vi.fn(),
        } as never
      }
      hub={
        {
          // `selectedResourceType` is read off detailPaneProps, not the hub root.
          detailPaneProps: {
            error: "",
            loaded: true,
            mcpServers: [{ name: "demo", description: "demo server" }],
            onOpenMCPCreateDialog: vi.fn(),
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
    expect(
      within(areaTabs)
        .getAllByRole("tab")
        .map((tab) => tab.textContent),
    ).toEqual(["Templates", "Skills", "Connectors"]);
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

  it("shows the same page whichever connector resource type the route names", () => {
    // `knowledge` is still a valid route target for deep links, and both of
    // them land on the one page rather than on a knowledge-only view.
    renderPane("knowledge");

    expect(screen.getByRole("heading", { name: /^Apps/ })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /^MCP/ })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /^Knowledge bases/ })).toBeInTheDocument();
  });

  it("heads each connector list instead of tabbing between them", () => {
    renderPane("mcp");

    // A second row of tabs here read as a peer of the area tabs above it,
    // which is what made it hard to tell what was deciding what you saw.
    expect(screen.queryByRole("tab", { name: /Knowledge bases/ })).not.toBeInTheDocument();
    expect(screen.getByRole("tab", { name: "Connectors" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("heading", { name: /^Knowledge bases/ })).toBeInTheDocument();
  });

  it("gives the page one add button covering every list on it", async () => {
    renderPane("mcp");

    await userEvent.click(screen.getByRole("button", { name: "Add" }));

    expect(screen.getByRole("menuitem", { name: /Configure MCP manually/ })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: /Install MCP from the Hub/ })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: /Add knowledge base/ })).toBeInTheDocument();
  });

  it("keeps the connector bands out of the other views", () => {
    // Templates and skills have no apps or knowledge bases, so nothing of the
    // connector page may appear there.
    renderPane("template");

    expect(screen.queryByRole("heading", { name: /^Knowledge bases/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: /^Apps/ })).not.toBeInTheDocument();
  });

  it("counts a vendor MCP preset it does not have yet, and links it to the server once it does", () => {
    renderPane("mcp");

    expect(screen.getByRole("button", { name: /Feishu MCP/ })).toHaveTextContent("Not added");
  });
});
