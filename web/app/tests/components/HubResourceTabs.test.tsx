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
  resourcesConnectorSearchPlaceholder: "Search connectors",
  resourcesConnectorsSection: "Connectors",
  resourcesConnectorPageSubtitle: "Apps, MCP servers, and knowledge bases.",
  resourcesKnowledgeBasesLabel: "Knowledge bases",
  resourcesKnowledgeBasesEmpty: "No knowledge bases available",
  resourcesKnowledgeBasesEmptyHint: "Only knowledge bases you can use appear here.",
  resourcesKnowledgeBaseAdded: "Added to MCP",
  resourcesKnowledgeBaseAvailable: "Available",
  resourcesMCPLabel: "MCP",
  resourcesMCPEmpty: "No MCP servers yet",
  resourcesMCPEmptyHint: "Use Add above.",
  resourcesMCPLoading: "Loading MCP servers…",
  resourcesSkillAllFilter: "All",
  resourcesSkillLocalFilter: "Local",
  resourcesSkillRemoteFilter: "Remote",
  resourcesSkillsLabel: "Skills",
  resourcesTemplatesSection: "Templates",
  resourcesLoading: "Loading…",
  workspaceSearchNoResults: "No results",
  connectorGitHub: "GitHub",
  connectorGitLab: "GitLab",
  connectorConnected: "Connected",
  connectorConnecting: "Connecting",
  connectorDisconnecting: "Disconnecting",
  connectorNotConnected: "Not connected",
  connectorConnect: "Connect",
  connectorCancelConnect: "Cancel",
  connectorManage: "Manage",
  connectorDisconnect: "Disconnect",
  connectorEdit: "Edit",
  connectorAddPresetMCP: "Configure",
  connectorOpenPresetMCP: "Open",
  connectorGitHubDescription: "Repositories, issues, and pull requests",
  connectorGitLabDescription: "Repositories and merge requests",
  connectorGitHubConnectedAs: "Connected as {user}",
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

type ConnectorOverrides = {
  busyAction?: string;
  busyProvider?: string;
  github?: Record<string, unknown>;
  gitlab?: Record<string, unknown>;
  pending?: boolean;
};

function renderPane(
  selectedResourceType?: string,
  onSelectResourceType = vi.fn(),
  connectors: ConnectorOverrides = {},
  detailPaneProps: Record<string, unknown> = {},
) {
  const onDisconnectGitHub = vi.fn();
  const onDisconnectGitLab = vi.fn();
  render(
    <HubDetailPane
      t={t}
      appConnectors={
        {
          busyAction: "",
          busyProvider: "",
          github: { ...disconnected, name: "GitHub", provider: "github", ...connectors.github },
          gitlab: { ...disconnected, name: "GitLab", provider: "gitlab", ...connectors.gitlab },
          gitlabError: "",
          gitlabSaving: false,
          onConnectGitHub: vi.fn(),
          onDisconnectGitHub,
          onDisconnectGitLab,
          onManageGitHub: vi.fn(),
          onSaveGitLab: vi.fn(),
          pending: false,
          ...connectors,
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
            ...detailPaneProps,
          },
        } as never
      }
      onSelectResourceType={onSelectResourceType}
    />,
  );
  return { onDisconnectGitHub, onDisconnectGitLab, onSelectResourceType };
}

describe("HubDetailPane connector page", () => {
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
    const { onSelectResourceType } = renderPane("template");

    await userEvent.click(screen.getByRole("tab", { name: "Connectors" }));

    expect(onSelectResourceType).toHaveBeenCalledWith("mcp");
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

  it("narrows every list through the one search on the page", async () => {
    const user = userEvent.setup();
    renderPane(
      "mcp",
      vi.fn(),
      {},
      {
        knowledgeBases: {
          items: [{ id: "kb", name: "Investment handbook", description: "Research notes" }],
        },
      },
    );

    await user.type(screen.getByRole("searchbox", { name: "Search connectors" }), "investment");

    // The two lists with nothing matching are gone rather than left standing
    // there empty; the one that matched is what is left.
    expect(screen.queryByRole("heading", { name: /^Apps/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: /^MCP/ })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /^Knowledge bases/ })).toBeInTheDocument();
    expect(screen.getByText("Investment handbook")).toBeInTheDocument();
  });

  it("says nothing matched rather than showing three empty lists", async () => {
    const user = userEvent.setup();
    renderPane("mcp");

    await user.type(screen.getByRole("searchbox", { name: "Search connectors" }), "nothing-like-this");

    expect(screen.getByText("No results")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: /^Apps/ })).not.toBeInTheDocument();
  });

  it("keeps the connector bands out of the other views", () => {
    // Templates and skills have no apps or knowledge bases, so nothing of the
    // connector page may appear there.
    renderPane("template");

    expect(screen.queryByRole("heading", { name: /^Knowledge bases/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: /^Apps/ })).not.toBeInTheDocument();
  });
});

/**
 * An app is a connection CSGClaw holds with an outside service, so what the
 * card offers depends on where that connection is: nothing yet, a round trip
 * through the vendor, or live. "Not connected" alone collapsed the first two
 * into one, which is exactly when the reader most needs to tell them apart.
 */
describe("HubDetailPane app connection state", () => {
  it("offers to connect an app that has never been connected", () => {
    renderPane("mcp");

    const github = screen.getByText("GitHub").closest('[class*="hub-skill-list-card"]') as HTMLElement;
    expect(github).toHaveTextContent("Not connected");
    expect(within(github).getByRole("button", { name: "Connect" })).toBeInTheDocument();
  });

  it("says it is connecting, and offers to call the round trip off", () => {
    renderPane("mcp", vi.fn(), { pending: true });

    const github = screen.getByText("GitHub").closest('[class*="hub-skill-list-card"]') as HTMLElement;
    expect(github).toHaveTextContent("Connecting");
    expect(within(github).getByRole("button", { name: "Cancel" })).toBeInTheDocument();
    expect(within(github).queryByRole("button", { name: "Connect" })).not.toBeInTheDocument();
  });

  it("shows who a connected app is connected as, and both ways out", () => {
    renderPane("mcp", vi.fn(), {
      github: { connected: true, account: { login: "octocat" } },
    });

    const github = screen.getByText("GitHub").closest('[class*="hub-skill-list-card"]') as HTMLElement;
    expect(github).toHaveTextContent("Connected as octocat");
    expect(within(github).getByRole("button", { name: "Manage" })).toBeInTheDocument();
    expect(within(github).getByRole("button", { name: "Disconnect" })).toBeInTheDocument();
  });

  it("cancels a connect by disconnecting, which is what clears the pending authorization", async () => {
    const { onDisconnectGitHub } = renderPane("mcp", vi.fn(), { pending: true });

    await userEvent.click(screen.getByRole("button", { name: "Cancel" }));

    expect(onDisconnectGitHub).toHaveBeenCalledOnce();
  });

  it("tells a connecting app apart from a disconnecting one", () => {
    renderPane("mcp", vi.fn(), { busyAction: "disconnect" });

    expect(screen.getByText("GitHub").closest('[class*="hub-skill-list-card"]') as HTMLElement).toHaveTextContent(
      "Disconnecting",
    );
  });

  it("keeps GitLab's busy state on GitLab", () => {
    // GitLab is the only provider that names itself while it works, so this is
    // also the check that GitHub is not swept up by it.
    renderPane("mcp", vi.fn(), { busyAction: "disconnect", busyProvider: "gitlab" });

    expect(screen.getByText("GitHub").closest('[class*="hub-skill-list-card"]') as HTMLElement).toHaveTextContent(
      "Not connected",
    );
    expect(screen.getByText("GitLab").closest('[class*="hub-skill-list-card"]') as HTMLElement).toHaveTextContent(
      "Disconnecting",
    );
  });

  it("offers a vendor MCP preset as a configuration to add, not as a connection", () => {
    renderPane("mcp");

    const feishu = screen.getByText("Feishu MCP").closest('[class*="hub-skill-list-card"]') as HTMLElement;
    expect(feishu).toHaveTextContent("Not added");
    // Not the header's Add: this one opens the configuration form, because the
    // App ID and secret are the user's to fill in.
    expect(within(feishu).getByRole("button", { name: "Configure" })).toBeInTheDocument();
  });
});
