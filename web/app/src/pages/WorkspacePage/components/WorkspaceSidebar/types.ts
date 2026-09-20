import type { AgentLike } from "@/models/agents";
import type { CreateTeamPayload } from "@/api/tasks";
import type {
  IMConversation,
  IMMessage,
  IMUser,
  LocaleCode,
  ThreadView,
  TranslateFn,
  UsersById,
} from "@/models/conversations";
import type { AuthStatus } from "@/models/auth";
import type { AuthEnvironmentDraft } from "@/models/authEnvironment";
import type { HubTemplate } from "@/models/hubWorkspace";
import type { MCPServer } from "@/models/mcp";
import type { RemoteKnowledgeBase } from "@/models/knowledgeBases";
import type { ConnectorStatus, GitLabConnectorConfigDraft } from "@/models/connectors";
import type { ModelProvider, ModelProviderCatalog } from "@/models/modelProviders";
import type { SkillSummary } from "@/models/skillhub";
import type { CollapsedWorkspaceGroups, WorkspacePane, WorkspaceTab } from "@/models/routing";
import type { WorkspaceTask, WorkspaceTeam } from "@/models/tasks";
import type { UpgradeChannel, UpgradePhase, UpgradeStatus } from "@/models/upgradeStatus";
import type { ThemeMode } from "@/shared/theme/theme";
import type { WorkspaceHubController } from "@/hooks/workspace/useWorkspaceHubController";

type ValueOf<T> = T[keyof T];

export const WorkspaceContextSectionIds = {
  messages: "messages",
  rooms: "rooms",
  directMessages: "direct-messages",
  threads: "threads",
  agents: "agents",
  humans: "humans",
  computers: "computers",
  notifications: "notifications",
  teams: "teams",
  hubTemplates: "hub-templates",
  knowledgeBases: "knowledge-bases",
  mcpServers: "mcp-servers",
  hubSkills: "hub-skills",
  models: "models",
  tasks: "tasks",
  settings: "settings",
} as const;

export type WorkspaceContextSectionId = ValueOf<typeof WorkspaceContextSectionIds>;

/** The two tabs inside the conversations area of the rail. */
export type ConversationAreaTab = "dialogs" | "collaboration";

/** The two tabs inside the agents area: the agents themselves, and the teams. */
export type AgentAreaTab = "agents" | "teams";

/** App connections (GitHub / GitLab) surfaced in the resources area. */
export type WorkspaceConnectorSettings = {
  busy: boolean;
  busyAction: string;
  busyProvider: string;
  error: string;
  github: ConnectorStatus;
  gitlab: ConnectorStatus;
  onConnectGitHub: () => void | Promise<void>;
  onDisconnectGitHub: () => void | Promise<void>;
  onDisconnectGitLab: () => void | Promise<void>;
  onManageGitHub: () => void | Promise<void>;
  onSaveGitLab: (draft: GitLabConnectorConfigDraft) => void | Promise<void>;
  pending: boolean;
};

export type WorkspaceSidebarProps = {
  activePane: WorkspacePane;
  activeThreadRootID: string;
  agentItems: AgentLike[];
  agentsError: string;
  appVersion: string;
  channels: IMConversation[];
  collapsedWorkspaceGroups: CollapsedWorkspaceGroups;
  connectors?: WorkspaceConnectorSettings | null;
  currentUserID: string;
  currentWorkspaceLabel: string;
  authBusy: boolean;
  authLoggingOut: boolean;
  authEnvironment: AuthEnvironmentDraft;
  authError: string;
  authPending: boolean;
  authStatus: AuthStatus;
  directMessages: IMConversation[];
  showUpgradeControls: boolean;
  hub: WorkspaceHubController["hub"];
  isSidebarCollapsed: boolean;
  locale: LocaleCode;
  modelProviders?: ModelProviderCatalog | null;
  modelProvidersLoaded?: boolean;
  notificationAgentItems: AgentLike[];
  onCollapseSidebar: () => void;
  onAuthEnvironmentChange: (environment: AuthEnvironmentDraft) => void;
  onCreateAgent: () => void | Promise<void>;
  onCreateModelProvider?: () => void | Promise<void>;
  onCreateTeam: (payload: CreateTeamPayload) => Promise<void>;
  onOpenCreateTeam: () => void | Promise<void>;
  onOpenCreateTask: () => void | Promise<void>;
  onOpenCreateScheduledTask?: () => void | Promise<void>;
  onCreateNotificationParticipant: () => void | Promise<void>;
  /**
   * Opens an extra conversation with one agent (no title, no @mention needed).
   * Optional: when absent the per-agent "new conversation" affordance is not
   * rendered, rather than leaving a button that does nothing.
   */
  onCreateAgentConversation?: (agentUserID: string) => Promise<string | null>;
  /** The conversations home, introducing one named agent. */
  onOpenAgentHome?: (agentUserID: string) => void;
  onCreateRoom: () => void;
  onExpandSidebar: () => void;
  onSkillUploadOpenChange?: (open: boolean) => void;
  onOpenUpgrade: () => void;
  onRefreshUpgradeStatus: () => Promise<UpgradeStatus | null>;
  onUpgradeChannelChange: (channel: UpgradeChannel) => Promise<boolean>;
  onOpenConfigSettings: () => void;
  onOpenSettings: () => void;
  onLogin: (environment?: AuthEnvironmentDraft) => void | Promise<void>;
  onRequireOpenCSGAuthentication?: () => boolean;
  onLogout: () => void | Promise<void>;
  onPreviewUser: (user: IMUser | null | undefined, anchor: HTMLElement | null | undefined) => void;
  onSelectAgent: (item: AgentLike | null | undefined) => void;
  onSelectComputer: () => void;
  /**
   * Deletes a conversation. Optional: when absent the per-session delete
   * affordance is hidden rather than rendered as a dead control.
   */
  onDeleteConversation?: (id: string) => void | Promise<void>;
  onSelectConversation: (id: string) => void;
  /** The logo and the conversations entry both lead here: the Manager's home. */
  onSelectConversationHome: () => void;
  onSelectHuman: (user: IMUser | null | undefined) => void;
  onSelectHub: () => void;
  onSelectKnowledgeBase?: (item: RemoteKnowledgeBase | null | undefined) => void;
  onSelectMCPServer?: (item: MCPServer | null | undefined) => void;
  onSelectHubSkill: (item: SkillSummary | null | undefined) => void;
  onSelectHubTemplate: (item: HubTemplate | null | undefined) => void;
  onSelectModelProvider?: (
    item: ModelProvider | null | undefined,
    options?: { requireAuthentication?: boolean },
  ) => boolean | void;
  onSelectNotificationSection: () => void;
  onSelectTeam: (item: WorkspaceTeam | null | undefined) => void;
  onSelectTeamSection: () => void;
  onSelectTaskBoardView?: (view: "tasks" | "scheduled") => void;
  /** Opens the task board without leaving the conversations area. */
  onSelectTaskBoard?: () => void;
  onSelectTask: (taskID?: string) => void;
  onSelectThread: (conversationID: string, message: IMMessage | null | undefined) => void | Promise<void>;
  onViewTaskDetails: (taskID?: string) => void;
  onThemeChange: (theme: ThemeMode) => void;
  onToggleWorkspaceGroup: (id: string) => void;
  onWorkspaceTabChange: (tab: WorkspaceTab) => void;
  onLocaleChange: (locale: LocaleCode) => void;
  taskCount: number;
  scheduledTaskCount?: number;
  activeTaskBoardView?: "tasks" | "scheduled";
  taskItems: WorkspaceTask[];
  planningTaskID?: string;
  startingTaskID?: string;
  teams: WorkspaceTeam[];
  roomCount: number;
  runningAgentCount: number;
  showHubNewBadge: boolean;
  skillUploadOpen?: boolean;
  t: TranslateFn;
  theme: ThemeMode;
  threadCount: number;
  threadGroups: { conversation: IMConversation; threads: ThreadView[] }[];
  upgradeBusy: boolean;
  upgradeChannelBusy: boolean;
  upgradeChannelError: string;
  upgradeChannelLocked: boolean;
  upgradeError: string;
  upgradePhase: UpgradePhase;
  upgradeStatus: UpgradeStatus | null;
  suppressUpgradeIssue?: boolean;
  teamActionBusy: boolean;
  teamActionError: string;
  usersById: UsersById;
  workerAgentItems: AgentLike[];
  workspaceTab: WorkspaceTab;
};
