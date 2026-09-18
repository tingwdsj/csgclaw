import { useCallback, useEffect, useMemo, useState } from "react";
import type { DragEvent } from "react";
import { BookOpen, FileCode2, ListTodo, Plus } from "lucide-react";
import { WorkspaceAgentConversationsRow } from "@/pages/WorkspacePage/components/WorkspaceRows";
import { GitLabConnectorDialog } from "@/components/business/ConnectorConfig";
import { Button, DialogBody, DialogContent, DialogFooter, DialogHeader, DialogRoot, DialogTitle } from "@/components/ui";
import { errorMessage } from "@/api/client";
import { RoomAvatar } from "@/components/business";
import { ModelsIcon, SidebarMcpIcon } from "@/components/ui/Icons";
import {
  groupDirectConversationsByAgent,
  isDirectConversation,
  resolveConversationUser,
  resolveUserByLocalIdentity,
} from "@/models/conversations";
import { resolveAgentChannelUserID } from "@/models/agents";
import { hubTemplateFullName, hubTemplateReviewState } from "@/models/hubWorkspace";
import { modelProviderAvatarPath, providerStatusTone, type ModelProvider } from "@/models/modelProviders";
import { WorkspacePaneTypes, WorkspaceTabs } from "@/models/routing";
import { displayTeam, resolveTeamAvatarMembers, teamMemberIDs } from "@/models/tasks";
import { localizeTemplateSourceTag } from "@/shared/i18n";
import { classNames } from "@/shared/lib/classNames";
import { WORKSPACE_SECTION_ORDER_STORAGE_KEY } from "@/shared/storage/keys";
import { WorkspaceContextSectionIds } from "./types";
import styles from "./WorkspaceTabPanels.module.css";
import rowStyles from "../WorkspaceRows/WorkspaceRows.module.css";
import {
  WorkspaceAgentRow,
  WorkspaceCollaborationRow,
  WorkspaceComputerRow,
  WorkspaceGroup,
  WorkspaceHumanRow,
  WorkspaceThreadRow,
} from "../WorkspaceRows";
import type { IMConversation } from "@/models/conversations";
import type { AgentAreaTab, ConversationAreaTab, WorkspaceContextSectionId, WorkspaceSidebarProps } from "./types";

const MessageSectionIds = {
  rooms: WorkspaceContextSectionIds.rooms,
  directMessages: WorkspaceContextSectionIds.directMessages,
  threads: WorkspaceContextSectionIds.threads,
} as const;

const AgentSectionIds = {
  agents: WorkspaceContextSectionIds.agents,
  humans: WorkspaceContextSectionIds.humans,
  teams: WorkspaceContextSectionIds.teams,
  notifications: WorkspaceContextSectionIds.notifications,
  computers: WorkspaceContextSectionIds.computers,
} as const;

const HubSectionIds = {
  templates: WorkspaceContextSectionIds.hubTemplates,
  knowledgeBases: WorkspaceContextSectionIds.knowledgeBases,
  mcpServers: WorkspaceContextSectionIds.mcpServers,
  skills: WorkspaceContextSectionIds.hubSkills,
  models: WorkspaceContextSectionIds.models,
} as const;

const SectionPanels = {
  messages: "messages",
  agents: "agents",
  tasks: "tasks",
} as const;

type MessageSectionId = (typeof MessageSectionIds)[keyof typeof MessageSectionIds];
type AgentSectionId = (typeof AgentSectionIds)[keyof typeof AgentSectionIds];
type HubSectionId = (typeof HubSectionIds)[keyof typeof HubSectionIds];
type OrderedSectionPanel = typeof SectionPanels.messages | typeof SectionPanels.agents;
type SectionId = MessageSectionId | AgentSectionId;
type SectionOrders = Record<OrderedSectionPanel, SectionId[]>;
type SectionDragState = {
  id: SectionId | "";
  overId: SectionId | "";
  panel: OrderedSectionPanel | "";
};
type WorkspaceTabPanelsProps = Pick<
  WorkspaceSidebarProps,
  | "activePane"
  | "activeThreadRootID"
  | "agentItems"
  | "agentsError"
  | "channels"
  | "collapsedWorkspaceGroups"
  | "currentUserID"
  | "directMessages"
  | "hub"
  | "locale"
  | "modelProviders"
  | "modelProvidersLoaded"
  | "notificationAgentItems"
  | "onCreateAgent"
  | "onCreateAgentConversation"
  | "onDeleteConversation"
  | "onCreateModelProvider"
  | "onCreateNotificationParticipant"
  | "onCreateRoom"
  | "onOpenCreateScheduledTask"
  | "onOpenCreateTask"
  | "onOpenCreateTeam"
  | "onPreviewUser"
  | "onSelectAgent"
  | "onSelectComputer"
  | "onSelectConversation"
  | "onSelectHuman"
  | "onSelectMCPServer"
  | "onSelectKnowledgeBase"
  | "onSelectHubSkill"
  | "onSelectHubTemplate"
  | "onSelectModelProvider"
  | "onSelectTask"
  | "onSelectTaskBoard"
  | "onSelectTaskBoardView"
  | "onSelectTeam"
  | "onSelectThread"
  | "onToggleWorkspaceGroup"
  | "onViewTaskDetails"
  | "planningTaskID"
  | "startingTaskID"
  | "t"
  | "taskCount"
  | "scheduledTaskCount"
  | "activeTaskBoardView"
  | "taskItems"
  | "teams"
  | "threadGroups"
  | "usersById"
  | "workerAgentItems"
  | "workspaceTab"
> & {
  contextQuery?: string;
  contextSectionId?: WorkspaceContextSectionId;
  agentAreaTab?: AgentAreaTab;
  conversationAreaTab?: ConversationAreaTab;
  connectors?: WorkspaceSidebarProps["connectors"];
  onSkillUploadOpenChange?: (open: boolean) => void;
  skillUploadOpen?: boolean;
};

const LEGACY_DEFAULT_MESSAGE_SECTION_ORDERS: readonly (readonly MessageSectionId[])[] = [
  [MessageSectionIds.rooms, MessageSectionIds.directMessages, MessageSectionIds.threads],
];

const LEGACY_DEFAULT_AGENT_SECTION_ORDERS: readonly (readonly AgentSectionId[])[] = [
  [AgentSectionIds.agents, AgentSectionIds.teams, AgentSectionIds.computers, AgentSectionIds.notifications],
  [
    AgentSectionIds.agents,
    AgentSectionIds.humans,
    AgentSectionIds.computers,
    AgentSectionIds.notifications,
    AgentSectionIds.teams,
  ],
  // Superseded by the five-area rail: members, runtime environments, model
  // providers and the standalone notifications group all moved out of this
  // panel (into Settings, and into the agent list's type badge respectively).
  [
    AgentSectionIds.agents,
    AgentSectionIds.humans,
    AgentSectionIds.computers,
    AgentSectionIds.notifications,
    AgentSectionIds.teams,
  ],
];

const DEFAULT_SECTION_ORDERS = {
  [SectionPanels.messages]: [MessageSectionIds.directMessages, MessageSectionIds.rooms, MessageSectionIds.threads],
  [SectionPanels.agents]: [AgentSectionIds.agents, AgentSectionIds.teams],
} as const;

function orderEquals(left: readonly SectionId[], right: readonly SectionId[]): boolean {
  return left.length === right.length && left.every((item, index) => item === right[index]);
}

function normalizeSectionOrder(
  value: unknown,
  defaults: readonly SectionId[],
  legacyDefaults: readonly (readonly SectionId[])[] = [],
): SectionId[] {
  const allowed = new Set(defaults);
  const ordered = Array.isArray(value)
    ? value.filter((item): item is SectionId => typeof item === "string" && allowed.has(item as SectionId))
    : [];
  if (legacyDefaults.some((legacyDefault) => orderEquals(ordered, legacyDefault))) {
    return [...defaults];
  }
  const next = [...ordered];
  defaults.forEach((defaultItem, defaultIndex) => {
    if (next.includes(defaultItem)) {
      return;
    }
    const precedingDefault = defaults
      .slice(0, defaultIndex)
      .reverse()
      .find((item) => next.includes(item));
    if (!precedingDefault) {
      next.unshift(defaultItem);
      return;
    }
    next.splice(next.indexOf(precedingDefault) + 1, 0, defaultItem);
  });
  return next;
}

function readSectionOrders(): SectionOrders {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(WORKSPACE_SECTION_ORDER_STORAGE_KEY) || "{}");
    return {
      [SectionPanels.messages]: normalizeSectionOrder(
        parsed?.[SectionPanels.messages],
        DEFAULT_SECTION_ORDERS.messages,
        LEGACY_DEFAULT_MESSAGE_SECTION_ORDERS,
      ),
      [SectionPanels.agents]: normalizeSectionOrder(
        parsed?.[SectionPanels.agents],
        DEFAULT_SECTION_ORDERS.agents,
        LEGACY_DEFAULT_AGENT_SECTION_ORDERS,
      ),
    };
  } catch (_) {
    return {
      [SectionPanels.messages]: [...DEFAULT_SECTION_ORDERS.messages],
      [SectionPanels.agents]: [...DEFAULT_SECTION_ORDERS.agents],
    };
  }
}

function reorderSection(order: readonly SectionId[], sourceId: SectionId, targetId: SectionId): SectionId[] {
  if (!sourceId || !targetId || sourceId === targetId || !order.includes(sourceId) || !order.includes(targetId)) {
    return [...order];
  }
  const next = order.filter((item) => item !== sourceId);
  next.splice(next.indexOf(targetId), 0, sourceId);
  return next;
}

function normalizeSearchQuery(value: string) {
  return value.trim().toLocaleLowerCase();
}

function matchesSearch(query: string, ...values: unknown[]) {
  if (!query) {
    return true;
  }
  return values.some((value) =>
    String(value ?? "")
      .toLocaleLowerCase()
      .includes(query),
  );
}

type PinnedCreateActionProps = {
  hint: string;
  label: string;
  onClick: () => void;
};

/**
 * The create action pinned above a list. Every area uses the same shape — a
 * labelled button with one line saying what it makes — so switching areas
 * changes the list, not the layout.
 */
function PinnedCreateAction({ hint, label, onClick }: PinnedCreateActionProps) {
  return (
    <button type="button" className={styles.pinnedPrimaryAction} onClick={onClick}>
      <span className={styles.pinnedActionIcon} aria-hidden="true">
        <Plus size={16} strokeWidth={2.2} />
      </span>
      <span className={styles.pinnedActionText}>
        <span className="truncate">{label}</span>
        <small className="truncate">{hint}</small>
      </span>
    </button>
  );
}

type WorkspaceEmptyStateProps = {
  actionLabel?: string;
  message: string;
  onAction?: () => void;
};

/**
 * Section empty states. Pass onAction/actionLabel whenever the section has a
 * creation entry point — a bare sentence leaves the user with no next step.
 */
function WorkspaceEmptyState({ actionLabel, message, onAction }: WorkspaceEmptyStateProps) {
  return (
    <div className={styles.empty}>
      <span>{message}</span>
      {actionLabel && onAction ? (
        <button type="button" className={styles.emptyAction} onClick={onAction}>
          {actionLabel}
        </button>
      ) : null}
    </div>
  );
}

export function WorkspaceTabPanels({
  contextQuery = "",
  contextSectionId,
  agentAreaTab = "agents",
  conversationAreaTab = "dialogs",
  connectors = null,
  workspaceTab,
  taskCount = 0,
  scheduledTaskCount = 0,
  taskItems = [],
  activeTaskBoardView = "tasks",
  teams = [],
  channels,
  directMessages,
  threadGroups = [],
  activePane,
  activeThreadRootID,
  currentUserID,
  usersById,
  locale,
  t,
  collapsedWorkspaceGroups,
  onToggleWorkspaceGroup,
  onCreateRoom,
  onCreateAgent,
  onCreateAgentConversation,
  onDeleteConversation,
  onCreateNotificationParticipant,
  onOpenCreateTeam,
  hub,
  onSelectHubTemplate,
  onSelectTeam,
  agentsError,
  onSelectConversation,
  onSelectThread,
  onPreviewUser,
  onSelectHuman,
  onSelectMCPServer = () => {},
  onSelectKnowledgeBase = () => {},
  onSelectHubSkill,
  agentItems,
  modelProviders = null,
  modelProvidersLoaded = false,
  workerAgentItems = agentItems,
  notificationAgentItems = [],
  onSelectAgent,
  onSelectModelProvider = () => {},
  onSelectComputer,
  onCreateModelProvider,
  onSelectTaskBoardView = () => {},
  onSelectTaskBoard,
  onSelectTask,
  onOpenCreateScheduledTask,
  onSkillUploadOpenChange,
}: WorkspaceTabPanelsProps) {
  const normalizedContextQuery = normalizeSearchQuery(contextQuery);
  const notificationAgentIds = useMemo(
    () => new Set(notificationAgentItems.map((item) => item.id).filter((id): id is string => Boolean(id))),
    [notificationAgentItems],
  );
  const [gitLabDialogOpen, setGitLabDialogOpen] = useState(false);
  const [expandedAgentIDs, setExpandedAgentIDs] = useState<ReadonlySet<string>>(() => new Set());
  const [pendingDelete, setPendingDelete] = useState<IMConversation | null>(null);
  // One source of truth for the dialog's wording: a conversation and a
  // collaboration task must not be described with each other's nouns.
  const deletingConversation = Boolean(pendingDelete && isDirectConversation(pendingDelete));
  const deleteWording = {
    title: t(deletingConversation ? "deleteConversation" : "deleteRoom"),
    body: deletingConversation ? "deleteConversationConfirmBody" : "deleteRoomConfirmBody",
    action: t(deletingConversation ? "deleteConversation" : "deleteRoom"),
    failed: t(deletingConversation ? "deleteConversationFailed" : "deleteRoomFailed"),
  };
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const toggleAgentExpanded = useCallback((agentID: string) => {
    setExpandedAgentIDs((current) => {
      const next = new Set(current);
      if (next.has(agentID)) {
        next.delete(agentID);
      } else {
        next.add(agentID);
      }
      return next;
    });
  }, []);
  // Open the group the user is already reading, so the list matches the pane.
  const activeDirectAgentID = useMemo(() => {
    if (activePane.type !== WorkspacePaneTypes.conversation || !activePane.id) {
      return "";
    }
    const group = groupDirectConversationsByAgent(directMessages, currentUserID, usersById, agentItems).find(
      (item) => item.conversations.some((conversation) => conversation.id === activePane.id),
    );
    return group?.key ?? "";
  }, [activePane.id, activePane.type, currentUserID, directMessages]);
  useEffect(() => {
    if (!activeDirectAgentID) {
      return;
    }
    setExpandedAgentIDs((current) => (current.has(activeDirectAgentID) ? current : new Set(current).add(activeDirectAgentID)));
  }, [activeDirectAgentID]);
  const firstAgentForConnectors = workerAgentItems[0] ?? null;
  const threadCountsByConversation = useMemo(() => {
    const counts = new Map<string, number>();
    for (const group of threadGroups) {
      if (group.threads.length) {
        counts.set(group.conversation.id, group.threads.length);
      }
    }
    return counts;
  }, [threadGroups]);
  // Per-room subtask progress, so a collaboration task's row can show how far
  // it has got without the user opening the task board.
  const taskProgressByRoom = useMemo(() => {
    const progress = new Map<string, { done: number; total: number }>();
    for (const task of taskItems) {
      const roomID = String(task.room_id ?? "").trim();
      if (!roomID || task.status === "cancelled") {
        continue;
      }
      const entry = progress.get(roomID) ?? { done: 0, total: 0 };
      entry.total += 1;
      if (task.status === "completed") {
        entry.done += 1;
      }
      progress.set(roomID, entry);
    }
    return progress;
  }, [taskItems]);
  const resourcesTemplates = hub?.templates ?? [];
  const resourcesSkills = hub?.skills ?? [];
  const resourcesMCPServers = hub?.mcpServers ?? [];
  const resourcesKnowledgeBases = hub?.knowledgeBases?.items ?? [];
  const resourcesError = hub?.listError ?? "";
  const resourcesSkillsError = hub?.skillsError ?? "";
  const resourcesMCPError = hub?.mcpStateError ?? "";
  const resourcesLoaded = hub?.loaded ?? false;
  const selectedHubResourceType = hub?.selectedHubResourceType ?? "template";
  const selectedMCPServerName = hub?.selectedMCPServerName ?? "";
  const selectedKnowledgeBaseID = hub?.selectedKnowledgeBaseID ?? "";
  const selectedHubSkillName = hub?.selectedHubSkillName ?? "";
  const selectedHubTemplateId = hub?.selectedHubTemplateId ?? "";
  const resourcesPaneActive = activePane.type === WorkspacePaneTypes.hub;
  const [sectionOrders, setSectionOrders] = useState<SectionOrders>(readSectionOrders);
  const [dragState, setDragState] = useState<SectionDragState>({ id: "", overId: "", panel: "" });

  useEffect(() => {
    window.localStorage.setItem(WORKSPACE_SECTION_ORDER_STORAGE_KEY, JSON.stringify(sectionOrders));
  }, [sectionOrders]);

  const moveSection = useCallback((panel: OrderedSectionPanel, sourceId: SectionId, targetId: SectionId) => {
    setSectionOrders((current) => ({
      ...current,
      [panel]: reorderSection(current[panel] ?? [], sourceId, targetId),
    }));
  }, []);

  const sectionDragProps = useCallback(
    (panel: OrderedSectionPanel, id: SectionId) => ({
      dragOver: dragState.panel === panel && dragState.overId === id && dragState.id !== id,
      dragging: dragState.panel === panel && dragState.id === id,
      onDragStart: (event: DragEvent<HTMLElement>) => {
        event.dataTransfer.effectAllowed = "move";
        event.dataTransfer.setData("application/x-csgclaw-section", `${panel}:${id}`);
        event.dataTransfer.setData("text/plain", `${panel}:${id}`);
        setDragState({ id, overId: "", panel });
      },
      onDragOver: (event: DragEvent<HTMLElement>) => {
        event.preventDefault();
        event.dataTransfer.dropEffect = "move";
        setDragState((current) =>
          current.panel === panel && current.id && current.overId !== id ? { ...current, overId: id } : current,
        );
      },
      onDragLeave: (event: DragEvent<HTMLElement>) => {
        const relatedTarget = event.relatedTarget;
        if (relatedTarget instanceof Node && event.currentTarget.contains(relatedTarget)) {
          return;
        }
        setDragState((current) =>
          current.panel === panel && current.overId === id ? { ...current, overId: "" } : current,
        );
      },
      onDrop: (event: DragEvent<HTMLElement>) => {
        event.preventDefault();
        const payload =
          event.dataTransfer.getData("application/x-csgclaw-section") || event.dataTransfer.getData("text/plain");
        const [sourcePanel, sourceId] = payload.split(":");
        if (sourcePanel === panel && isSectionId(sourceId)) {
          moveSection(panel, sourceId, id);
        }
        setDragState({ id: "", overId: "", panel: "" });
      },
      onDragEnd: () => setDragState({ id: "", overId: "", panel: "" }),
    }),
    [dragState.id, dragState.overId, dragState.panel, moveSection],
  );

  function isSectionId(value: string | undefined): value is SectionId {
    return (
      value === MessageSectionIds.rooms ||
      value === MessageSectionIds.directMessages ||
      value === MessageSectionIds.threads ||
      value === AgentSectionIds.agents ||
      value === AgentSectionIds.humans ||
      value === AgentSectionIds.teams ||
      value === AgentSectionIds.notifications ||
      value === AgentSectionIds.computers
    );
  }

  function conversationMatchesQuery(conversation: (typeof channels)[number]): boolean {
    if (!normalizedContextQuery) {
      return true;
    }
    const displayUser = isDirectConversation(conversation)
      ? resolveConversationUser(conversation, currentUserID, usersById)
      : null;
    return matchesSearch(
      normalizedContextQuery,
      conversation.id,
      conversation.title,
      displayUser?.id,
      displayUser?.name,
    );
  }

  function threadMatchesQuery(
    group: (typeof threadGroups)[number],
    thread: (typeof threadGroups)[number]["threads"][number],
  ) {
    if (!normalizedContextQuery) {
      return true;
    }
    const rootID = thread.summary?.root_id || thread.root?.id;
    return (
      conversationMatchesQuery(group.conversation) ||
      matchesSearch(
        normalizedContextQuery,
        rootID,
        thread.root?.content,
        thread.summary?.context_summary?.root_excerpt,
        thread.summary?.latest_reply?.content,
      )
    );
  }

  function agentMatchesQuery(item: (typeof agentItems)[number]) {
    const profile = typeof item.profile === "object" ? item.profile : null;
    return matchesSearch(
      normalizedContextQuery,
      item.id,
      item.name,
      item.role,
      profile?.model_provider_id,
      profile?.model_id,
    );
  }

  function userMatchesQuery(user: NonNullable<ReturnType<typeof usersById.get>>) {
    return matchesSearch(normalizedContextQuery, user.id, user.name, user.role);
  }

  function teamMatchesQuery(team: (typeof teams)[number]) {
    return matchesSearch(normalizedContextQuery, team.id, displayTeam(team), team.status);
  }

  function templateMatchesQuery(item: (typeof resourcesTemplates)[number]) {
    return matchesSearch(normalizedContextQuery, item.id, item.name, item.description, item.source?.name, item.role);
  }

  function skillMatchesQuery(item: (typeof resourcesSkills)[number]) {
    return matchesSearch(normalizedContextQuery, item.name, item.description);
  }

  function mcpServerMatchesQuery(item: (typeof resourcesMCPServers)[number]) {
    return matchesSearch(normalizedContextQuery, item.name, item.description);
  }

  function modelProviderMatchesQuery(provider: ModelProvider) {
    return matchesSearch(
      normalizedContextQuery,
      provider.id,
      provider.display_name,
      provider.kind,
      provider.message,
      provider.models.join(" "),
    );
  }

  function renderModelProviderRow(provider: ModelProvider) {
    const tone = providerStatusTone(provider.status, provider);
    const modelCount = provider.models.length;
    const metaParts = [
      modelCount ? t("modelProviderModelCount", { count: modelCount }) : t("modelProviderNoModels"),
      provider.message || (provider.status === "connected" ? t("modelProviderConnected") : ""),
    ].filter(Boolean);
    return (
      <button
        key={provider.id}
        className={classNames(
          rowStyles.row,
          styles.modelProviderRow,
          activePane.type === WorkspacePaneTypes.modelProvider && activePane.id === provider.id && rowStyles.active,
        )}
        onClick={() => onSelectModelProvider(provider, { requireAuthentication: true })}
      >
        <span className={classNames(rowStyles.icon, styles.modelProviderIconShell)}>
          <img
            className={styles.modelProviderIconImage}
            src={modelProviderAvatarPath(provider)}
            alt=""
            aria-hidden="true"
          />
        </span>
        <span className={rowStyles.main}>
          <span className={rowStyles.titleLine}>
            <span className={classNames(rowStyles.title, "truncate")}>{provider.display_name || provider.id}</span>
            <span className={classNames(rowStyles.statusDot, rowStyles[tone])} aria-hidden="true"></span>
          </span>
          <span className={classNames(rowStyles.meta, "truncate")}>{metaParts.join(" · ") || provider.kind}</span>
        </span>
      </button>
    );
  }

  function renderModelProviderSection(presentation: "group" | "flat" = "group") {
    const providers = modelProviders?.providers ?? [];
    const builtins = (modelProviders?.builtinProviders ?? []).filter(modelProviderMatchesQuery);
    const custom = (modelProviders?.customProviders ?? []).filter(modelProviderMatchesQuery);
    const visibleProviderCount = builtins.length + custom.length;
    const flat = presentation === "flat";
    return (
      <WorkspaceGroup
        id="models"
        title={t("resourcesModelProvidersSection")}
        count={providers.length}
        collapsed={flat ? false : Boolean(collapsedWorkspaceGroups.models)}
        onToggle={() => onToggleWorkspaceGroup("models")}
        onAdd={onCreateModelProvider}
        addLabel={t("modelProviderAdd")}
        addIcon={<Plus aria-hidden="true" size={16} />}
        presentation={presentation}
      >
        {!modelProvidersLoaded ? <div className={styles.empty}>{t("profileLoadingModels")}</div> : null}
        {modelProvidersLoaded && builtins.map(renderModelProviderRow)}
        {modelProvidersLoaded && custom.length ? <div className={styles.providerDivider} /> : null}
        {modelProvidersLoaded && custom.map(renderModelProviderRow)}
        {modelProvidersLoaded && !visibleProviderCount ? (
          <WorkspaceEmptyState
            actionLabel={providers.length ? undefined : t("resourcesModelProvidersAdd")}
            message={providers.length ? t("workspaceSearchNoResults") : t("resourcesModelProvidersEmpty")}
            onAction={providers.length ? undefined : onCreateModelProvider}
          />
        ) : null}
      </WorkspaceGroup>
    );
  }

  function renderAgentSection(id: SectionId, presentation: "group" | "flat" = "group") {
    const flat = presentation === "flat";
    if (id === AgentSectionIds.agents) {
      // Notification agents are agents too: they live in this one list and are
      // told apart by a type badge instead of by their own navigation group.
      const allAgents = [...workerAgentItems, ...notificationAgentItems];
      const visibleAgents = allAgents.filter(agentMatchesQuery);
      return (
        <WorkspaceGroup
          key={id}
          id="agents"
          title={t("computerAgentsSection")}
          count={allAgents.length}
          collapsed={flat ? false : Boolean(collapsedWorkspaceGroups.agents)}
          onToggle={() => onToggleWorkspaceGroup("agents")}
          onAdd={onCreateAgent}
          addLabel={t("createAgent")}
          presentation={presentation}
          {...(flat ? {} : sectionDragProps(SectionPanels.agents, id))}
        >
          {visibleAgents.length ? (
            visibleAgents.map((item) => (
              <WorkspaceAgentRow
                key={item.id}
                item={item}
                active={activePane.type === WorkspacePaneTypes.agent && activePane.id === item.id}
                t={t}
                onSelect={onSelectAgent}
                notification={notificationAgentIds.has(String(item.id ?? ""))}
              />
            ))
          ) : (
            <WorkspaceEmptyState
              actionLabel={allAgents.length ? undefined : t("createAgent")}
              message={allAgents.length ? t("workspaceSearchNoResults") : t("noAgents")}
              onAction={allAgents.length ? undefined : onCreateAgent}
            />
          )}
        </WorkspaceGroup>
      );
    }
    if (id === AgentSectionIds.humans) {
      const currentUser = usersById.get(currentUserID);
      const humanUsers = (currentUser ? [currentUser] : []).filter(userMatchesQuery);
      return (
        <WorkspaceGroup
          key={id}
          id="humans"
          title={t("humanSection")}
          count={humanUsers.length}
          collapsed={flat ? false : Boolean(collapsedWorkspaceGroups.humans)}
          onToggle={() => onToggleWorkspaceGroup("humans")}
          presentation={presentation}
          {...(flat ? {} : sectionDragProps(SectionPanels.agents, id))}
        >
          {humanUsers.length ? (
            humanUsers.map((user) => (
              <WorkspaceHumanRow
                key={user.id}
                user={user}
                active={activePane.type === WorkspacePaneTypes.human && activePane.id === user.id}
                t={t}
                onSelect={onSelectHuman}
                onPreview={onPreviewUser}
              />
            ))
          ) : (
            <div className={styles.empty}>{t("workspaceSearchNoResults")}</div>
          )}
        </WorkspaceGroup>
      );
    }
    if (id === AgentSectionIds.notifications) {
      const visibleNotificationAgents = notificationAgentItems.filter(agentMatchesQuery);
      return (
        <WorkspaceGroup
          key={id}
          id="notifications"
          title={t("notificationsSection")}
          count={notificationAgentItems.length}
          collapsed={flat ? false : Boolean(collapsedWorkspaceGroups.notifications)}
          onToggle={() => onToggleWorkspaceGroup("notifications")}
          onAdd={onCreateNotificationParticipant}
          addLabel={t("createNotificationBot")}
          presentation={presentation}
          {...(flat ? {} : sectionDragProps(SectionPanels.agents, id))}
        >
          {visibleNotificationAgents.length ? (
            visibleNotificationAgents.map((item) => (
              <WorkspaceAgentRow
                key={item.id}
                item={item}
                active={activePane.type === WorkspacePaneTypes.agent && activePane.id === item.id}
                t={t}
                onSelect={onSelectAgent}
                notification
              />
            ))
          ) : notificationAgentItems.length ? (
            <div className={styles.empty}>{t("workspaceSearchNoResults")}</div>
          ) : (
            <div className={styles.empty}>{t("noNotificationBots")}</div>
          )}
        </WorkspaceGroup>
      );
    }
    if (id === AgentSectionIds.teams) {
      const visibleTeams = teams.filter(teamMatchesQuery);
      return (
        <WorkspaceGroup
          key={id}
          id="teams"
          title={t("teamsSection")}
          count={teams.length}
          collapsed={flat ? false : Boolean(collapsedWorkspaceGroups.teams)}
          onToggle={() => onToggleWorkspaceGroup("teams")}
          onAdd={onOpenCreateTeam}
          addLabel={t("teamCreate")}
          presentation={presentation}
          {...(flat ? {} : sectionDragProps(SectionPanels.agents, id))}
        >
          {visibleTeams.length ? (
            visibleTeams.map((team) => {
              const memberIDs = teamMemberIDs(team);
              const memberCount = memberIDs.length;
              const avatarMembers = resolveTeamAvatarMembers(team, agentItems, usersById);
              return (
                <button
                  key={team.id}
                  className={classNames(
                    rowStyles.row,
                    styles.teamRow,
                    activePane.type === WorkspacePaneTypes.team && activePane.id === team.id && rowStyles.active,
                  )}
                  onClick={() => onSelectTeam?.(team)}
                >
                  <span className={rowStyles.icon}>
                    <RoomAvatar ariaLabel={displayTeam(team)} count={memberCount} members={avatarMembers} />
                  </span>
                  <span className={rowStyles.main}>
                    <span className={classNames(rowStyles.title, "truncate")}>{displayTeam(team)}</span>
                    <span className={classNames(rowStyles.meta, "truncate")}>
                      {t("teamMembersCount", { count: memberCount })} · {team.status}
                    </span>
                  </span>
                </button>
              );
            })
          ) : (
            <div className={styles.empty}>{teams.length ? t("workspaceSearchNoResults") : t("noTeams")}</div>
          )}
        </WorkspaceGroup>
      );
    }
    const computerVisible = matchesSearch(
      normalizedContextQuery,
      t("localComputer"),
      t("computersSection"),
      t("computerAgentsSection"),
    );
    return (
      <WorkspaceGroup
        key={id}
        id="computers"
        title={t("computersSection")}
        count={1}
        collapsed={flat ? false : Boolean(collapsedWorkspaceGroups.computers)}
        onToggle={() => onToggleWorkspaceGroup("computers")}
        presentation={presentation}
        {...(flat ? {} : sectionDragProps(SectionPanels.agents, id))}
      >
        {computerVisible ? (
          <WorkspaceComputerRow
            title={t("localComputer")}
            active={activePane.type === WorkspacePaneTypes.computer}
            subtitle={`${t("computerAgentsSection")} ${agentItems.length}`}
            onSelect={onSelectComputer}
          />
        ) : (
          <div className={styles.empty}>{t("workspaceSearchNoResults")}</div>
        )}
      </WorkspaceGroup>
    );
  }

  function renderHubTemplateSection(presentation: "group" | "flat" = "group") {
    const flat = presentation === "flat";
    const visibleTemplates = resourcesTemplates.filter(templateMatchesQuery);
    const renderedTemplates = flat ? visibleTemplates : visibleTemplates.slice(0, 6);
    return (
      <WorkspaceGroup
        id="hub-templates"
        title={t("resourcesTemplatesSection")}
        count={resourcesTemplates.length}
        collapsed={flat ? false : Boolean(collapsedWorkspaceGroups["hub-templates"])}
        onToggle={() => onToggleWorkspaceGroup("hub-templates")}
        presentation={presentation}
      >
        {resourcesLoaded &&
          resourcesTemplates.length === 0 &&
          resourcesMCPServers.length === 0 &&
          resourcesSkills.length === 0 ? (
          <div className={styles.empty}>{t("resourcesEmpty")}</div>
        ) : resourcesLoaded && resourcesTemplates.length > 0 && !visibleTemplates.length ? (
          <div className={styles.empty}>{t("workspaceSearchNoResults")}</div>
        ) : (
          renderedTemplates.map((item) => {
            const review = hubTemplateReviewState(item);
            const reviewLabel =
              review?.kind === "pending" ? t("resourcesTemplateReviewPending") : t("resourcesTemplateReviewFailed");
            return (
              <button
                key={item.id}
                className={classNames(
                  rowStyles.row,
                  styles.hubTemplateRow,
                  resourcesPaneActive &&
                    selectedHubTemplateId === item.id &&
                    selectedHubResourceType === "template" &&
                    rowStyles.active,
                )}
                onClick={() => onSelectHubTemplate(item)}
              >
                <span className={rowStyles.icon}>
                  <ModelsIcon />
                </span>
                <span className={rowStyles.main}>
                  <span className={classNames(rowStyles.title, "truncate")}>{hubTemplateFullName(item)}</span>
                  <span
                    className={classNames(
                      rowStyles.meta,
                      "truncate",
                      review && styles[`templateReviewText_${review.kind}`],
                    )}
                  >
                    {review ? reviewLabel : item.description || item.source?.name || item.id}
                  </span>
                </span>
                <span className={styles.templateBadgeColumn}>
                  <span className={styles.templateSourceBadge}>
                    <span className={styles.templateSourceBadgeDot} aria-hidden="true"></span>
                    {localizeTemplateSourceTag(item.source?.name, locale)}
                  </span>
                </span>
              </button>
            );
          })
        )}
      </WorkspaceGroup>
    );
  }

  /**
   * Connectors are one user-facing concept (apps, tool services, knowledge)
   * rather than three separate navigation entries, so MCP servers and knowledge
   * bases render as labelled blocks inside a single group.
   */
  function renderConnectorSection(presentation: "group" | "flat" = "group") {
    const flat = presentation === "flat";
    return (
      <WorkspaceGroup
        id="connectors"
        title={t("resourcesConnectorsSection")}
        count={resourcesMCPServers.length + resourcesKnowledgeBases.length}
        collapsed={flat ? false : Boolean(collapsedWorkspaceGroups.connectors)}
        onToggle={() => onToggleWorkspaceGroup("connectors")}
        onAdd={() => {
          onSelectMCPServer(null);
          hub?.openCreateMCPDialog?.();
        }}
        addLabel={t("resourcesMCPAdd")}
        addIcon={<Plus size={15} strokeWidth={2.2} aria-hidden="true" />}
        presentation={presentation}
      >
        <div className={styles.subGroupLabel}>{t("resourcesConnectorApps")}</div>
        {renderAppConnectionRows()}
        <div className={styles.subGroupLabel}>{t("resourcesConnectorTools")}</div>
        {renderMCPRows(flat)}
        <div className={styles.subGroupLabel}>{t("resourcesConnectorKnowledge")}</div>
        {renderKnowledgeBaseRows(flat)}
      </WorkspaceGroup>
    );
  }

  /**
   * GitHub and GitLab are configured here now instead of only from a
   * conversation's add-menu, next to the other connectors. Lark is bound per
   * agent rather than per workspace, so its row says so and links to the agent
   * that owns the binding.
   */
  function renderAppConnectionRows() {
    const github = connectors?.github;
    const gitlab = connectors?.gitlab;
    const rows: { key: string; label: string; status: string; onSelect: () => void }[] = [
      {
        key: "github",
        label: t("connectorGitHub"),
        status:
          github?.account?.login ||
          github?.account?.name ||
          t(github?.connected ? "connectorConnected" : "connectorNotConnected"),
        onSelect: () =>
          void (github?.connected ? connectors?.onManageGitHub() : connectors?.onConnectGitHub()),
      },
      {
        key: "gitlab",
        label: t("connectorGitLab"),
        status:
          gitlab?.account?.login ||
          t(gitlab?.connected ? "connectorConnected" : "connectorNotConnected"),
        onSelect: () => setGitLabDialogOpen(true),
      },
      {
        key: "feishu",
        label: t("connectorFeishu"),
        status: t("connectorFeishuPerAgent"),
        onSelect: () => {
          if (firstAgentForConnectors) {
            onSelectAgent(firstAgentForConnectors);
          }
        },
      },
    ];
    return rows.map((row) => (
      <button key={row.key} type="button" className={classNames(rowStyles.row, styles.appConnectorRow)} onClick={row.onSelect}>
        <span className={rowStyles.main}>
          <span className={classNames(rowStyles.title, "truncate")}>{row.label}</span>
          <span className={classNames(rowStyles.meta, "truncate")}>{row.status}</span>
        </span>
      </button>
    ));
  }

  function renderMCPRows(flat: boolean) {
    const visibleMCPServers = resourcesMCPServers.filter(mcpServerMatchesQuery);
    if (visibleMCPServers.length) {
      return visibleMCPServers.map((item) => (
        <button
          key={item.name}
          className={classNames(
            rowStyles.row,
            styles.hubTemplateRow,
            resourcesPaneActive &&
              selectedMCPServerName === item.name &&
              selectedHubResourceType === "mcp" &&
              rowStyles.active,
          )}
          onClick={() => onSelectMCPServer(item)}
        >
          <span className={rowStyles.icon}>
            <SidebarMcpIcon size={16} aria-hidden="true" />
          </span>
          <span className={rowStyles.main}>
            <span className={classNames(rowStyles.title, "truncate")}>{item.name}</span>
            <span className={classNames(rowStyles.meta, "truncate")}>{item.description || item.name}</span>
          </span>
        </button>
      ));
    }
    if (resourcesMCPError) {
      return <div className={styles.empty}>{resourcesMCPError}</div>;
    }
    if (resourcesMCPServers.length) {
      return <div className={styles.empty}>{t("workspaceSearchNoResults")}</div>;
    }
    if (flat || (resourcesLoaded && resourcesMCPServers.length === 0)) {
      return <div className={styles.empty}>{t("resourcesMCPEmpty")}</div>;
    }
    return null;
  }

  function renderKnowledgeBaseRows(flat: boolean) {
    void flat;
    const visibleKnowledgeBases = resourcesKnowledgeBases.filter((item) =>
      matchesSearch(normalizedContextQuery, item.name, item.description || ""),
    );
    if (visibleKnowledgeBases.length) {
      return visibleKnowledgeBases.map((item) => (
        <button
          key={item.id}
          className={classNames(
            rowStyles.row,
            styles.hubTemplateRow,
            resourcesPaneActive &&
              selectedKnowledgeBaseID === item.id &&
              selectedHubResourceType === "knowledge" &&
              rowStyles.active,
          )}
          onClick={() => onSelectKnowledgeBase(item)}
        >
          <span className={rowStyles.icon}>
            <BookOpen size={16} strokeWidth={2} aria-hidden="true" />
          </span>
          <span className={rowStyles.main}>
            <span className={classNames(rowStyles.title, "truncate")}>{item.name}</span>
            <span className={classNames(rowStyles.meta, "truncate")}>{item.description}</span>
          </span>
        </button>
      ));
    }
    if (hub?.knowledgeBases?.loading) {
      return <div className={styles.empty}>{t("resourcesKnowledgeBasesLoading")}</div>;
    }
    if (hub?.knowledgeBases?.loadError) {
      return <div className={styles.empty}>{hub.knowledgeBases.loadError}</div>;
    }
    if (resourcesKnowledgeBases.length) {
      return <div className={styles.empty}>{t("workspaceSearchNoResults")}</div>;
    }
    return <div className={styles.empty}>{t("resourcesKnowledgeBasesEmpty")}</div>;
  }

  function renderHubSkillSection(presentation: "group" | "flat" = "group") {
    const flat = presentation === "flat";
    const visibleSkills = resourcesSkills.filter(skillMatchesQuery);
    return (
      <WorkspaceGroup
        id="hub-skills"
        title={t("resourcesSkillsLabel")}
        count={resourcesSkills.length}
        collapsed={flat ? false : Boolean(collapsedWorkspaceGroups["hub-skills"])}
        onToggle={() => onToggleWorkspaceGroup("hub-skills")}
        onAdd={() => onSkillUploadOpenChange?.(true)}
        addLabel={t("resourcesSkillUpload")}
        addIcon={<Plus size={15} strokeWidth={2.2} aria-hidden="true" />}
        presentation={presentation}
      >
        {visibleSkills.length ? (
          visibleSkills.map((item) => (
            <button
              key={item.name}
              className={classNames(
                rowStyles.row,
                styles.hubTemplateRow,
                styles.hubSkillRow,
                resourcesPaneActive &&
                  selectedHubSkillName === item.name &&
                  selectedHubResourceType === "skill" &&
                  rowStyles.active,
              )}
              onClick={() => onSelectHubSkill(item)}
            >
              <span className={rowStyles.icon}>
                <FileCode2 size={16} strokeWidth={2} aria-hidden="true" />
              </span>
              <span className={rowStyles.main}>
                <span className={classNames(rowStyles.title, "truncate")}>{item.name}</span>
                <span className={classNames(rowStyles.meta, "truncate")}>{item.description || item.name}</span>
              </span>
            </button>
          ))
        ) : resourcesSkillsError ? (
          <div className={styles.empty}>{resourcesSkillsError}</div>
        ) : resourcesSkills.length ? (
          <div className={styles.empty}>{t("workspaceSearchNoResults")}</div>
        ) : flat || (resourcesLoaded && resourcesSkills.length === 0) ? (
          <div className={styles.empty}>{t("resourcesSkillsEmpty")}</div>
        ) : null}
      </WorkspaceGroup>
    );
  }

  function renderScheduledBoardEntry() {
    return (
      <WorkspaceGroup
        id="scheduled-tasks"
        title={t("scheduledTasksTab")}
        count={scheduledTaskCount}
        collapsed={Boolean(collapsedWorkspaceGroups["scheduled-tasks"])}
        onToggle={() => onToggleWorkspaceGroup("scheduled-tasks")}
        onAdd={onOpenCreateScheduledTask}
        addLabel={t("scheduledTaskCreate")}
        addIcon={<Plus size={15} strokeWidth={2.2} aria-hidden="true" />}
      >
        <button
          type="button"
          className={classNames(rowStyles.row, styles.taskSectionRow, rowStyles.active)}
          onClick={() => {
            onSelectTaskBoardView("scheduled");
            onSelectTask();
          }}
        >
          <span className={rowStyles.main}>
            <span className={classNames(rowStyles.title, "truncate")}>{t("scheduledTasksTab")}</span>
          </span>
          <span className={rowStyles.rowCount}>{scheduledTaskCount}</span>
        </button>
      </WorkspaceGroup>
    );
  }

  /**
   * Two fixed entries pinned above the collaboration list: creating a
   * collaboration task, and opening the task board. Neither is a collapsible
   * group — the tab is about these two things plus the list below.
   */
  function renderCollaborationActions() {
    return (
      <div className={styles.pinnedActions}>
        <PinnedCreateAction
          label={t("createRoom")}
          hint={t("createCollaborationTaskHint")}
          onClick={() => onCreateRoom()}
        />
        {matchesSearch(normalizedContextQuery, t("normalTasksTab")) ? (
          <button
            type="button"
            className={classNames(
              rowStyles.row,
              styles.pinnedRow,
              activeTaskBoardView === "tasks" && rowStyles.active,
            )}
            data-workspace-section="tasks"
            onClick={() => {
              onSelectTaskBoardView("tasks");
              // Opens the board in place: the rail and this list stay put.
              if (onSelectTaskBoard) {
                onSelectTaskBoard();
                return;
              }
              onSelectTask();
            }}
          >
            <span className={styles.pinnedRowIcon} aria-hidden="true">
              <ListTodo size={16} strokeWidth={2} />
            </span>
            <span className={rowStyles.main}>
              <span className={classNames(rowStyles.title, "truncate")}>{t("normalTasksTab")}</span>
            </span>
            <span className={rowStyles.rowCount}>{taskCount}</span>
          </button>
        ) : null}
      </div>
    );
  }

  /**
   * Conversations are listed per agent: one row per agent, expanding to that
   * agent's conversations. Threads stay a property of a conversation, so they
   * are badged on the nested rows rather than on the agent.
   */
  function renderDialogRows() {
    const visibleDirectMessages = directMessages.filter(conversationMatchesQuery);
    const groups = groupDirectConversationsByAgent(
      visibleDirectMessages,
      currentUserID,
      usersById,
      agentItems,
    );
    // Every agent that can be talked to gets a row, so there is always somewhere
    // to start a conversation — including agents that have none yet.
    const rows = new Map<
      string,
      {
        agent: (typeof agentItems)[number] | null;
        channelUserID: string;
        conversations: typeof visibleDirectMessages;
        displayName: string;
      }
    >();
    for (const item of workerAgentItems) {
      const id = String(item.id ?? "");
      if (!id) {
        continue;
      }
      rows.set(id, {
        agent: item,
        channelUserID: resolveAgentChannelUserID(item),
        conversations: [],
        displayName: String(item.name ?? id),
      });
    }
    for (const group of groups) {
      const existing = rows.get(group.key);
      if (existing) {
        // Merge onto the agent's own row instead of adding a second, avatar-less
        // row for the same entity.
        existing.conversations = group.conversations;
        if (!existing.channelUserID) {
          existing.channelUserID = group.channelUserID;
        }
        continue;
      }
      const other = usersById.get(group.channelUserID) ?? resolveUserByLocalIdentity(group.channelUserID, usersById);
      rows.set(group.key, {
        agent: group.agent as (typeof agentItems)[number] | null,
        channelUserID: group.channelUserID,
        conversations: group.conversations,
        // Never show the internal "user:xxx" key as a name.
        displayName: String(other?.name ?? group.agent?.name ?? group.channelUserID),
      });
    }
    if (!rows.size) {
      return (
        <WorkspaceEmptyState actionLabel={t("createAgent")} message={t("noAgents")} onAction={onCreateAgent} />
      );
    }
    const activeConversationID =
      activePane.type === WorkspacePaneTypes.conversation ? String(activePane.id ?? "") : "";
    return [...rows.entries()].map(([key, row]) => (
      <WorkspaceAgentConversationsRow
        key={key}
        activeConversationID={activeConversationID}
        agent={row.agent}
        agentID={key}
        channelUserID={row.channelUserID}
        displayName={row.displayName}
        conversations={row.conversations}
        currentUserID={currentUserID}
        expanded={expandedAgentIDs.has(key)}
        locale={locale}
        deletingConversationID={deleteBusy ? String(pendingDelete?.id ?? "") : ""}
        onDeleteConversation={(conversation) => {
          setDeleteError("");
          setPendingDelete(conversation);
        }}
        onCreateConversation={onCreateAgentConversation}
        onSelectConversation={onSelectConversation}
        onToggle={() => toggleAgentExpanded(key)}
        threadCounts={threadCountsByConversation}
        t={t}
        usersById={usersById}
      />
    ));
  }

  /** Collaboration tasks: the containers that carry a task tree. */
  function renderCollaborationRows() {
    const visibleChannels = channels.filter(conversationMatchesQuery);
    if (!visibleChannels.length && !channels.length) {
      // No action button here: the tab already pins "创建协作任务" directly
      // above, and a second one is just a duplicate.
      return (
        <div className={styles.panelEmpty}>
          <span>{t("noChannels")}</span>
          <span>{t("collaborationEmptyHint")}</span>
        </div>
      );
    }
    return visibleChannels.length ? (
      visibleChannels.map((conversation) => (
        <WorkspaceCollaborationRow
          key={conversation.id}
          conversation={conversation}
          active={activePane.type === WorkspacePaneTypes.conversation && activePane.id === conversation.id}
          currentUserID={currentUserID}
          usersById={usersById}
          locale={locale}
          taskProgress={taskProgressByRoom.get(conversation.id)}
          taskCount={taskCount}
          t={t}
          onDelete={() => {
            setDeleteError("");
            setPendingDelete(conversation);
          }}
          onSelect={onSelectConversation}
        />
      ))
    ) : (
      <WorkspaceEmptyState message={t("workspaceSearchNoResults")} />
    );
  }

  /** Agents: one flat list, with the create action pinned above it. */
  function renderAgentArea() {
    const allAgents = [...workerAgentItems, ...notificationAgentItems];
    const visibleAgents = allAgents.filter(agentMatchesQuery);
    return (
      <>
        <div className={styles.pinnedActions}>
          <PinnedCreateAction label={t("createAgentTitle")} hint={t("createAgentHint")} onClick={onCreateAgent} />
        </div>
        {visibleAgents.length ? (
          visibleAgents.map((item) => (
            <WorkspaceAgentRow
              key={item.id}
              item={item}
              active={activePane.type === WorkspacePaneTypes.agent && activePane.id === item.id}
              t={t}
              onSelect={onSelectAgent}
              notification={notificationAgentIds.has(String(item.id ?? ""))}
            />
          ))
        ) : (
          <div className={styles.panelEmpty}>
            <span>{allAgents.length ? t("workspaceSearchNoResults") : t("noAgents")}</span>
            {allAgents.length ? null : <span>{t("createAgentHint")}</span>}
          </div>
        )}
      </>
    );
  }

  /** Teams: the same shape, so switching tabs changes the list, not the layout. */
  function renderTeamArea() {
    const visibleTeams = teams.filter(teamMatchesQuery);
    return (
      <>
        <div className={styles.pinnedActions}>
          <PinnedCreateAction
            label={t("teamCreate")}
            hint={t("createTeamHint")}
            onClick={() => onOpenCreateTeam()}
          />
        </div>
        {visibleTeams.length ? (
          visibleTeams.map((team) => {
            const memberIDs = teamMemberIDs(team);
            const memberCount = memberIDs.length;
            const avatarMembers = resolveTeamAvatarMembers(team, agentItems, usersById);
            return (
              <button
                key={team.id}
                className={classNames(
                  rowStyles.row,
                  styles.teamRow,
                  activePane.type === WorkspacePaneTypes.team && activePane.id === team.id && rowStyles.active,
                )}
                onClick={() => onSelectTeam?.(team)}
              >
                <span className={rowStyles.icon}>
                  <RoomAvatar ariaLabel={displayTeam(team)} count={memberCount} members={avatarMembers} />
                </span>
                <span className={rowStyles.main}>
                  <span className={classNames(rowStyles.title, "truncate")}>{displayTeam(team)}</span>
                  <span className={classNames(rowStyles.meta, "truncate")}>
                    {t("teamMembersCount", { count: memberCount })} · {team.status}
                  </span>
                </span>
              </button>
            );
          })
        ) : (
          <div className={styles.panelEmpty}>
            <span>{teams.length ? t("workspaceSearchNoResults") : t("noTeams")}</span>
            {teams.length ? null : <span>{t("createTeamHint")}</span>}
          </div>
        )}
      </>
    );
  }

  function renderContextSectionPanel(sectionId: WorkspaceContextSectionId) {
    // Agents and templates are the default sections of their area, so they show
    // the whole area (agents + teams, connectors + skills + templates) instead
    // of collapsing it to a single group. Sub-sections such as members,
    // runtime environments or models keep the focused single-group view.
    if (
      sectionId === AgentSectionIds.agents ||
      sectionId === AgentSectionIds.teams ||
      sectionId === HubSectionIds.templates
    ) {
      return null;
    }
    if (isAgentSectionId(sectionId)) {
      return (
        <div
          className={classNames(styles.panel, styles.flatPanel)}
          role="tabpanel"
          aria-label={contextSectionLabel(sectionId)}
        >
          {renderAgentSection(sectionId, "flat")}
        </div>
      );
    }
    if (isHubSectionId(sectionId)) {
      return (
        <div
          className={classNames(styles.panel, styles.flatPanel)}
          role="tabpanel"
          aria-label={contextSectionLabel(sectionId)}
        >
          {/* MCP servers and knowledge bases are both connectors, so deep links
              to either one land on the same combined group. */}
          {sectionId === HubSectionIds.knowledgeBases || sectionId === HubSectionIds.mcpServers
            ? renderConnectorSection("flat")
            : null}
          {sectionId === HubSectionIds.skills ? renderHubSkillSection("flat") : null}
          {sectionId === HubSectionIds.models ? renderModelProviderSection("flat") : null}
        </div>
      );
    }
    return null;
  }

  function isAgentSectionId(value: WorkspaceContextSectionId): value is AgentSectionId {
    return (
      value === AgentSectionIds.agents ||
      value === AgentSectionIds.humans ||
      value === AgentSectionIds.notifications ||
      value === AgentSectionIds.teams ||
      value === AgentSectionIds.computers
    );
  }

  function isHubSectionId(value: WorkspaceContextSectionId): value is HubSectionId {
    return (
      value === HubSectionIds.templates ||
      value === HubSectionIds.knowledgeBases ||
      value === HubSectionIds.mcpServers ||
      value === HubSectionIds.skills ||
      value === HubSectionIds.models
    );
  }

  function contextSectionLabel(sectionId: WorkspaceContextSectionId) {
    if (sectionId === AgentSectionIds.agents) {
      return t("computerAgentsSection");
    }
    if (sectionId === AgentSectionIds.humans) {
      return t("humanSection");
    }
    if (sectionId === AgentSectionIds.notifications) {
      return t("notificationsSection");
    }
    if (sectionId === AgentSectionIds.teams) {
      return t("teamsSection");
    }
    if (sectionId === AgentSectionIds.computers) {
      return t("computersSection");
    }
    if (sectionId === HubSectionIds.templates) {
      return t("resourcesTemplatesSection");
    }
    if (sectionId === HubSectionIds.mcpServers) {
      return t("resourcesMCPLabel");
    }
    if (sectionId === HubSectionIds.knowledgeBases) {
      return t("resourcesKnowledgeBasesLabel");
    }
    if (sectionId === HubSectionIds.skills) {
      return t("resourcesSkillsLabel");
    }
    if (sectionId === HubSectionIds.models) {
      return t("resourcesModelProvidersSection");
    }
    return t("messagesTab");
  }

  const contextPanel = contextSectionId ? renderContextSectionPanel(contextSectionId) : null;

  return (
    <>
      {contextPanel ? (
        contextPanel
      ) : workspaceTab === WorkspaceTabs.messages ? (
        <div className={styles.panel} role="tabpanel" aria-label={t(conversationAreaTab === "collaboration" ? "conversationAreaCollaboration" : "conversationAreaDialogs")}>
          {conversationAreaTab === "collaboration" ? renderCollaborationActions() : null}
          {conversationAreaTab === "collaboration" ? renderCollaborationRows() : renderDialogRows()}
        </div>
      ) : workspaceTab === WorkspaceTabs.threads ? (
        <div className={styles.panel} role="tabpanel" aria-label={t("threadsTab")}>
          {threadGroups.length ? (
            threadGroups
              .map((group) => ({
                ...group,
                threads: group.threads.filter((thread) => threadMatchesQuery(group, thread)),
              }))
              .filter((group) => group.threads.length || conversationMatchesQuery(group.conversation))
              .map((group) => {
                const displayUser = isDirectConversation(group.conversation)
                  ? resolveConversationUser(group.conversation, currentUserID, usersById)
                  : null;
                const groupTitle = displayUser?.name || group.conversation.title || "";
                return (
                  <WorkspaceGroup
                    key={group.conversation.id}
                    id={`threads-${group.conversation.id}`}
                    title={groupTitle}
                    count={group.threads.length}
                    collapsed={Boolean(collapsedWorkspaceGroups[`threads-${group.conversation.id}`])}
                    onToggle={() => onToggleWorkspaceGroup(`threads-${group.conversation.id}`)}
                  >
                    {group.threads.map((thread) => {
                      const rootID = thread.summary?.root_id || thread.root?.id;
                      return (
                        <WorkspaceThreadRow
                          key={`${group.conversation.id}:${rootID}`}
                          conversation={group.conversation}
                          thread={thread}
                          active={
                            activePane.type === WorkspacePaneTypes.conversation &&
                            activePane.id === group.conversation.id &&
                            activeThreadRootID === rootID
                          }
                          locale={locale}
                          t={t}
                          onSelect={onSelectThread}
                        />
                      );
                    })}
                  </WorkspaceGroup>
                );
              })
          ) : (
            <div className={styles.empty}>{t("noThreads")}</div>
          )}
        </div>
      ) : workspaceTab === WorkspaceTabs.hub ? (
        <div className={styles.panel} role="tabpanel" aria-label={t("resourcesTab")}>
          {resourcesError ? <div className={styles.resourcesError}>{resourcesError}</div> : null}
          {renderConnectorSection()}
          {renderHubSkillSection()}
          {renderHubTemplateSection()}
        </div>
      ) : workspaceTab === WorkspaceTabs.tasks ? (
        <div className={styles.panel} role="tabpanel" aria-label={t("scheduledTasksTab")}>
          {renderScheduledBoardEntry()}
        </div>
      ) : (
        <div
          className={styles.panel}
          role="tabpanel"
          aria-label={agentAreaTab === "teams" ? t("teamsSection") : t("computerAgentsSection")}
        >
          {agentAreaTab === "teams" ? renderTeamArea() : renderAgentArea()}
        </div>
      )}
      <DialogRoot
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open && !deleteBusy) {
            setPendingDelete(null);
            setDeleteError("");
          }
        }}
      >
        <DialogContent className="workspace-confirm-dialog">
          <DialogHeader>
            <DialogTitle>{deleteWording.title}</DialogTitle>
          </DialogHeader>
          <DialogBody>
            <p>{t(deleteWording.body, { title: pendingDelete?.title ?? "" })}</p>
            {deleteError ? <div className="form-error" role="alert">{deleteError}</div> : null}
          </DialogBody>
          <DialogFooter>
            <Button
              variant="tertiaryGray"
              size="sm"
              disabled={deleteBusy}
              onClick={() => {
                setPendingDelete(null);
                setDeleteError("");
              }}
            >
              {t("cancel")}
            </Button>
            <Button
              variant="outlineDanger"
              size="sm"
              loading={deleteBusy}
              loadingLabel={deleteWording.action}
              onClick={() => {
                const target = pendingDelete;
                if (!target || !onDeleteConversation) {
                  return;
                }
                setDeleteBusy(true);
                setDeleteError("");
                void Promise.resolve(onDeleteConversation(target.id))
                  .then(() => {
                    setPendingDelete(null);
                    setExpandedAgentIDs((current) => new Set(current));
                  })
                  .catch((err: unknown) => {
                    setDeleteError(errorMessage(err, deleteWording.failed));
                  })
                  .finally(() => setDeleteBusy(false));
              }}
            >
              {deleteWording.action}
            </Button>
          </DialogFooter>
        </DialogContent>
      </DialogRoot>
      {connectors ? (
        <GitLabConnectorDialog
          error={connectors.error}
          onOpenChange={setGitLabDialogOpen}
          onSave={connectors.onSaveGitLab}
          open={gitLabDialogOpen}
          saving={connectors.busy && connectors.busyAction === "save"}
          status={connectors.gitlab}
          t={t}
        />
      ) : null}
      {agentsError ? <div className="form-error agent-error">{agentsError}</div> : null}
    </>
  );
}
