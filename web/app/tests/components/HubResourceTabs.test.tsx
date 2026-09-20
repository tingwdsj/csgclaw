import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { HubDetailPane } from "@/pages/HubPage/components/HubDetailPane";
import type { TranslateFn } from "@/models/conversations";

const labels: Record<string, string> = {
  resourcesAreaTabsLabel: "Resource type",
  resourcesConnectorAdd: "Add",
  resourcesConnectorAddManual: "Configure MCP manually",
  resourcesConnectorAddManualHint: "Paste mcpServers JSON",
  resourcesConnectorAddRemote: "Install MCP from the Hub",
  resourcesConnectorAddRemoteHint: "From OpenCSG Hub",
  resourcesConnectorSearchPlaceholder: "Search connectors",
  resourcesConnectorsSection: "Connectors",
  resourcesConnectorPageSubtitle: "Apps, MCP servers, and knowledge bases.",
  resourcesKnowledgeBasesLabel: "Knowledge bases",
  resourcesKnowledgeBasesEmpty: "No knowledge bases available",
  resourcesKnowledgeBasesEmptyHint: "Only knowledge bases you can use appear here.",
  resourcesKnowledgeBaseSearchPlaceholder: "Search knowledge bases",
  resourcesKnowledgeBasesDescription: "Remote knowledge bases from AgenticHub.",
  resourcesKnowledgeBaseAddMCP: "Add to MCP",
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
  connectorGitHubDescription: "Repositories, issues, and pull requests",
  connectorGitLabDescription: "Repositories and merge requests",
  connectorGitHubConnectedAs: "Connected as {user}",
  connectorFeishu: "Feishu",
  connectorFeishuDescription: "Read and write Feishu docs and messages",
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
            mcpServers: [
              { name: "demo", description: "demo server", config: { url: "https://example.test/mcp" } },
            ],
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
  it("offers the area's four views as peers of one another", () => {
    renderPane("template");

    // Scoped to the area's own tablist: the views inside it carry tablists of
    // their own (all / remote / local / builtin), which are a different level.
    const areaTabs = screen.getByRole("tablist", { name: "Resource type" });
    expect(
      within(areaTabs)
        .getAllByRole("tab")
        .map((tab) => tab.textContent),
    ).toEqual(["Templates", "Skills", "Connectors", "Knowledge bases"]);
  });

  it("marks the view the connector pane is actually showing", () => {
    renderPane("knowledge");

    expect(screen.getByRole("tab", { name: "Knowledge bases" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("tab", { name: "Templates" })).toHaveAttribute("aria-selected", "false");
  });

  it("opens connectors on apps when you arrive from another view", async () => {
    const { onSelectResourceType } = renderPane("template");

    await userEvent.click(screen.getByRole("tab", { name: "Connectors" }));

    expect(onSelectResourceType).toHaveBeenCalledWith("mcp");
  });

  it("gives knowledge bases their own view rather than a band of connectors", () => {
    // They are MCP servers underneath, but you pick them from a catalogue you
    // are signed in to; a tab called Connectors does not describe them.
    renderPane("knowledge");

    expect(screen.getByRole("tab", { name: "Knowledge bases" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("heading", { name: /^Knowledge bases/ })).toBeInTheDocument();
    expect(screen.queryByText("GitHub")).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: /^MCP/ })).not.toBeInTheDocument();
  });

  it("opens connectors on the connector page, and knowledge on its own", async () => {
    const { onSelectResourceType } = renderPane("template");

    await userEvent.click(screen.getByRole("tab", { name: "Connectors" }));
    expect(onSelectResourceType).toHaveBeenCalledWith("mcp");

    await userEvent.click(screen.getByRole("tab", { name: "Knowledge bases" }));
    expect(onSelectResourceType).toHaveBeenCalledWith("knowledge");
  });

  it("keeps the apps on the connector page under its own heading", () => {
    renderPane("mcp");

    expect(screen.getByRole("tab", { name: "Connectors" })).toHaveAttribute("aria-selected", "true");
    // The apps have no heading of their own — what they are is a set of things
    // CSGClaw can do for you, and that does not need a label to be read.
    expect(screen.getByText("GitHub")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /^MCP/ })).toBeInTheDocument();
  });

  it("gives the connector page one add button covering both ways to add a server", async () => {
    renderPane("mcp");

    await userEvent.click(screen.getByRole("button", { name: "Add" }));

    expect(screen.getByRole("menuitem", { name: /Configure MCP manually/ })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: /Install MCP from the Hub/ })).toBeInTheDocument();
    // Knowledge bases are a view of their own with their own way in, so they
    // are not a third item on a menu about servers.
    expect(screen.queryByRole("menuitem", { name: /knowledge base/i })).not.toBeInTheDocument();
  });

  it("narrows the connector page through its one search", async () => {
    const user = userEvent.setup();
    renderPane("mcp");

    await user.type(screen.getByRole("searchbox", { name: "Search connectors" }), "nothing-like-this");

    expect(screen.getByText("No results")).toBeInTheDocument();
    expect(screen.queryByText("GitHub")).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: /^MCP/ })).not.toBeInTheDocument();
  });

  it("narrows the knowledge view through its own search", async () => {
    const user = userEvent.setup();
    renderPane("knowledge", vi.fn(), {}, {
      knowledgeBases: {
        items: [{ id: "kb", name: "Investment handbook", description: "Research notes" }],
      },
    });

    expect(screen.getByText("Investment handbook")).toBeInTheDocument();

    await user.type(screen.getByRole("searchbox", { name: "Search knowledge bases" }), "nothing-like-this");

    expect(screen.queryByText("Investment handbook")).not.toBeInTheDocument();
    expect(screen.getByText("No results")).toBeInTheDocument();
  });

  it("keeps knowledge-base servers out of the MCP list", () => {
    // A knowledge base is an MCP server, but it is not a general one: it
    // carries its own authorisation and only a signed-in account that has been
    // granted it can use it. It already has a band of its own, so listing it
    // here too said the same thing twice.
    renderPane("mcp", vi.fn(), {}, {
      mcpServers: [
        { name: "demo", description: "demo server" },
        {
          name: "kb_investment",
          description: "Investment knowledge base",
          config: {
            type: "remote",
            url: "https://example.test/mcp",
            _meta: {
              "com.opencsg/mcp": {
                auth_type: "csghub_access_token",
                content_id: "kb-investment",
                resource_id: "143",
                type: "llm_wiki",
              },
            },
          },
        },
      ],
    });

    expect(screen.getByText("demo")).toBeInTheDocument();
    expect(screen.queryByText("kb_investment")).not.toBeInTheDocument();
    // The count is what is actually there, not what the server happens to hold.
    expect(screen.getByRole("heading", { name: /^MCP1$/ })).toBeInTheDocument();
  });

  it("treats an OpenCSG gateway server as account-bound too", () => {
    // Knowledge bases are one kind of account-bound server, not the only one.
    // The marker is the namespace and auth type, not the type field.
    renderPane("mcp", vi.fn(), {}, {
      mcpServers: [
        {
          name: "gateway_tool",
          config: {
            url: "https://example.test/mcp",
            _meta: {
              "com.opencsg/mcp": { auth_type: "csghub_access_token", type: "opencsg_mcp_gateway" },
            },
          },
        },
      ],
    });

    expect(screen.queryByText("gateway_tool")).not.toBeInTheDocument();
  });

  it("says on each card whether CSGClaw runs it or only calls it", () => {
    renderPane("mcp", vi.fn(), {}, {
      mcpServers: [
        { name: "filesystem", description: "local files", config: { command: "npx", args: ["-y", "srv"] } },
        { name: "demo", description: "demo server", config: { url: "https://example.test/mcp" } },
      ],
    });

    // Where a server runs is a property of the server, so it rides on the
    // server — two lists for two labels was a shelf nobody asked for.
    const local = screen.getByText("filesystem").closest('[class*="hub-skill-list-card"]') as HTMLElement;
    const remote = screen.getByText("demo").closest('[class*="hub-skill-list-card"]') as HTMLElement;
    expect(local).toHaveTextContent("Local");
    expect(remote).toHaveTextContent("Remote");
  });

  it("keeps the connector views out of templates and skills", () => {
    renderPane("template");

    expect(screen.queryByRole("heading", { name: /^Knowledge bases/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: /^MCP/ })).not.toBeInTheDocument();
    expect(screen.queryByText("GitHub")).not.toBeInTheDocument();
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

  it("sends a preset app out to the vendor to authorize, and says whether that server exists yet", () => {
    const opened: string[] = [];
    const open = vi.spyOn(window, "open").mockImplementation((url) => {
      opened.push(String(url));
      return null;
    });
    try {
      renderPane("mcp");

      const feishu = screen.getByText("Feishu").closest('[class*="hub-skill-list-card"]') as HTMLElement;
      expect(feishu).toHaveTextContent("Not connected");

      fireEvent.click(within(feishu).getByRole("button", { name: "Connect" }));
    } finally {
      open.mockRestore();
    }

    expect(opened).toEqual(["https://open.feishu.cn/page/launcher?from=onboard"]);
  });
});
