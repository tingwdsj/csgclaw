import { fireEvent, render, screen, within } from "@testing-library/react";
import { vi, type Mock } from "vitest";
import { WorkspaceTabPanels } from "@/pages/WorkspacePage/components/WorkspaceSidebar/WorkspaceTabPanels";
import { WorkspacePaneTypes, WorkspaceTabs } from "@/models/routing";
import type { AgentLike } from "@/models/agents";
import type { TranslateFn } from "@/models/conversations";
import type { WorkspaceTask } from "@/models/tasks";
import type { WorkspaceSidebarProps } from "@/pages/WorkspacePage/components/WorkspaceSidebar/types";

const labels: Record<string, string> = {
  agentsTab: "Agents",
  agentAreaAgents: "Agents",
  agentAreaTeams: "Teams",
  agentAreaTabsLabel: "Agents and teams",
  computerAgentsSection: "Agents",
  createAgentHint: "createAgentHint",
  createTeamHint: "createTeamHint",
  teamCreate: "Create team",
  computersSection: "Computers",
  resourcesMCPAdd: "Add MCP",
  resourcesConnectorKnowledge: "Knowledge and data",
  resourcesConnectorsSection: "Connectors",
  resourcesConnectorTools: "Tool services",
  collaborationEmptyHint: "collaborationEmptyHint",
  createCollaborationTaskHint: "Have several agents split the work",
  createRoom: "Create room",
  conversationGroupEmpty: "No conversations yet",
  noChannels: "No collaboration tasks yet",
  conversationGroupEmptyHint: "Use + on the right to start one",
  deleteConversation: "deleteConversation",
  resourcesMCPEmpty: "No MCP servers",
  roomTaskProgressBadge: "Subtasks completed: {done}/{total}",
  resourcesMCPLabel: "MCP",
  resourcesSkillsEmpty: "No skills",
  resourcesSkillsLabel: "Skills",
  resourcesModelProvidersSection: "Model Providers",
  resourcesSkillRemoteInstallFailed: "Install failed",
  resourcesSkillRemoteInstallAction: "Install",
  resourcesSkillRemoteInstallTab: "Community install",
  resourcesSkillRemoteInstalling: "Installing",
  resourcesSkillRemoteReplaceAction: "Replace",
  resourcesSkillRemoteSearchPlaceholder: "Search community skills",
  resourcesSkillRemoteSkillsEmpty: "No community skills",
  resourcesSkillRemoteSkillsLoading: "Loading community skills",
  resourcesSkillUpload: "Upload skill",
  resourcesSkillUploadDropHint: "Only zip",
  resourcesSkillUploadDropTitle: "Choose zip",
  resourcesSkillUploadSubmit: "Upload",
  resourcesSkillUploadSubtitle: "Upload or remote",
  resourcesSkillUploadZipTab: "Upload zip",
  resourcesTab: "Resources",
  resourcesTemplatesSection: "Templates",
  close: "Close",
  humanSection: "Human",
  localComputer: "Local computer",
  noAgents: "No workers yet.",
  noTeams: "No teams yet.",
  notificationsSection: "Notifications",
  profilePreview: "Profile preview",
  taskCreate: "New task",
  tasksTab: "Tasks",
  normalTasksTab: "Normal tasks",
  scheduledTaskCreate: "New scheduled task",
  scheduledTasksTab: "Scheduled",
  teamsSection: "Teams",
};

const t: TranslateFn = (key, params = {}) => {
  if (key === "teamMembersCount") {
    return `${params.count ?? 0} members`;
  }
  return labels[key] ?? key;
};

const managerAgent: AgentLike = {
  id: "manager",
  name: "manager",
  role: "manager",
  provider: "api",
  model_id: "gpt-5-high",
  available: true,
};

const hub: WorkspaceSidebarProps["hub"] = {
  listError: "",
  loaded: true,
  selectedHubTemplateId: "",
  selectedHubResourceType: "skill",
  selectedMCPServerName: "filesystem",
  selectedHubSkillName: "demo-skill",
  mcpServers: [
    {
      name: "filesystem",
      config: { command: "npx", args: ["-y", "@modelcontextprotocol/server-filesystem"] },
      description: "npx -y @modelcontextprotocol/server-filesystem",
    },
    {
      name: "github",
      config: { url: "https://github.example/mcp" },
      description: "https://github.example/mcp",
    },
  ],
  remoteSkills: [{ name: "agent-builder", description: "Build agents", remotePath: "AIWizards/agent-builder" }],
  remoteSkillsError: "",
  remoteSkillsLoading: false,
  skills: [{ name: "demo-skill", description: "Demo skill" }],
  templates: [{ id: "builtin/demo", name: "demo-template", description: "Demo template" }],
} as unknown as WorkspaceSidebarProps["hub"];

describe("WorkspaceTabPanels", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  function renderAgentsPanel(
    options: {
      activePane?: WorkspaceSidebarProps["activePane"];
      agentAreaTab?: React.ComponentProps<typeof WorkspaceTabPanels>["agentAreaTab"];
      contextSectionId?: React.ComponentProps<typeof WorkspaceTabPanels>["contextSectionId"];
      notificationAgentItems?: AgentLike[];
      onSelectHuman?: Mock;
    } = {},
  ) {
    const onSelectHuman = options.onSelectHuman ?? vi.fn();
    const { container } = render(
      <WorkspaceTabPanels
        activePane={options.activePane ?? { type: WorkspacePaneTypes.computer, id: "local" }}
        activeThreadRootID=""
        agentItems={[managerAgent]}
        agentAreaTab={options.agentAreaTab}
        contextSectionId={options.contextSectionId}
        agentsError=""
        channels={[]}
        collapsedWorkspaceGroups={{}}
        currentUserID="u-admin"
        directMessages={[]}
        hub={hub}
        locale="en"
        notificationAgentItems={options.notificationAgentItems ?? []}
        onCreateAgent={() => {}}
        onCreateNotificationParticipant={() => {}}
        onCreateRoom={() => {}}
        onOpenCreateTask={() => {}}
        onOpenCreateTeam={() => {}}
        onPreviewUser={() => {}}
        onSelectAgent={() => {}}
        onSelectComputer={() => {}}
        onSelectConversation={() => {}}
        onSelectHuman={onSelectHuman}
        onSelectHubSkill={() => {}}
        onSelectHubTemplate={() => {}}
        onSelectTask={() => {}}
        onSelectTeam={() => {}}
        onSelectThread={() => {}}
        onToggleWorkspaceGroup={() => {}}
        onViewTaskDetails={() => {}}
        t={t}
        taskCount={0}
        taskItems={[]}
        teams={[]}
        threadGroups={[]}
        usersById={
          new Map([
            ["u-admin", { id: "u-admin", name: "admin", role: "admin", avatar: "A" }],
            ["manager", { id: "manager", name: "manager", role: "agent" }],
          ])
        }
        workerAgentItems={[managerAgent]}
        workspaceTab={WorkspaceTabs.agents}
      />,
    );
    // The panel is labelled after the focused section, so fall back to the
    // render container when a test focuses a section other than agents.
    const panel = screen.queryByRole("tabpanel", { name: "Agents" }) ?? container;
    return { container, onSelectHuman, panel };
  }

  it("renders the agents area as a flat list with no group headers", () => {
    const { container } = renderAgentsPanel();

    // The area is split by tabs now, so its list carries no collapsible groups.
    expect(container.querySelectorAll('button[aria-controls^="workspace-group-items-"]')).toHaveLength(0);

    // Members and runtime environments are configured from Settings now, so
    // they no longer take up room in the agents area.
    expect(container.querySelector('[data-workspace-section="humans"]')).not.toBeInTheDocument();
    expect(container.querySelector('[data-workspace-section="computers"]')).not.toBeInTheDocument();
  });

  it("folds notification agents into the agent list with a type badge", () => {
    const notificationAgent: AgentLike = { id: "bot-1", name: "Alert bot", role: "worker" };
    const { panel } = renderAgentsPanel({ notificationAgentItems: [notificationAgent] } as never);

    expect(within(panel).getByText("Alert bot")).toBeInTheDocument();
    expect(within(panel).getByText("agentTypeNotification")).toBeInTheDocument();
  });

  it("opens the Human detail page from the member row", () => {
    const { onSelectHuman } = renderAgentsPanel({ contextSectionId: "humans" });
    const panel = screen.getByRole("tabpanel", { name: "Human" });

    const humanRow = within(panel).getByText("admin").closest("button");
    if (!humanRow) {
      throw new Error("Expected the human row to render");
    }

    fireEvent.click(humanRow);

    expect(onSelectHuman).toHaveBeenCalledWith(expect.objectContaining({ id: "u-admin", role: "admin" }));
  });

  it("marks the current member row active when the member pane is selected", () => {
    renderAgentsPanel({ activePane: { type: WorkspacePaneTypes.human, id: "u-admin" }, contextSectionId: "humans" });

    const panel = screen.getByRole("tabpanel", { name: "Human" });
    expect(within(panel).getByText("admin").closest("button")?.className).toContain("active");
  });

  it("renders the teams tab with the same shape as the agents tab", () => {
    renderAgentsPanel({ agentAreaTab: "teams" } as never);

    // Same layout as the agents tab: a pinned create action above the list.
    expect(screen.getByRole("button", { name: /Create team/ })).toBeInTheDocument();
    expect(screen.getByText("No teams yet.")).toBeInTheDocument();
    expect(screen.queryByText("No workers yet.")).not.toBeInTheDocument();
  });

  it("folds MCP servers into the connectors group alongside skills and templates", () => {
    const onSelectMCPServer = vi.fn();
    render(
      <WorkspaceTabPanels
        activePane={{ type: WorkspacePaneTypes.hub, id: "hub" }}
        activeThreadRootID=""
        agentItems={[managerAgent]}
        agentsError=""
        channels={[]}
        collapsedWorkspaceGroups={{}}
        currentUserID="u-admin"
        directMessages={[]}
        hub={hub}
        locale="en"
        notificationAgentItems={[]}
        onCreateAgent={() => {}}
        onCreateNotificationParticipant={() => {}}
        onCreateRoom={() => {}}
        onOpenCreateTask={() => {}}
        onOpenCreateTeam={() => {}}
        onPreviewUser={() => {}}
        onSelectAgent={() => {}}
        onSelectComputer={() => {}}
        onSelectConversation={() => {}}
        onSelectHuman={() => {}}
        onSelectMCPServer={onSelectMCPServer}
        onSelectHubSkill={() => {}}
        onSelectHubTemplate={() => {}}
        onSelectTask={() => {}}
        onSelectTeam={() => {}}
        onSelectThread={() => {}}
        onToggleWorkspaceGroup={() => {}}
        onViewTaskDetails={() => {}}
        t={t}
        taskCount={0}
        taskItems={[]}
        teams={[]}
        threadGroups={[]}
        usersById={new Map()}
        workerAgentItems={[managerAgent]}
        workspaceTab={WorkspaceTabs.hub}
      />,
    );

    expect(screen.getByRole("button", { name: /Connectors2/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Templates1/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Skills1/ })).toBeInTheDocument();

    // MCP servers are connectors now, so they have no group of their own...
    expect(document.querySelector('[data-workspace-section="mcp-servers"]')).not.toBeInTheDocument();

    const connectorSection = document.querySelector('[data-workspace-section="connectors"]');
    if (!connectorSection) {
      throw new Error("Expected the connectors group to render");
    }
    // ...and they render inside it, still selectable.
    expect(within(connectorSection as HTMLElement).getByText("filesystem")).toBeInTheDocument();
    expect(within(connectorSection as HTMLElement).getByText("github")).toBeInTheDocument();

    expect(screen.getByText("demo-template")).toBeInTheDocument();
    expect(screen.getByText("demo-skill")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /github/ }));

    expect(onSelectMCPServer).toHaveBeenCalledWith(expect.objectContaining({ name: "github" }));
  });

  it("shows Tasks sidebar subcategories while preserving counts", () => {
    const onOpenCreateScheduledTask = vi.fn();
    const taskItem = {
      id: "task-1",
      assignment_type: "team",
      assignment_id: "team-1",
      team_id: "team-1",
      team_title: "te-team",
      execution_channel: "csgclaw",
      room_id: "room-1",
      room_title: "Room 1",
      parent_id: "",
      title: "Build blog",
      body: "Create the blog site",
      status: "pending",
      created_by: "manager",
      created_by_agent_name: "manager",
      assigned_to: "",
      assigned_to_agent_name: "",
      claimed_by: "",
      claimed_by_agent_name: "",
      priority: 0,
      depends_on: [],
      plan_summary: "",
      dispatched_at: "",
      result: "",
      error: "",
      created_at: "2026-06-01T00:00:00Z",
      updated_at: "2026-06-01T00:00:00Z",
    } satisfies WorkspaceTask;

    render(
      <WorkspaceTabPanels
        activePane={{ type: WorkspacePaneTypes.task, id: "" }}
        activeThreadRootID=""
        agentItems={[managerAgent]}
        agentsError=""
        channels={[]}
        collapsedWorkspaceGroups={{}}
        currentUserID="u-admin"
        directMessages={[]}
        hub={hub}
        locale="en"
        notificationAgentItems={[]}
        onCreateAgent={() => {}}
        onCreateNotificationParticipant={() => {}}
        onCreateRoom={() => {}}
        onOpenCreateScheduledTask={onOpenCreateScheduledTask}
        onOpenCreateTask={() => {}}
        onOpenCreateTeam={() => {}}
        onPreviewUser={() => {}}
        onSelectAgent={() => {}}
        onSelectComputer={() => {}}
        onSelectConversation={() => {}}
        onSelectHuman={() => {}}
        onSelectHubSkill={() => {}}
        onSelectHubTemplate={() => {}}
        onSelectTask={() => {}}
        onSelectTeam={() => {}}
        onSelectThread={() => {}}
        onToggleWorkspaceGroup={() => {}}
        onViewTaskDetails={() => {}}
        t={t}
        activeTaskBoardView="scheduled"
        taskCount={1}
        scheduledTaskCount={2}
        taskItems={[taskItem]}
        teams={[]}
        threadGroups={[]}
        usersById={new Map()}
        workerAgentItems={[managerAgent]}
        workspaceTab={WorkspaceTabs.tasks}
      />,
    );

    // The rail's scheduled-tasks area lists the board entry with its count and
    // never inlines individual task cards.
    const panel = screen.getByRole("tabpanel", { name: "Scheduled" });
    const scheduledGroup = panel.querySelector('[data-workspace-section="scheduled-tasks"]');
    expect(scheduledGroup).toBeInTheDocument();
    // Group header and entry row both carry the count.
    expect(
      within(scheduledGroup as HTMLElement).getAllByRole("button", { name: /Scheduled2/ }),
    ).toHaveLength(2);
    expect(within(panel).queryByText("Build blog")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "New scheduled task" }));
    expect(onOpenCreateScheduledTask).toHaveBeenCalledTimes(1);
  });

  it("offers the task board inside the collaboration tab", () => {
    render(
      <WorkspaceTabPanels
        activePane={{ type: WorkspacePaneTypes.conversation, id: "" }}
        activeThreadRootID=""
        agentItems={[managerAgent]}
        agentsError=""
        channels={[]}
        collapsedWorkspaceGroups={{}}
        conversationAreaTab="collaboration"
        currentUserID="u-admin"
        directMessages={[]}
        hub={hub}
        locale="en"
        notificationAgentItems={[]}
        onCreateAgent={() => {}}
        onCreateNotificationParticipant={() => {}}
        onCreateRoom={() => {}}
        onOpenCreateTask={() => {}}
        onOpenCreateTeam={() => {}}
        onPreviewUser={() => {}}
        onSelectAgent={() => {}}
        onSelectComputer={() => {}}
        onSelectConversation={() => {}}
        onSelectHuman={() => {}}
        onSelectHubSkill={() => {}}
        onSelectHubTemplate={() => {}}
        onSelectTask={() => {}}
        onSelectTeam={() => {}}
        onSelectThread={() => {}}
        onToggleWorkspaceGroup={() => {}}
        onViewTaskDetails={() => {}}
        t={t}
        taskCount={3}
        taskItems={[]}
        teams={[]}
        threadGroups={[]}
        usersById={new Map()}
        workerAgentItems={[managerAgent]}
        workspaceTab={WorkspaceTabs.messages}
      />,
    );

    // The board is a pinned row, not a collapsible group.
    const boardEntry = document.querySelector('[data-workspace-section="tasks"]');
    expect(boardEntry).toBeInTheDocument();
    expect(boardEntry).toHaveTextContent("Normal tasks");
    expect(boardEntry).toHaveTextContent("3");
    expect(boardEntry?.querySelector('button[aria-controls^="workspace-group-items-"]')).toBeNull();
  });

  it("renders each conversation as one compact line with a delete action", () => {
    const onDeleteConversation = vi.fn();
    const room = {
      id: "room-1",
      is_direct: true,
      members: ["u-admin", "manager"],
      messages: [{ content: "hello there", created_at: "2026-06-01T00:00:00Z", id: "m1", sender_id: "manager" }],
      title: "manager",
    };

    render(
      <WorkspaceTabPanels
        activePane={{ type: WorkspacePaneTypes.conversation, id: "room-1" }}
        activeThreadRootID=""
        agentItems={[managerAgent]}
        agentsError=""
        channels={[]}
        collapsedWorkspaceGroups={{}}
        conversationAreaTab="dialogs"
        currentUserID="u-admin"
        directMessages={[room] as never}
        hub={hub}
        locale="en"
        notificationAgentItems={[]}
        onCreateAgent={() => {}}
        onCreateNotificationParticipant={() => {}}
        onCreateRoom={() => {}}
        onDeleteConversation={onDeleteConversation}
        onOpenCreateTask={() => {}}
        onOpenCreateTeam={() => {}}
        onPreviewUser={() => {}}
        onSelectAgent={() => {}}
        onSelectComputer={() => {}}
        onSelectConversation={() => {}}
        onSelectHuman={() => {}}
        onSelectHubSkill={() => {}}
        onSelectHubTemplate={() => {}}
        onSelectTask={() => {}}
        onSelectTeam={() => {}}
        onSelectThread={() => {}}
        onToggleWorkspaceGroup={() => {}}
        onViewTaskDetails={() => {}}
        t={t}
        taskCount={0}
        taskItems={[]}
        teams={[]}
        threadGroups={[]}
        usersById={new Map([["u-admin", { id: "u-admin", name: "admin", role: "admin" }]])}
        workerAgentItems={[managerAgent]}
        workspaceTab={WorkspaceTabs.messages}
      />,
    );

    // The session line carries the message itself, not a repeated avatar/name.
    expect(screen.getByText("hello there")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "deleteConversation" }));

    // Deleting asks first.
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(onDeleteConversation).not.toHaveBeenCalled();
  });

  it("does not duplicate the create action in an empty collaboration list", () => {
    render(
      <WorkspaceTabPanels
        activePane={{ type: WorkspacePaneTypes.conversation, id: "" }}
        activeThreadRootID=""
        agentItems={[managerAgent]}
        agentsError=""
        channels={[]}
        collapsedWorkspaceGroups={{}}
        conversationAreaTab="collaboration"
        currentUserID="u-admin"
        directMessages={[]}
        hub={hub}
        locale="en"
        notificationAgentItems={[]}
        onCreateAgent={() => {}}
        onCreateNotificationParticipant={() => {}}
        onCreateRoom={() => {}}
        onOpenCreateTask={() => {}}
        onOpenCreateTeam={() => {}}
        onPreviewUser={() => {}}
        onSelectAgent={() => {}}
        onSelectComputer={() => {}}
        onSelectConversation={() => {}}
        onSelectHuman={() => {}}
        onSelectHubSkill={() => {}}
        onSelectHubTemplate={() => {}}
        onSelectTask={() => {}}
        onSelectTeam={() => {}}
        onSelectThread={() => {}}
        onToggleWorkspaceGroup={() => {}}
        onViewTaskDetails={() => {}}
        t={t}
        taskCount={0}
        taskItems={[]}
        teams={[]}
        threadGroups={[]}
        usersById={new Map()}
        workerAgentItems={[managerAgent]}
        workspaceTab={WorkspaceTabs.messages}
      />,
    );

    // The tab pins one create button; the empty state must not add a second.
    expect(screen.getAllByRole("button", { name: /^Create room/ })).toHaveLength(1);
    expect(screen.getByText("No collaboration tasks yet")).toBeInTheDocument();
    expect(screen.getByText("collaborationEmptyHint")).toBeInTheDocument();
  });

  it("shows a styled empty state for an agent with no conversations", () => {
    render(
      <WorkspaceTabPanels
        activePane={{ type: WorkspacePaneTypes.conversation, id: "" }}
        activeThreadRootID=""
        agentItems={[managerAgent]}
        agentsError=""
        channels={[]}
        collapsedWorkspaceGroups={{}}
        conversationAreaTab="dialogs"
        currentUserID="u-admin"
        directMessages={[]}
        hub={hub}
        locale="en"
        notificationAgentItems={[]}
        onCreateAgent={() => {}}
        onCreateNotificationParticipant={() => {}}
        onCreateRoom={() => {}}
        onOpenCreateTask={() => {}}
        onOpenCreateTeam={() => {}}
        onPreviewUser={() => {}}
        onSelectAgent={() => {}}
        onSelectComputer={() => {}}
        onSelectConversation={() => {}}
        onSelectHuman={() => {}}
        onSelectHubSkill={() => {}}
        onSelectHubTemplate={() => {}}
        onSelectTask={() => {}}
        onSelectTeam={() => {}}
        onSelectThread={() => {}}
        onToggleWorkspaceGroup={() => {}}
        onViewTaskDetails={() => {}}
        t={t}
        taskCount={0}
        taskItems={[]}
        teams={[]}
        threadGroups={[]}
        usersById={new Map()}
        workerAgentItems={[managerAgent]}
        workspaceTab={WorkspaceTabs.messages}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /manager/ }));

    expect(screen.getByText("No conversations yet")).toBeInTheDocument();
    expect(screen.getByText("Use + on the right to start one")).toBeInTheDocument();
  });

  it("shows collaboration task progress on the room row", () => {
    const room = { id: "room-1", is_direct: false, members: [], messages: [], title: "Launch room" };
    const task = (id: string, status: string) =>
      ({ id, room_id: "room-1", status, assignment_type: "room" }) as unknown as WorkspaceTask;

    render(
      <WorkspaceTabPanels
        activePane={{ type: WorkspacePaneTypes.conversation, id: "room-1" }}
        activeThreadRootID=""
        agentItems={[managerAgent]}
        agentsError=""
        channels={[room] as never}
        collapsedWorkspaceGroups={{}}
        conversationAreaTab="collaboration"
        currentUserID="u-admin"
        directMessages={[]}
        hub={hub}
        locale="en"
        notificationAgentItems={[]}
        onCreateAgent={() => {}}
        onCreateNotificationParticipant={() => {}}
        onCreateRoom={() => {}}
        onOpenCreateTask={() => {}}
        onOpenCreateTeam={() => {}}
        onPreviewUser={() => {}}
        onSelectAgent={() => {}}
        onSelectComputer={() => {}}
        onSelectConversation={() => {}}
        onSelectHuman={() => {}}
        onSelectHubSkill={() => {}}
        onSelectHubTemplate={() => {}}
        onSelectTask={() => {}}
        onSelectTeam={() => {}}
        onSelectThread={() => {}}
        onToggleWorkspaceGroup={() => {}}
        onViewTaskDetails={() => {}}
        t={t}
        taskCount={2}
        taskItems={[task("t1", "completed"), task("t2", "in_progress"), task("t3", "cancelled")]}
        teams={[]}
        threadGroups={[]}
        usersById={new Map()}
        workerAgentItems={[managerAgent]}
        workspaceTab={WorkspaceTabs.messages}
      />,
    );

    // Two countable subtasks (one completed); cancelled ones are not counted.
    const badge = screen.getByText("1/2");
    expect(badge).toBeInTheDocument();
    // Title and progress share one row: the title is the row's main button and
    // the badge sits in the row's tail.
    const row = badge.closest("div");
    expect(row).not.toBeNull();
    expect(row as HTMLElement).toHaveTextContent("Launch room");
  });

  it("shows remote skills in the upload dialog remote mode", () => {
    const installRemoteSkill = vi.fn(async () => ({ name: "agent-builder" }));
    const loadMoreRemoteSkills = vi.fn(async () => undefined);
    const setRemoteSkillsEnabled = vi.fn();
    const setRemoteSkillsSearch = vi.fn();
    const remoteHub = {
      ...hub,
      installRemoteSkill,
      loadMoreRemoteSkills,
      remoteInstallBusy: "",
      remoteInstallError: "",
      remoteSkillsHasMore: true,
      remoteSkillsLoadingMore: false,
      remoteSkillsSearch: "",
      remoteSkills: [
        {
          name: "agent-builder",
          description: "Build agents",
          remotePath: "AIWizards/agent-builder",
          remoteURL: "https://opencsg.com/skills/AIWizards/agent-builder",
        },
      ],
      skills: [{ name: "agent-builder", description: "Installed skill" }],
      setRemoteSkillsEnabled,
      setRemoteSkillsSearch,
    } as unknown as WorkspaceSidebarProps["hub"];

    render(
      <WorkspaceTabPanels
        activePane={{ type: WorkspacePaneTypes.hub, id: "hub" }}
        activeThreadRootID=""
        agentItems={[managerAgent]}
        agentsError=""
        channels={[]}
        collapsedWorkspaceGroups={{}}
        currentUserID="u-admin"
        directMessages={[]}
        hub={remoteHub}
        locale="en"
        notificationAgentItems={[]}
        onCreateAgent={() => {}}
        onCreateNotificationParticipant={() => {}}
        onCreateRoom={() => {}}
        onOpenCreateTask={() => {}}
        onOpenCreateTeam={() => {}}
        onPreviewUser={() => {}}
        onSelectAgent={() => {}}
        onSelectComputer={() => {}}
        onSelectConversation={() => {}}
        onSelectHuman={() => {}}
        onSelectHubSkill={() => {}}
        onSelectHubTemplate={() => {}}
        onSelectTask={() => {}}
        onSelectTeam={() => {}}
        onSelectThread={() => {}}
        onToggleWorkspaceGroup={() => {}}
        onViewTaskDetails={() => {}}
        t={t}
        taskCount={0}
        taskItems={[]}
        teams={[]}
        threadGroups={[]}
        usersById={new Map()}
        workerAgentItems={[managerAgent]}
        workspaceTab={WorkspaceTabs.hub}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Upload skill" }));
    expect(screen.getByRole("tab", { name: /Upload zip/ })).toHaveAttribute("aria-selected", "true");
    expect(setRemoteSkillsEnabled).not.toHaveBeenCalledWith(true);

    fireEvent.click(screen.getByRole("tab", { name: /Community install/ }));

    expect(setRemoteSkillsEnabled).toHaveBeenCalledWith(true);
    expect(screen.getAllByText("agent-builder").length).toBeGreaterThan(0);
    expect(screen.getByText("Build agents")).toBeInTheDocument();
    expect(screen.queryByText("official")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: /agent-builder/ })).toHaveAttribute(
      "href",
      "https://opencsg.com/skills/AIWizards/agent-builder",
    );
    fireEvent.change(screen.getByRole("searchbox", { name: "Search community skills" }), {
      target: { value: "sa" },
    });
    expect(setRemoteSkillsSearch).toHaveBeenCalledWith("sa");

    const remoteList = Array.from(document.querySelectorAll<HTMLDivElement>("[class]")).find((element) => {
      const className = element.getAttribute("class") || "";
      return className.includes("remoteList") && !className.includes("remoteListState");
    });
    if (!remoteList) {
      throw new Error("Expected the remote skill list to render");
    }
    Object.defineProperty(remoteList, "scrollHeight", { configurable: true, value: 1000 });
    Object.defineProperty(remoteList, "clientHeight", { configurable: true, value: 300 });
    Object.defineProperty(remoteList, "scrollTop", { configurable: true, value: 650 });
    fireEvent.scroll(remoteList);
    expect(loadMoreRemoteSkills).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole("button", { name: "Replace" }));
    expect(installRemoteSkill).toHaveBeenCalledWith(
      expect.objectContaining({ remotePath: "AIWizards/agent-builder" }),
      { replace: true },
    );
  });
});
