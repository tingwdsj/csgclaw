import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PanelLeftOpen, Plus, Search } from "lucide-react";
import {
  SidebarAlertTriangleIcon,
  SidebarBoxIcon,
  SidebarGrid07Icon,
  SidebarLaptopIcon,
  SidebarListUnordered4Icon,
  SidebarGearIcon,
  SidebarMessageIcon,
  SidebarPuzzlePiece02Icon,
  SidebarRobotIcon,
  SidebarTimer2Icon,
  SidebarUserIcon,
  SidebarUsersIcon,
} from "@/components/ui/Icons";
import { SidebarRailControlButton } from "./SidebarRailControlButton";
import { SidebarUserButton } from "./SidebarUserButton";
import { KnowledgeBaseDiscoveryDialog } from "./KnowledgeBaseDiscoveryDialog";
import { LogoMark, LogoWordmark } from "./WorkspaceSidebarBrand";
import { SkillUploadDialog } from "./SkillUploadDialog";
import { WorkspacePrimaryNavigation } from "./WorkspacePrimaryNavigation";
import { WorkspaceTabPanels } from "./WorkspaceTabPanels";
import { WorkspaceContextSectionIds } from "./types";
import { Tooltip } from "@/components/ui";
import { WorkspacePaneTypes, WorkspaceTabs, workspaceHasContextSidebar } from "@/models/routing";
import { isDirectConversation } from "@/models/conversations";
import { classNames } from "@/shared/lib/classNames";
import styles from "./WorkspaceSidebar.module.css";
import type { ComponentType } from "react";

import type { PrimaryNavigationItem, PrimaryNavigationSection } from "./WorkspacePrimaryNavigation";
import type { AgentAreaTab, ConversationAreaTab, WorkspaceContextSectionId, WorkspaceSidebarProps } from "./types";
type SidebarNavigationIcon = ComponentType<{ size?: number | string }>;

const WORKSPACE_NAVIGATION_ICONS = {
  agents: SidebarRobotIcon,
  computers: SidebarLaptopIcon,
  humans: SidebarUserIcon,
  messages: SidebarMessageIcon,
  models: SidebarBoxIcon,
  notifications: SidebarAlertTriangleIcon,
  scheduledTasks: SidebarTimer2Icon,
  settings: SidebarGearIcon,
  skills: SidebarPuzzlePiece02Icon,
  tasks: SidebarListUnordered4Icon,
  teams: SidebarUsersIcon,
  templates: SidebarGrid07Icon,
} as const;

export function WorkspaceSidebar({
  isSidebarCollapsed,
  theme,
  onThemeChange,
  locale,
  onLocaleChange,
  t,
  agentItems,
  modelProviders = null,
  modelProvidersLoaded = false,
  workerAgentItems,
  notificationAgentItems,
  workspaceTab,
  onWorkspaceTabChange,
  taskCount,
  scheduledTaskCount,
  activeTaskBoardView,
  channels,
  directMessages,
  threadGroups,
  activePane,
  activeThreadRootID,
  currentUserID,
  authBusy,
  authLoggingOut,
  authEnvironment,
  authError,
  authPending,
  authStatus,
  usersById,
  collapsedWorkspaceGroups,
  currentWorkspaceLabel,
  showUpgradeControls,
  onToggleWorkspaceGroup,
  onCreateRoom,
  onCreateAgent,
  onCreateAgentConversation,
  onOpenAgentHome,
  onDeleteConversation,
  onCreateModelProvider,
  onCreateNotificationParticipant,
  onOpenCreateTeam,
  onOpenCreateTask,
  onOpenCreateScheduledTask,
  hub,
  onSelectMCPServer,
  onSelectKnowledgeBase,
  onSelectHubSkill,
  onSelectHubTemplate,
  onSelectTask,
  onSelectTaskBoard,
  onSelectTaskBoardView,
  onViewTaskDetails,
  onSelectTeam,
  agentsError,
  onSelectConversation,
  onSelectConversationHome,
  onSelectThread,
  onPreviewUser,
  onSelectAgent,
  onSelectModelProvider,
  onSelectHuman,
  onSelectComputer,
  appVersion,
  upgradeStatus,
  upgradeBusy,
  upgradePhase,
  upgradeError,
  suppressUpgradeIssue,
  onOpenUpgrade,
  onOpenConfigSettings,
  onOpenSettings,
  onCollapseSidebar,
  onAuthEnvironmentChange,
  onExpandSidebar,
  onSkillUploadOpenChange,
  onLogin,
  onRequireOpenCSGAuthentication,
  onLogout,
  skillUploadOpen,
  taskItems,
  teams,
  planningTaskID = "",
  startingTaskID = "",
}: WorkspaceSidebarProps) {
  const [contextQuery, setContextQuery] = useState("");
  const [internalSkillUploadOpen, setInternalSkillUploadOpen] = useState(false);
  const resolvedSkillUploadOpen = skillUploadOpen ?? internalSkillUploadOpen;
  const setResolvedSkillUploadOpen = onSkillUploadOpenChange ?? setInternalSkillUploadOpen;
  const [knowledgeBaseDiscoveryOpen, setKnowledgeBaseDiscoveryOpen] = useState(false);
  const contextNavRef = useRef<HTMLElement | null>(null);
  const currentUser = usersById.get(currentUserID);
  const hasContextSidebar = workspaceHasContextSidebar(activePane);
  const firstWorkerAgent = workerAgentItems[0] ?? agentItems[0] ?? null;
  const resourcesSkills = hub?.skills ?? [];
  // Members, runtime environments and model providers are reached from
  // Settings, so their panes count as the Settings area for rail highlighting
  // and for the "no config on the main rail" rule.
  const isSettingsPane =
    activePane.type === WorkspacePaneTypes.settings ||
    activePane.type === WorkspacePaneTypes.human ||
    activePane.type === WorkspacePaneTypes.computer ||
    activePane.type === WorkspacePaneTypes.modelProvider;
  const isPrimaryNavigationActive = useCallback((active: boolean) => !isSettingsPane && active, [isSettingsPane]);
  const notificationAgentIds = useMemo(
    () => new Set(notificationAgentItems.map((item) => item.id).filter((id): id is string => Boolean(id))),
    [notificationAgentItems],
  );
  const routeContextSectionId = useMemo(
    () =>
      contextSectionIdForPane({
        activePane,
        notificationAgentIds,
        workspaceTab,
        hubResourceType: hub?.selectedHubResourceType,
      }),
    [activePane, hub?.selectedHubResourceType, notificationAgentIds, workspaceTab],
  );
  const [activeContextSectionId, setActiveContextSectionId] = useState<WorkspaceContextSectionId>(
    () => routeContextSectionId ?? defaultContextSectionIdForTab(workspaceTab),
  );

  useEffect(() => {
    if (routeContextSectionId) {
      setActiveContextSectionId(routeContextSectionId);
    }
  }, [routeContextSectionId]);

  // Maps whatever the context column is focused on back to one of the five rail
  // areas, so the rail highlights a whole area rather than a single group.
  const activeContextSectionIdForArea = contextAreaForSection(activeContextSectionId);

  // The conversations area carries two tabs. Opening a conversation picks the
  // matching tab so the list and the detail pane never disagree — but only when
  // a *different* conversation is opened, otherwise a re-render would keep
  // resetting the tab the user just chose.
  const [conversationAreaTab, setConversationAreaTab] = useState<ConversationAreaTab>("dialogs");
  const activeConversationID =
    activePane.type === WorkspacePaneTypes.conversation ? String(activePane.id ?? "") : "";
  const syncedConversationRef = useRef("");
  // Same idea as the conversations area: opening an agent shows the agents tab,
  // opening a team shows the teams tab.
  const [agentAreaTab, setAgentAreaTab] = useState<AgentAreaTab>("agents");
  useEffect(() => {
    if (activePane.type === WorkspacePaneTypes.team) {
      setAgentAreaTab("teams");
      return;
    }
    if (activePane.type === WorkspacePaneTypes.agent) {
      setAgentAreaTab("agents");
    }
  }, [activePane.id, activePane.type]);

  // The board belongs to the collaboration tab, so opening it directly (a fresh
  // load of /#/board) lands on the list it was opened from.
  useEffect(() => {
    if (activePane.type === WorkspacePaneTypes.taskBoard) {
      setConversationAreaTab((current) => (current === "collaboration" ? current : "collaboration"));
    }
  }, [activePane.type]);

  useEffect(() => {
    if (!activeConversationID || syncedConversationRef.current === activeConversationID) {
      return;
    }
    const opened = [...channels, ...directMessages].find((item) => item.id === activeConversationID);
    if (!opened) {
      return;
    }
    syncedConversationRef.current = activeConversationID;
    setConversationAreaTab(isDirectConversation(opened) ? "dialogs" : "collaboration");
  }, [activeConversationID, channels, directMessages]);

  const primaryNavigationSections = useMemo<PrimaryNavigationSection[]>(
    () => [
      {
        id: "main",
        items: [
          {
            active: isPrimaryNavigationActive(
              activePane.type !== WorkspacePaneTypes.settings && activeContextSectionIdForArea === "messages",
            ),
            groupId: WorkspaceContextSectionIds.messages,
            icon: navigationIcon(WORKSPACE_NAVIGATION_ICONS.messages),
            id: "messages",
            label: t("navConversations"),
            onSelect: () => onWorkspaceTabChange(WorkspaceTabs.messages),
          },
          {
            active: isPrimaryNavigationActive(
              activePane.type !== WorkspacePaneTypes.settings && activeContextSectionIdForArea === "agents",
            ),
            groupId: WorkspaceContextSectionIds.agents,
            icon: navigationIcon(WORKSPACE_NAVIGATION_ICONS.agents),
            id: "agents",
            label: t("navAgents"),
            onSelect: () => {
              if (firstWorkerAgent) {
                onSelectAgent(firstWorkerAgent);
                return;
              }
              // No agent exists yet (not even the Manager), so there is no
              // detail to open — the only useful next step is creating one.
              onCreateAgent();
            },
          },
          {
            active: isPrimaryNavigationActive(
              activePane.type === WorkspacePaneTypes.task && activeTaskBoardView === "scheduled",
            ),
            groupId: WorkspaceContextSectionIds.tasks,
            icon: navigationIcon(WORKSPACE_NAVIGATION_ICONS.scheduledTasks),
            id: "scheduled-tasks",
            label: t("navScheduledTasks"),
            onSelect: () => {
              onSelectTaskBoardView?.("scheduled");
              onSelectTask();
            },
          },
          {
            active: isPrimaryNavigationActive(
              activePane.type !== WorkspacePaneTypes.settings && activeContextSectionIdForArea === "resources",
            ),
            groupId: WorkspaceContextSectionIds.hubTemplates,
            icon: navigationIcon(WORKSPACE_NAVIGATION_ICONS.templates),
            id: "resources",
            label: t("navResources"),
            onSelect: () => {
              onSelectHubTemplate(null);
            },
          },
        ],
      },
    ],
    [
      activeContextSectionIdForArea,
      activePane.type,
      activeTaskBoardView,
      firstWorkerAgent,
      isPrimaryNavigationActive,
      isSettingsPane,
      onCreateAgent,
      onOpenSettings,
      onSelectAgent,
      onSelectHubTemplate,
      onSelectTask,
      onSelectTaskBoardView,
      onWorkspaceTabChange,
      t,
    ],
  );
  const contextBadgeCount = contextBadgeCountForSection({
    activeContextSectionId,
    currentUser,
    hub,
    modelProviders,
    notificationAgentItems,
    scheduledTaskCount,
    taskCount,
    teams,
    workerAgentItems,
  });
  const contextCreateAction = contextCreateActionForSection({
    activeContextSectionId,
    onCreateNotificationParticipant,
    onCreateModelProvider,
    onOpenCreateTask,
    onOpenCreateScheduledTask,
    hub,
    openKnowledgeBaseDiscovery: () => {
      if (hub?.knowledgeBases?.loginRequired) {
        onRequireOpenCSGAuthentication?.();
        return;
      }
      setContextQuery("");
      hub?.knowledgeBases?.setSearch("");
      setKnowledgeBaseDiscoveryOpen(true);
      void hub?.knowledgeBases?.discoveryRefetch();
    },
    setSkillUploadOpen: setResolvedSkillUploadOpen,
    t,
    activeTaskBoardView,
  });
  const contextTitle = contextTitleForSection(activeContextSectionId, currentWorkspaceLabel, t);

  function activateNavigationItem(item: PrimaryNavigationItem) {
    setActiveContextSectionId(item.groupId);
    item.onSelect();
    if (collapsedWorkspaceGroups[item.groupId]) {
      onToggleWorkspaceGroup(item.groupId);
    }
    scheduleSectionScroll(() => contextNavRef.current, item.groupId);
  }

  return (
    <div className={classNames(styles.slot, !hasContextSidebar && styles.noContextSidebar)}>
      <aside
        className={classNames(styles.primarySidebar, isSidebarCollapsed && styles.primarySidebarCollapsed)}
        aria-label="Sidebar navigation"
      >
        <div className={styles.primaryNavigationWrap}>
          <div className={classNames(styles.primaryHeader, isSidebarCollapsed && styles.primaryHeaderCollapsed)}>
            {isSidebarCollapsed ? (
              <span className={styles.logoMarkSlot}>
                <Tooltip content={t("expandSidebar")}>
                  <button
                    type="button"
                    className={styles.logoMarkButton}
                    aria-label={t("expandSidebar")}
                    onClick={onExpandSidebar}
                  >
                    <span className={styles.logoMarkExpandIcon} aria-hidden="true">
                      <PanelLeftOpen size={20} strokeWidth={1.75} />
                    </span>
                  </button>
                </Tooltip>
                <span className={styles.logoMarkVisual} aria-hidden="true">
                  <LogoMark />
                </span>
              </span>
            ) : (
              <>
                {/* The logo doubles as "home": it returns to the conversations
                    area with nothing open, which is where the Manager greets
                    you. */}
                <button
                  type="button"
                  className={styles.logoHome}
                  aria-label={t("logoHomeLabel")}
                  // Wrapped: the handler takes options, and the click event
                  // would land in that position otherwise.
                  onClick={() => onSelectConversationHome()}
                >
                  <LogoWordmark />
                </button>
                <SidebarRailControlButton
                  className={styles.primaryHeaderControl}
                  label={t("collapseSidebar")}
                  markClassName={styles.primaryHeaderControlMark}
                  mode="collapse"
                  onClick={onCollapseSidebar}
                />
              </>
            )}
          </div>
          <WorkspacePrimaryNavigation
            collapsed={isSidebarCollapsed}
            sections={primaryNavigationSections}
            onActivate={activateNavigationItem}
          />
        </div>
        <div className={classNames(styles.primaryFooter, isSidebarCollapsed && styles.primaryFooterCollapsed)}>
          <SidebarUserButton
            active={isSettingsPane}
            presentation={isSidebarCollapsed ? "icon" : "row"}
            theme={theme}
            onThemeChange={onThemeChange}
            locale={locale}
            onLocaleChange={onLocaleChange}
            appVersion={appVersion}
            upgradeStatus={upgradeStatus}
            upgradeBusy={upgradeBusy}
            upgradePhase={upgradePhase}
            upgradeError={upgradeError}
            suppressUpgradeIssue={suppressUpgradeIssue}
            showUpgradeControls={showUpgradeControls}
            onOpenUpgrade={onOpenUpgrade}
            onOpenConfigSettings={onOpenConfigSettings}
            onOpenSettings={onOpenSettings}
            authStatus={authStatus}
            authEnvironment={authEnvironment}
            authBusy={authBusy}
            authLoggingOut={authLoggingOut}
            authPending={authPending}
            authError={authError}
            onLogin={onLogin}
            onLogout={onLogout}
            onAuthEnvironmentChange={onAuthEnvironmentChange}
            t={t}
          />
        </div>
      </aside>
      {hasContextSidebar ? (
        <aside className={styles.mainColumn}>
          <div className={styles.contextHeader}>
            <div className={styles.contextTitleRow}>
              {/* The tabs name the area, so they take the title's place rather
                  than stacking a second heading above the list. */}
              {workspaceTab === WorkspaceTabs.agents ? (
                <div className={styles.contextTabs} role="tablist" aria-label={t("agentAreaTabsLabel")}>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={agentAreaTab === "agents"}
                    className={classNames(styles.contextTab, agentAreaTab === "agents" && styles.contextTabActive)}
                    onClick={() => setAgentAreaTab("agents")}
                  >
                    {t("agentAreaAgents")}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={agentAreaTab === "teams"}
                    className={classNames(styles.contextTab, agentAreaTab === "teams" && styles.contextTabActive)}
                    onClick={() => setAgentAreaTab("teams")}
                  >
                    {t("agentAreaTeams")}
                  </button>
                </div>
              ) : workspaceTab === WorkspaceTabs.messages ? (
                <div
                  className={styles.contextTabs}
                  role="tablist"
                  aria-label={t("conversationAreaTabsLabel")}
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={conversationAreaTab === "dialogs"}
                    className={classNames(
                      styles.contextTab,
                      conversationAreaTab === "dialogs" && styles.contextTabActive,
                    )}
                    onClick={() => setConversationAreaTab("dialogs")}
                  >
                    {t("conversationAreaDialogs")}
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={conversationAreaTab === "collaboration"}
                    className={classNames(
                      styles.contextTab,
                      conversationAreaTab === "collaboration" && styles.contextTabActive,
                    )}
                    onClick={() => setConversationAreaTab("collaboration")}
                  >
                    {t("conversationAreaCollaboration")}
                  </button>
                </div>
              ) : (
                <div className={styles.contextTitleWrap}>
                  <strong className={classNames(styles.contextTitle, "truncate")}>{contextTitle}</strong>
                  {contextBadgeCount !== null ? (
                    <span className={styles.contextBadge}>{contextBadgeCount}</span>
                  ) : null}
                </div>
              )}
              {contextCreateAction ? (
                <button
                  type="button"
                  className={styles.contextAction}
                  aria-label={contextCreateAction.label}
                  data-tooltip={contextCreateAction.label}
                  onClick={contextCreateAction.onClick}
                >
                  <Plus size={16} strokeWidth={2.2} aria-hidden="true" />
                </button>
              ) : null}
            </div>
            <label className={styles.contextSearch}>
              <Search size={20} strokeWidth={1.8} aria-hidden="true" />
              <input
                className={styles.contextSearchInput}
                type="search"
                value={contextQuery}
                placeholder={t("workspaceSearchPlaceholder")}
                aria-label={t("workspaceSearchPlaceholder")}
                onChange={(event) => setContextQuery(event.currentTarget.value)}
              />
            </label>
          </div>
          <nav ref={contextNavRef} className={styles.contextNav} aria-label="Workspace">
            <WorkspaceTabPanels
              contextQuery={contextQuery}
              contextSectionId={activeContextSectionId}
              agentAreaTab={agentAreaTab}
              conversationAreaTab={conversationAreaTab}
              workspaceTab={workspaceTab}
              taskCount={taskCount}
              activeTaskBoardView={activeTaskBoardView}
              taskItems={taskItems}
              teams={teams}
              planningTaskID={planningTaskID}
              startingTaskID={startingTaskID}
              channels={channels}
              directMessages={directMessages}
              threadGroups={threadGroups}
              activePane={activePane}
              activeThreadRootID={activeThreadRootID}
              currentUserID={currentUserID}
              usersById={usersById}
              locale={locale}
              t={t}
              collapsedWorkspaceGroups={collapsedWorkspaceGroups}
              onToggleWorkspaceGroup={onToggleWorkspaceGroup}
              onCreateRoom={onCreateRoom}
              onCreateAgent={onCreateAgent}
              onCreateAgentConversation={onCreateAgentConversation}
              onOpenAgentHome={onOpenAgentHome}
              onDeleteConversation={onDeleteConversation}
              onCreateModelProvider={onCreateModelProvider}
              onCreateNotificationParticipant={onCreateNotificationParticipant}
              onOpenCreateTeam={onOpenCreateTeam}
              onOpenCreateTask={onOpenCreateTask}
              hub={hub}
              onSelectMCPServer={onSelectMCPServer}
              onSelectKnowledgeBase={onSelectKnowledgeBase}
              onSelectHubSkill={onSelectHubSkill}
              onSelectHubTemplate={onSelectHubTemplate}
              onSelectTask={onSelectTask}
              onSelectTaskBoard={onSelectTaskBoard}
              onSelectTaskBoardView={onSelectTaskBoardView}
              onViewTaskDetails={onViewTaskDetails}
              onSelectTeam={onSelectTeam}
              agentsError={agentsError}
              onSelectConversation={onSelectConversation}
              onSelectThread={onSelectThread}
              onPreviewUser={onPreviewUser}
              onSelectHuman={onSelectHuman}
              agentItems={agentItems}
              modelProviders={modelProviders}
              modelProvidersLoaded={modelProvidersLoaded}
              workerAgentItems={workerAgentItems}
              notificationAgentItems={notificationAgentItems}
              onSelectAgent={onSelectAgent}
              onSelectModelProvider={onSelectModelProvider}
              onSelectComputer={onSelectComputer}
              skillUploadOpen={resolvedSkillUploadOpen}
              onSkillUploadOpenChange={setResolvedSkillUploadOpen}
            />
          </nav>
        </aside>
      ) : null}
      <SkillUploadDialog
        open={resolvedSkillUploadOpen}
        onOpenChange={setResolvedSkillUploadOpen}
        onSubmit={(file) => hub?.uploadSkill?.(file)}
        busy={Boolean(hub?.uploadBusy)}
        error={hub?.uploadError || ""}
        installedSkills={resourcesSkills}
        onInstallRemoteSkill={hub?.installRemoteSkill}
        onLoadMoreRemoteSkills={hub?.loadMoreRemoteSkills}
        remoteInstallBusy={hub?.remoteInstallBusy || ""}
        remoteInstallError={hub?.remoteInstallError || ""}
        remoteSkillsHasMore={Boolean(hub?.remoteSkillsHasMore)}
        remoteSkills={hub?.remoteSkills ?? []}
        remoteSkillsLoading={Boolean(hub?.remoteSkillsLoading)}
        remoteSkillsLoadingMore={Boolean(hub?.remoteSkillsLoadingMore)}
        remoteSkillsSearch={hub?.remoteSkillsSearch || ""}
        remoteSkillsError={hub?.remoteSkillsError || ""}
        onRefreshRemoteSkills={hub?.refetchRemoteSkills}
        onRemoteSkillsSearchChange={hub?.setRemoteSkillsSearch}
        onRemoteVisibleChange={hub?.setRemoteSkillsEnabled}
        t={t}
      />
      {hub?.knowledgeBases ? (
        <KnowledgeBaseDiscoveryDialog
          open={knowledgeBaseDiscoveryOpen}
          onOpenChange={setKnowledgeBaseDiscoveryOpen}
          items={hub.knowledgeBases.discoveryItems}
          hasMore={hub.knowledgeBases.discoveryHasMore}
          loading={hub.knowledgeBases.discoveryLoading}
          loadingMore={hub.knowledgeBases.discoveryLoadingMore}
          loadError={hub.knowledgeBases.discoveryLoadError}
          loginRequired={hub.knowledgeBases.loginRequired}
          copyBusyID={hub.knowledgeBases.copyBusyID}
          copyError={hub.knowledgeBases.copyError}
          onAdd={hub.knowledgeBases.requestMCPConfig}
          onLogin={() => {
            setKnowledgeBaseDiscoveryOpen(false);
            onRequireOpenCSGAuthentication?.();
          }}
          onLoadMore={hub.knowledgeBases.discoveryLoadMore}
          onRetry={hub.knowledgeBases.discoveryRefetch}
          onSearchChange={hub.knowledgeBases.setSearch}
          search={hub.knowledgeBases.search}
          t={t}
        />
      ) : null}
    </div>
  );
}

function navigationIcon(Icon: SidebarNavigationIcon) {
  return <Icon size={20} />;
}

function contextSectionIdForPane({
  activePane,
  notificationAgentIds,
  workspaceTab,
  hubResourceType,
}: {
  activePane: WorkspaceSidebarProps["activePane"];
  notificationAgentIds: ReadonlySet<string>;
  workspaceTab: WorkspaceSidebarProps["workspaceTab"];
  hubResourceType?: string;
}): WorkspaceContextSectionId | null {
  if (activePane.type === WorkspacePaneTypes.settings) {
    return null;
  }
  if (activePane.type === WorkspacePaneTypes.task) {
    return WorkspaceContextSectionIds.tasks;
  }
  if (activePane.type === WorkspacePaneTypes.taskBoard) {
    return WorkspaceContextSectionIds.messages;
  }
  if (activePane.type === WorkspacePaneTypes.modelProvider) {
    return WorkspaceContextSectionIds.models;
  }
  if (activePane.type === WorkspacePaneTypes.hub) {
    if (activePane.resourceType === "skill") {
      return WorkspaceContextSectionIds.hubSkills;
    }
    if (activePane.resourceType === "mcp") {
      return WorkspaceContextSectionIds.mcpServers;
    }
    if (activePane.resourceType === "knowledge") {
      return WorkspaceContextSectionIds.knowledgeBases;
    }
    if (activePane.resourceType === "template") {
      return WorkspaceContextSectionIds.hubTemplates;
    }
    if (hubResourceType === "skill") {
      return WorkspaceContextSectionIds.hubSkills;
    }
    if (hubResourceType === "mcp") {
      return WorkspaceContextSectionIds.mcpServers;
    }
    if (hubResourceType === "knowledge") {
      return WorkspaceContextSectionIds.knowledgeBases;
    }
    return null;
  }
  if (activePane.type === WorkspacePaneTypes.agent) {
    return notificationAgentIds.has(activePane.id || "")
      ? WorkspaceContextSectionIds.notifications
      : WorkspaceContextSectionIds.agents;
  }
  if (activePane.type === WorkspacePaneTypes.notifications) {
    return WorkspaceContextSectionIds.notifications;
  }
  if (activePane.type === WorkspacePaneTypes.human) {
    return WorkspaceContextSectionIds.humans;
  }
  if (activePane.type === WorkspacePaneTypes.team) {
    return WorkspaceContextSectionIds.teams;
  }
  if (activePane.type === WorkspacePaneTypes.computer) {
    return WorkspaceContextSectionIds.computers;
  }
  if (workspaceTab === WorkspaceTabs.threads || workspaceTab === WorkspaceTabs.messages) {
    return WorkspaceContextSectionIds.messages;
  }
  return defaultContextSectionIdForTab(workspaceTab);
}

type WorkspaceContextArea = "messages" | "agents" | "tasks" | "resources" | "settings";

/**
 * Collapses a context-column section into the rail area it belongs to. The rail
 * shows five areas; the context column below it is where the individual groups
 * (members, runtime environments, models…) still live.
 */
function contextAreaForSection(sectionId: WorkspaceContextSectionId): WorkspaceContextArea {
  if (
    sectionId === WorkspaceContextSectionIds.agents ||
    sectionId === WorkspaceContextSectionIds.teams ||
    sectionId === WorkspaceContextSectionIds.notifications
  ) {
    return "agents";
  }
  if (
    sectionId === WorkspaceContextSectionIds.hubTemplates ||
    sectionId === WorkspaceContextSectionIds.hubSkills ||
    sectionId === WorkspaceContextSectionIds.knowledgeBases ||
    sectionId === WorkspaceContextSectionIds.mcpServers
  ) {
    return "resources";
  }
  if (sectionId === WorkspaceContextSectionIds.tasks) {
    return "tasks";
  }
  // Members, runtime environments and model providers are configured from
  // Settings; their panes keep the Settings entry lit rather than looking like
  // an orphaned area with nothing selected.
  if (
    sectionId === WorkspaceContextSectionIds.humans ||
    sectionId === WorkspaceContextSectionIds.computers ||
    sectionId === WorkspaceContextSectionIds.models ||
    sectionId === WorkspaceContextSectionIds.settings
  ) {
    return "settings";
  }
  return "messages";
}

function defaultContextSectionIdForTab(workspaceTab: WorkspaceSidebarProps["workspaceTab"]): WorkspaceContextSectionId {
  if (workspaceTab === WorkspaceTabs.agents) {
    return WorkspaceContextSectionIds.agents;
  }
  if (workspaceTab === WorkspaceTabs.hub) {
    return WorkspaceContextSectionIds.hubTemplates;
  }
  if (workspaceTab === WorkspaceTabs.tasks) {
    return WorkspaceContextSectionIds.tasks;
  }
  return WorkspaceContextSectionIds.messages;
}

function contextTitleForSection(sectionId: WorkspaceContextSectionId, fallback: string, t: WorkspaceSidebarProps["t"]) {
  if (sectionId === WorkspaceContextSectionIds.messages) {
    return t("messagesTab");
  }
  if (sectionId === WorkspaceContextSectionIds.agents) {
    return t("agentOverview");
  }
  if (sectionId === WorkspaceContextSectionIds.humans) {
    return t("humanDetailTitle");
  }
  if (sectionId === WorkspaceContextSectionIds.computers) {
    return t("computerOverview");
  }
  if (sectionId === WorkspaceContextSectionIds.notifications) {
    return t("notificationsSection");
  }
  if (sectionId === WorkspaceContextSectionIds.teams) {
    return t("teamsSection");
  }
  if (sectionId === WorkspaceContextSectionIds.hubTemplates) {
    return t("resourcesTemplatesSection");
  }
  if (sectionId === WorkspaceContextSectionIds.mcpServers) {
    return t("resourcesMCPLabel");
  }
  if (sectionId === WorkspaceContextSectionIds.knowledgeBases) {
    return t("resourcesKnowledgeBasesLabel");
  }
  if (sectionId === WorkspaceContextSectionIds.hubSkills) {
    return t("resourcesSkillsLabel");
  }
  if (sectionId === WorkspaceContextSectionIds.models) {
    return t("resourcesModelProvidersSection");
  }
  if (sectionId === WorkspaceContextSectionIds.tasks) {
    return t("tasksOverview");
  }
  return fallback;
}

function contextBadgeCountForSection({
  activeContextSectionId,
  currentUser,
  hub,
  modelProviders,
  notificationAgentItems,
  scheduledTaskCount = 0,
  taskCount,
  teams,
  workerAgentItems,
}: {
  activeContextSectionId: WorkspaceContextSectionId;
  currentUser: unknown;
  hub: WorkspaceSidebarProps["hub"];
  modelProviders: WorkspaceSidebarProps["modelProviders"];
  notificationAgentItems: WorkspaceSidebarProps["notificationAgentItems"];
  scheduledTaskCount?: number;
  taskCount: number;
  teams: WorkspaceSidebarProps["teams"];
  workerAgentItems: WorkspaceSidebarProps["workerAgentItems"];
}): number | null {
  if (activeContextSectionId === WorkspaceContextSectionIds.agents) {
    return workerAgentItems.length;
  }
  if (activeContextSectionId === WorkspaceContextSectionIds.humans) {
    return currentUser ? 1 : 0;
  }
  if (activeContextSectionId === WorkspaceContextSectionIds.computers) {
    return 1;
  }
  if (activeContextSectionId === WorkspaceContextSectionIds.notifications) {
    return notificationAgentItems.length;
  }
  if (activeContextSectionId === WorkspaceContextSectionIds.teams) {
    return teams.length;
  }
  if (activeContextSectionId === WorkspaceContextSectionIds.hubTemplates) {
    return hub?.templates.length ?? 0;
  }
  if (activeContextSectionId === WorkspaceContextSectionIds.mcpServers) {
    return hub?.mcpServers?.length ?? 0;
  }
  if (activeContextSectionId === WorkspaceContextSectionIds.knowledgeBases) {
    return hub?.knowledgeBases?.items.length ?? 0;
  }
  if (activeContextSectionId === WorkspaceContextSectionIds.hubSkills) {
    return hub?.skills.length ?? 0;
  }
  if (activeContextSectionId === WorkspaceContextSectionIds.models) {
    return modelProviders?.providers.length ?? 0;
  }
  if (activeContextSectionId === WorkspaceContextSectionIds.tasks) {
    return taskCount + scheduledTaskCount;
  }
  return null;
}

function contextCreateActionForSection({
  activeTaskBoardView,
  activeContextSectionId,
  hub,
  onCreateNotificationParticipant,
  onCreateModelProvider,
  onOpenCreateTask,
  onOpenCreateScheduledTask,
  openKnowledgeBaseDiscovery,
  setSkillUploadOpen,
  t,
}: Pick<
  WorkspaceSidebarProps,
  | "onCreateModelProvider"
  | "onCreateNotificationParticipant"
  | "onOpenCreateScheduledTask"
  | "onOpenCreateTask"
  | "t"
> & {
  activeTaskBoardView?: "tasks" | "scheduled";
  activeContextSectionId: WorkspaceContextSectionId;
  hub: WorkspaceSidebarProps["hub"];
  openKnowledgeBaseDiscovery: () => void;
  setSkillUploadOpen: (open: boolean) => void;
}) {
  // Both tabs carry their own creation affordance inside the list — a fixed
  // button in the collaboration tab, a per-agent "+" in the conversations tab —
  // so the header must not offer a second entry to the same action.
  if (activeContextSectionId === WorkspaceContextSectionIds.messages) {
    return null;
  }
  // Agents and teams carry their own pinned create buttons inside the tab, so
  // the header must not offer a second entry to the same action.
  if (
    activeContextSectionId === WorkspaceContextSectionIds.agents ||
    activeContextSectionId === WorkspaceContextSectionIds.teams
  ) {
    return null;
  }
  if (activeContextSectionId === WorkspaceContextSectionIds.notifications) {
    return {
      label: t("createNotificationBot"),
      onClick: onCreateNotificationParticipant,
    };
  }

  if (activeContextSectionId === WorkspaceContextSectionIds.tasks) {
    if (activeTaskBoardView === "scheduled" && onOpenCreateScheduledTask) {
      return {
        label: t("scheduledTaskCreate"),
        onClick: onOpenCreateScheduledTask,
      };
    }
    return {
      label: t("taskCreate"),
      onClick: onOpenCreateTask,
    };
  }
  if (activeContextSectionId === WorkspaceContextSectionIds.hubSkills) {
    return {
      label: t("resourcesSkillUpload"),
      onClick: () => setSkillUploadOpen(true),
    };
  }
  if (activeContextSectionId === WorkspaceContextSectionIds.knowledgeBases) {
    return {
      label: t("resourcesKnowledgeBaseDiscoverTitle"),
      onClick: openKnowledgeBaseDiscovery,
    };
  }
  if (activeContextSectionId === WorkspaceContextSectionIds.mcpServers && hub?.openCreateMCPDialog) {
    return {
      label: t("resourcesMCPAdd"),
      onClick: () => hub.openCreateMCPDialog(),
    };
  }
  if (activeContextSectionId === WorkspaceContextSectionIds.models && onCreateModelProvider) {
    return {
      label: t("modelProviderAdd"),
      onClick: onCreateModelProvider,
    };
  }
  return null;
}

function scheduleSectionScroll(getContainer: () => HTMLElement | null, groupId: string) {
  const scroll = () => scrollWorkspaceSection(getContainer(), groupId);
  if (typeof window.requestAnimationFrame === "function") {
    window.requestAnimationFrame(scroll);
    return;
  }
  window.setTimeout(scroll, 0);
}

function scrollWorkspaceSection(container: HTMLElement | null, groupId: string) {
  const groups = container?.querySelectorAll<HTMLElement>("[data-workspace-section]") ?? [];
  const target = Array.from(groups).find((group) => group.dataset.workspaceSection === groupId);
  target?.scrollIntoView({ block: "nearest" });
}
