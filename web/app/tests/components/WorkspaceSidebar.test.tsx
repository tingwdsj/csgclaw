import { fireEvent, render, screen, within } from "@testing-library/react";
import { emptyAuthStatus } from "@/models/auth";
import { defaultAuthEnvironmentDraft } from "@/models/authEnvironment";
import { WorkspacePaneTypes, WorkspaceTabs } from "@/models/routing";
import { WorkspaceSidebar } from "@/pages/WorkspacePage/components/WorkspaceSidebar";
import type { WorkspaceSidebarProps } from "@/pages/WorkspacePage/components/WorkspaceSidebar/types";
import type { TranslateFn } from "@/models/conversations";

const labels: Record<string, string> = {
  activeNow: "active",
  agentTypeNotification: "Notification",
  agentsTab: "Agents",
  appearanceSettings: "Appearance",
  channelsSection: "Rooms",
  collapseSidebar: "Collapse sidebar",
  conversationAreaCollaboration: "Collaboration tasks",
  conversationAreaDialogs: "Conversations",
  conversationAreaTabsLabel: "Conversations and collaboration tasks",
  computerAgentsSection: "Agents",
  computerOverview: "Computer overview",
  computersSection: "Computers",
  configSettingsMenu: "Configuration",
  createCollaborationTaskHint: "Have several agents split the work",
  agentAreaAgents: "Agents",
  agentAreaTabsLabel: "Agents and teams",
  agentAreaTeams: "Teams",
  createAgent: "Create",
  createAgentTitle: "Create Agent",
  createAgentHint: "createAgentHint",
  createRoom: "Create room",
  createTeamHint: "createTeamHint",
  teamCreate: "Create team",
  directMessagesSection: "Direct messages",
  expandSidebar: "Expand sidebar",
  humanSection: "Human",
  localAgentConsole: "Local agent console",
  messagesTab: "Messages",
  modelProviderAdd: "Add model provider",
  navAgents: "Agents",
  navConversations: "Conversations & tasks",
  navResources: "Resources",
  navScheduledTasks: "Scheduled tasks",
  noNotificationBots: "No notification bots yet",
  noTeams: "No teams yet.",
  normalTasksTab: "Tasks",
  notificationsSection: "Notifications",
  resourcesConnectorKnowledge: "Knowledge and data",
  resourcesConnectorsSection: "Connectors",
  resourcesConnectorTools: "Tool services",
  resourcesModelProvidersSection: "Models",
  resourcesKnowledgeBasesLabel: "Knowledge bases",
  resourcesKnowledgeBaseAdded: "Added to MCP",
  resourcesSkillsLabel: "Skills",
  resourcesMCPAdd: "Add MCP",
  resourcesMCPLabel: "MCP",
  resourcesTab: "Resources",
  resourcesTemplatesSection: "Templates",
  scheduledTasksTab: "Scheduled",
  scheduledTaskCreate: "New scheduled task",
  settings: "Settings",
  tasksTab: "Tasks",
  teamsSection: "Teams",
  themeDark: "Dark",
  themeLight: "Light",
  workspaceSearchNoResults: "No matching results.",
  workspaceSearchPlaceholder: "Search",
};

const t: TranslateFn = (key, params) => {
  const label = labels[key] ?? key;
  if (!params) {
    return label;
  }
  return Object.entries(params).reduce(
    (current, [paramKey, value]) => current.replace(`{${paramKey}}`, String(value)),
    label,
  );
};

function renderSidebar(overrides: Partial<WorkspaceSidebarProps> = {}) {
  const props: WorkspaceSidebarProps = {
    activePane: { type: WorkspacePaneTypes.hub, id: "hub", resourceType: "template" },
    activeThreadRootID: "",
    activeTaskBoardView: "tasks",
    agentItems: [],
    agentsError: "",
    appVersion: "0.0.0",
    authBusy: false,
    authLoggingOut: false,
    authEnvironment: defaultAuthEnvironmentDraft(),
    authError: "",
    authPending: false,
    authStatus: emptyAuthStatus(),
    channels: [],
    collapsedWorkspaceGroups: {},
    currentUserID: "user-1",
    currentWorkspaceLabel: "Resources",
    directMessages: [],
    hub: {
      loaded: true,
      listError: "",
      selectedHubResourceType: "template",
      selectedHubSkillName: "",
      selectedHubTemplateId: "",
      skills: [{ name: "shell", description: "Shell helpers" }],
      skillsError: "",
      templates: [{ id: "worker-template", name: "Worker Template", role: "worker" }],
      uploadBusy: false,
      uploadError: "",
    } as unknown as WorkspaceSidebarProps["hub"],
    isSidebarCollapsed: false,
    locale: "en",
    modelProviders: {
      builtinProviders: [],
      customProviders: [],
      providers: [
        {
          builtin: true,
          display_name: "OpenAI",
          id: "openai",
          kind: "openai",
          models: ["gpt-4.1"],
          preset: "openai",
          status: "connected",
        },
      ],
    },
    modelProvidersLoaded: true,
    notificationAgentItems: [],
    onCollapseSidebar: vi.fn(),
    onAuthEnvironmentChange: vi.fn(),
    onCreateAgent: vi.fn(),
    onCreateModelProvider: vi.fn(),
    onCreateNotificationParticipant: vi.fn(),
    onCreateRoom: vi.fn(),
    onCreateTeam: vi.fn(),
    onExpandSidebar: vi.fn(),
    onLocaleChange: vi.fn(),
    onLogin: vi.fn(),
    onLogout: vi.fn(),
    onOpenConfigSettings: vi.fn(),
    onOpenSettings: vi.fn(),
    onOpenCreateScheduledTask: vi.fn(),
    onOpenCreateTask: vi.fn(),
    onOpenCreateTeam: vi.fn(),
    onOpenUpgrade: vi.fn(),
    onRefreshUpgradeStatus: vi.fn().mockResolvedValue(null),
    onUpgradeChannelChange: vi.fn(),
    onPreviewUser: vi.fn(),
    onSelectAgent: vi.fn(),
    onSelectComputer: vi.fn(),
    onSelectConversation: vi.fn(),
    onSelectHub: vi.fn(),
    onSelectHubSkill: vi.fn(),
    onSelectHubTemplate: vi.fn(),
    onSelectModelProvider: vi.fn(),
    onSelectHuman: vi.fn(),
    onSelectNotificationSection: vi.fn(),
    onSelectTask: vi.fn(),
    onSelectTaskBoardView: vi.fn(),
    onSelectTeam: vi.fn(),
    onSelectTeamSection: vi.fn(),
    onSelectThread: vi.fn(),
    onThemeChange: vi.fn(),
    onToggleWorkspaceGroup: vi.fn(),
    onViewTaskDetails: vi.fn(),
    onWorkspaceTabChange: vi.fn(),
    planningTaskID: "",
    roomCount: 0,
    runningAgentCount: 0,
    scheduledTaskCount: 0,
    showHubNewBadge: false,
    showUpgradeControls: false,
    suppressUpgradeIssue: false,
    taskCount: 0,
    taskItems: [],
    teamActionBusy: false,
    teamActionError: "",
    teams: [],
    t,
    theme: "light",
    threadCount: 0,
    threadGroups: [],
    upgradeBusy: false,
    upgradeChannelBusy: false,
    upgradeChannelError: "",
    upgradeChannelLocked: false,
    upgradeError: "",
    upgradePhase: "idle",
    upgradeStatus: null,
    usersById: new Map([["user-1", { id: "user-1", name: "User One" }]]),
    workerAgentItems: [],
    workspaceTab: WorkspaceTabs.hub,
    ...overrides,
  };

  return {
    props,
    ...render(<WorkspaceSidebar {...props} />),
  };
}

describe("WorkspaceSidebar", () => {
  it("keeps room creation only in the collaboration tab", () => {
    const onCreateRoom = vi.fn();

    // Opening a collaboration task switches the area to that tab, which is
    // where the collaboration list (and its create action) lives.
    renderSidebar({
      activePane: { type: WorkspacePaneTypes.conversation, id: "room-1" },
      channels: [{ id: "room-1", is_direct: false, members: [], messages: [], title: "Room one" }] as never,
      currentWorkspaceLabel: "Messages",
      onCreateRoom,
      workspaceTab: WorkspaceTabs.messages,
    });

    // The create action is the tab's own fixed button, not a header "+".
    const createRoomButtons = screen.getAllByRole("button", { name: /^Create room/ });
    expect(createRoomButtons).toHaveLength(1);

    fireEvent.click(createRoomButtons[0]);
    expect(onCreateRoom).toHaveBeenCalledTimes(1);
  });

  it("splits the conversations area into conversations and collaboration tasks", () => {
    renderSidebar({
      activePane: { type: WorkspacePaneTypes.conversation, id: "dm-1" },
      channels: [{ id: "room-1", is_direct: false, members: [], messages: [], title: "Room one" }] as never,
      directMessages: [
        { id: "dm-1", is_direct: true, members: ["user-1", "manager"], messages: [], title: "manager" },
      ] as never,
      usersById: new Map([
        ["user-1", { id: "user-1", name: "User One" }],
        ["manager", { id: "manager", name: "Manager" }],
      ]),
      workspaceTab: WorkspaceTabs.messages,
    });

    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((tab) => tab.textContent)).toEqual(["Conversations", "Collaboration tasks"]);

    // A direct conversation opens the conversations tab...
    expect(screen.getByRole("tab", { name: "Conversations" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("Manager")).toBeInTheDocument();
    expect(screen.queryByText("Room one")).not.toBeInTheDocument();

    // ...and switching tabs swaps the list rather than navigating away.
    fireEvent.click(screen.getByRole("tab", { name: "Collaboration tasks" }));
    expect(screen.getByText("Room one")).toBeInTheDocument();
    expect(screen.queryByText("Manager")).not.toBeInTheDocument();
    // The task board is pinned in the same tab, so no separate page is needed.
    expect(document.querySelector('[data-workspace-section="tasks"]')).toBeInTheDocument();
  });

  it("keeps MCP servers inside the connectors group rather than the rail", () => {
    const onSelectMCPServer = vi.fn();

    renderSidebar({
      activePane: { type: WorkspacePaneTypes.conversation, id: "" },
      hub: {
        loaded: true,
        listError: "",
        mcpServers: [],
        selectedHubResourceType: "skill",
        selectedHubSkillName: "shell",
        selectedHubTemplateId: "",
        skills: [{ name: "shell", description: "Shell helpers" }],
        skillsError: "",
        templates: [],
        uploadBusy: false,
        uploadError: "",
      } as unknown as WorkspaceSidebarProps["hub"],
      onSelectMCPServer,
      workspaceTab: WorkspaceTabs.hub,
    });

    // MCP is no longer a standalone navigation entry...
    expect(screen.queryByRole("button", { name: "MCP" })).not.toBeInTheDocument();

    // ...it lives under connectors, which keeps its create action reachable.
    const connectorSection = document.querySelector('[data-workspace-section="connectors"]');
    expect(connectorSection).toBeInTheDocument();
    fireEvent.click(within(connectorSection as HTMLElement).getByRole("button", { name: "Add MCP" }));

    expect(onSelectMCPServer).toHaveBeenCalledWith(null);
  });

  it("uses primary resource navigation to show the selected resource list", () => {
    const onToggleWorkspaceGroup = vi.fn();
    const onSelectModelProvider = vi.fn();

    const { props } = renderSidebar({
      collapsedWorkspaceGroups: { models: true },
      onSelectModelProvider,
      onToggleWorkspaceGroup,
    });

    expect(document.querySelector('[data-workspace-section="hub-templates"]')).toBeInTheDocument();
    expect(document.querySelector('[data-workspace-section="models"]')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Models" }));

    expect(onSelectModelProvider).toHaveBeenCalledWith(props.modelProviders?.providers[0]);
    expect(document.querySelector('[data-workspace-section="models"]')).toBeInTheDocument();
    expect(onToggleWorkspaceGroup).toHaveBeenCalledWith("models");
  });

  it("forwards knowledge base row selection from the context sidebar", () => {
    const knowledgeBase = {
      availability: "available" as const,
      configuredMCPName: "kb-investment",
      contentID: "kb-investment",
      description: "Investment knowledge base",
      id: "143",
      name: "Investment handbook",
    };
    const onSelectKnowledgeBase = vi.fn();

    renderSidebar({
      activePane: { type: WorkspacePaneTypes.hub, id: "143", resourceType: "knowledge" },
      hub: {
        loaded: true,
        listError: "",
        knowledgeBases: {
          copyBusyID: "",
          copyError: "",
          discoveryHasMore: false,
          discoveryItems: [],
          discoveryLoadError: "",
          discoveryLoading: false,
          discoveryLoadingMore: false,
          discoveryLoadMore: vi.fn(),
          discoveryRefetch: vi.fn(),
          items: [knowledgeBase],
          loadError: "",
          loading: false,
          loginRequired: false,
          requestMCPConfig: vi.fn(),
          search: "",
          setSearch: vi.fn(),
        },
        mcpServers: [],
        selectedHubResourceType: "knowledge",
        selectedKnowledgeBaseID: "143",
        selectedHubSkillName: "",
        selectedHubTemplateId: "",
        skills: [],
        skillsError: "",
        templates: [],
        uploadBusy: false,
        uploadError: "",
      } as unknown as WorkspaceSidebarProps["hub"],
      onSelectKnowledgeBase,
    });

    fireEvent.click(screen.getByRole("button", { name: /Investment handbook/ }));

    expect(onSelectKnowledgeBase).toHaveBeenCalledWith(knowledgeBase);
    expect(screen.getByText("Investment knowledge base")).toBeInTheDocument();
    expect(screen.queryByText("Added to MCP")).not.toBeInTheDocument();
  });

  it("searches configured knowledge bases by name and description", () => {
    renderSidebar({
      activePane: { type: WorkspacePaneTypes.hub, id: "143", resourceType: "knowledge" },
      hub: {
        loaded: true,
        listError: "",
        knowledgeBases: {
          copyBusyID: "",
          copyError: "",
          discoveryHasMore: false,
          discoveryItems: [],
          discoveryLoadError: "",
          discoveryLoading: false,
          discoveryLoadingMore: false,
          discoveryLoadMore: vi.fn(),
          discoveryRefetch: vi.fn(),
          items: [
            {
              availability: "available",
              configuredMCPName: "kb-investment",
              contentID: "kb-investment",
              description: "Investment knowledge base",
              id: "143",
              name: "招商知识库",
            },
            {
              availability: "available",
              configuredMCPName: "kb-tourism",
              contentID: "kb-tourism",
              description: "Travel guides",
              id: "144",
              name: "旅游知识库",
            },
          ],
          loadError: "",
          loading: false,
          loginRequired: false,
          requestMCPConfig: vi.fn(),
          search: "",
          setSearch: vi.fn(),
        },
        mcpServers: [],
        selectedHubResourceType: "knowledge",
        selectedKnowledgeBaseID: "143",
        selectedHubSkillName: "",
        selectedHubTemplateId: "",
        skills: [],
        skillsError: "",
        templates: [],
        uploadBusy: false,
        uploadError: "",
      } as unknown as WorkspaceSidebarProps["hub"],
    });

    const search = screen.getByRole("searchbox", { name: "Search" });
    fireEvent.change(search, { target: { value: "investment" } });
    expect(screen.getByRole("button", { name: /招商知识库/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /旅游知识库/ })).not.toBeInTheDocument();

    fireEvent.change(search, { target: { value: "旅游" } });
    expect(screen.getByRole("button", { name: /旅游知识库/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /招商知识库/ })).not.toBeInTheDocument();
  });

  it("omits counts from resource navigation items", () => {
    renderSidebar({
      hub: {
        loaded: true,
        listError: "",
        selectedHubResourceType: "template",
        selectedHubSkillName: "",
        selectedHubTemplateId: "",
        skills: [
          { name: "shell", description: "Shell helpers" },
          { name: "review", description: "Review helpers" },
          { name: "ship", description: "Release helpers" },
        ],
        skillsError: "",
        templates: [
          { id: "worker-template", name: "Worker Template", role: "worker" },
          { id: "manager-template", name: "Manager Template", role: "manager" },
        ],
        uploadBusy: false,
        uploadError: "",
      } as unknown as WorkspaceSidebarProps["hub"],
      modelProviders: {
        builtinProviders: [],
        customProviders: [],
        providers: [
          {
            builtin: true,
            display_name: "OpenAI",
            id: "openai",
            kind: "openai",
            models: ["gpt-4.1"],
            preset: "openai",
            status: "connected",
          },
          {
            builtin: true,
            display_name: "Claude Code",
            id: "claude-code",
            kind: "anthropic",
            models: ["claude-sonnet-4"],
            preset: "custom",
            status: "connected",
          },
          {
            builtin: false,
            display_name: "Local",
            id: "local",
            kind: "openai-compatible",
            models: ["local-model"],
            preset: "custom",
            status: "connected",
          },
          {
            builtin: false,
            display_name: "Test",
            id: "test",
            kind: "openai-compatible",
            models: [],
            preset: "custom",
            status: "disconnected",
          },
        ],
      },
    });

    // The rail is five areas and carries no counts...
    expect(screen.getByRole("button", { name: "Resources" })).toHaveTextContent("Resources");
    expect(screen.getByRole("button", { name: "Resources" })).not.toHaveTextContent("2");

    // ...and the per-resource rail entries it used to have are gone. Those
    // resources now appear as groups inside the Resources area.
    for (const gone of ["Templates", "Skills", "Knowledge bases", "MCP", "Models"]) {
      expect(screen.queryByRole("button", { name: gone })).not.toBeInTheDocument();
    }
  });

  it("keeps the contextual sidebar visible when the primary rail is collapsed", () => {
    renderSidebar({ isSidebarCollapsed: true });

    const searchInput = screen.getByRole("searchbox", { name: "Search" });
    const contextAside = searchInput.closest("aside");

    expect(searchInput).toBeInTheDocument();
    expect(contextAside).not.toHaveAttribute("aria-hidden");
    expect(contextAside).not.toHaveAttribute("inert");
  });

  it("opens the scheduled task view from the task navigation", () => {
    const onSelectTask = vi.fn();
    const onSelectTaskBoardView = vi.fn();

    renderSidebar({
      activePane: { type: WorkspacePaneTypes.task, id: "" },
      activeTaskBoardView: "scheduled",
      currentWorkspaceLabel: "Task overview",
      onSelectTask,
      onSelectTaskBoardView,
      scheduledTaskCount: 2,
      workspaceTab: WorkspaceTabs.tasks,
    });

    fireEvent.click(screen.getByRole("button", { name: "Scheduled tasks" }));

    expect(onSelectTaskBoardView).toHaveBeenCalledWith("scheduled");
    expect(onSelectTask).toHaveBeenCalledTimes(1);
  });

  it("renders the selected Human section as entity rows without a nested Human group", () => {
    renderSidebar({
      activePane: { type: WorkspacePaneTypes.human, id: "user-1" },
      currentWorkspaceLabel: "Human",
      workspaceTab: WorkspaceTabs.agents,
    });

    expect(document.querySelector('[data-workspace-section="humans"]')).toBeInTheDocument();
    expect(document.querySelector('button[aria-controls="workspace-group-items-humans"]')).not.toBeInTheDocument();
    expect(screen.getByText("User One")).toBeInTheDocument();
  });

  it("surfaces notification agents through the agent list instead of a section", () => {
    renderSidebar({
      activePane: { type: WorkspacePaneTypes.agent, id: "bot-1" },
      notificationAgentItems: [{ id: "bot-1", name: "Alert bot", role: "worker" }] as never,
      workspaceTab: WorkspaceTabs.agents,
    });

    // No standalone navigation entry survives...
    expect(screen.queryByRole("button", { name: "Notifications" })).not.toBeInTheDocument();
    // ...the agent shows up in the agent list, tagged by type.
    expect(screen.getByText("Alert bot")).toBeInTheDocument();
    expect(screen.getByText("Notification")).toBeInTheDocument();
  });

  it("splits the agents area into agents and teams tabs", () => {
    renderSidebar({
      activePane: { type: WorkspacePaneTypes.agent, id: "manager" },
      workerAgentItems: [{ id: "manager", name: "manager", role: "manager" }] as never,
      workspaceTab: WorkspaceTabs.agents,
    });

    // The rail has no teams entry; the area switches lists instead.
    expect(screen.queryByRole("button", { name: "Teams" })).not.toBeInTheDocument();

    const tabs = screen.getAllByRole("tab");
    expect(tabs.map((tab) => tab.textContent)).toEqual(["Agents", "Teams"]);
    // Opening an agent selects the agents tab...
    expect(screen.getByRole("tab", { name: "Agents" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("button", { name: /Create Agent/ })).toBeInTheDocument();

    // ...and switching tabs swaps the list and its create action.
    fireEvent.click(screen.getByRole("tab", { name: "Teams" }));
    expect(screen.getByRole("tab", { name: "Teams" })).toHaveAttribute("aria-selected", "true");
    expect(screen.getByRole("button", { name: /Create team/ })).toBeInTheDocument();
  });

  it("opens the settings page from the bottom settings entry without changing workspace tabs", () => {
    const onOpenSettings = vi.fn();
    const onWorkspaceTabChange = vi.fn();

    renderSidebar({ onOpenSettings, onWorkspaceTabChange });

    fireEvent.click(screen.getByRole("button", { name: "Settings" }));

    expect(onOpenSettings).toHaveBeenCalledTimes(1);
    expect(onWorkspaceTabChange).not.toHaveBeenCalled();
  });
});
