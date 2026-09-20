import {
  agentProfileConfig,
  agentModelID,
  formatProviderLabel,
  hasConnectedAgentChannel,
  isAgentIncomplete,
  isAgentAvailable,
  isAgentRestartNeeded,
  isAgentUpgradeNeeded,
  notificationBotMetaLabel,
} from "@/models/agents";
import { providerNameForProviderID } from "@/models/modelProviders";
import {
  formatConversationPreview,
  formatMessagePreviewText,
  formatThreadReplyCount,
  formatSidebarTime,
  hasConnectedHumanChannel,
  isDirectConversation,
  isOnDemandConversation,
  resolveAgentForUser,
  resolveConversationUser,
} from "@/models/conversations";
import { MessagePreviewText } from "@/components/business/MessageContent";
import { ChevronIcon, ComputerIcon, RoomPlusIcon, RoomsIcon } from "@/components/ui/Icons";
import { useState } from "react";
import { MessagesSquare, Plus, Trash2 } from "lucide-react";
import { Button, Tooltip } from "@/components/ui";
import { AgentAvatarContent } from "@/components/business/AgentAvatar";
import { avatarFallbackText } from "@/shared/avatar";
import { localizeRole } from "@/shared/i18n";
import { RoomAvatar, resolveRoomAvatarMembers } from "@/components/business/RoomAvatar";
import { classNames } from "@/shared/lib/classNames";
import { conversationPendingQuestionCount, threadPendingQuestionCount } from "@/models/agentActivity";
import styles from "./WorkspaceRows.module.css";
import type { DragEvent, ReactNode } from "react";
import type { AgentLike } from "@/models/agents";
import type {
  IMConversation,
  IMMessage,
  IMUser,
  LocaleCode,
  ThreadView,
  TranslateFn,
  UsersById,
} from "@/models/conversations";

export type WorkspaceGroupProps = {
  addIcon?: ReactNode;
  addLabel?: string;
  children: ReactNode;
  collapsed: boolean;
  count: number;
  dragOver?: boolean;
  dragging?: boolean;
  id: string;
  onAdd?: () => void;
  onDragEnd?: (event: DragEvent<HTMLElement>) => void;
  onDragLeave?: (event: DragEvent<HTMLElement>) => void;
  onDragOver?: (event: DragEvent<HTMLElement>) => void;
  onDragStart?: (event: DragEvent<HTMLElement>) => void;
  onDrop?: (event: DragEvent<HTMLElement>) => void;
  onToggle: () => void;
  presentation?: "group" | "flat";
  title: string;
};

function WorkspaceAddAction({ icon, label, onAdd }: { icon: ReactNode; label: string; onAdd: () => void }) {
  return (
    <Button
      variant="ghost"
      size="sm"
      iconOnly
      className={styles.addButton}
      draggable={false}
      aria-label={label}
      onDragStart={(event) => event.stopPropagation()}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onAdd();
      }}
    >
      <span className="icon-button-mark" aria-hidden="true">
        {icon}
      </span>
    </Button>
  );
}

export function WorkspaceGroup({
  id,
  title,
  count,
  collapsed,
  dragging = false,
  dragOver = false,
  onToggle,
  onAdd,
  addIcon,
  addLabel,
  onDragEnd,
  onDragLeave,
  onDragOver,
  onDragStart,
  onDrop,
  presentation = "group",
  children,
}: WorkspaceGroupProps) {
  const itemsID = `workspace-group-items-${id || String(title).toLowerCase().replace(/\s+/g, "-")}`;
  const draggable = Boolean(onDragStart);
  const flat = presentation === "flat";
  const itemsCollapsed = flat ? false : collapsed;
  return (
    <section
      className={classNames(
        styles.group,
        flat && styles.flat,
        itemsCollapsed && styles.collapsed,
        draggable && !flat && styles.sortable,
        dragging && styles.dragging,
        dragOver && styles.dragOver,
      )}
      data-workspace-section={id}
      onDragLeave={onDragLeave}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      {flat ? null : (
        <div className={styles.groupHead} draggable={draggable} onDragEnd={onDragEnd} onDragStart={onDragStart}>
          <button
            className={styles.groupToggle}
            type="button"
            aria-expanded={!itemsCollapsed}
            aria-controls={itemsID}
            onClick={onToggle}
          >
            <span className={styles.groupArrow} aria-hidden="true">
              <ChevronIcon />
            </span>
            <span className={styles.groupTitle}>
              <span>{title}</span>
              <small className={styles.countBadge}>{count}</small>
            </span>
          </button>
          <div className={styles.groupActions} data-tooltip={onAdd ? addLabel || title : undefined}>
            {onAdd ? (
              <WorkspaceAddAction icon={addIcon || <RoomPlusIcon />} label={addLabel || title} onAdd={onAdd} />
            ) : null}
          </div>
        </div>
      )}
      {itemsCollapsed ? null : (
        <div id={itemsID} className={styles.groupItems}>
          {children}
        </div>
      )}
    </section>
  );
}

export type WorkspaceComputerRowProps = {
  active: boolean;
  onSelect: () => void;
  subtitle: string;
  title: string;
};

export function WorkspaceComputerRow({ title, active, subtitle, onSelect }: WorkspaceComputerRowProps) {
  return (
    <button className={classNames(styles.row, styles.computerRow, active && styles.active)} onClick={onSelect}>
      <span className={styles.icon}>
        <ComputerIcon />
      </span>
      <span className={styles.main}>
        <span className={classNames(styles.title, "truncate")}>{title}</span>
        <span className={classNames(styles.meta, "truncate")}>{subtitle}</span>
      </span>
      <span className={classNames(styles.statusDot, styles.online)} aria-hidden="true"></span>
    </button>
  );
}

export type WorkspaceHumanRowProps = {
  active: boolean;
  onPreview?: (user: IMUser, anchor: HTMLElement) => void;
  onSelect: (user: IMUser) => void;
  t: TranslateFn;
  user: IMUser;
};

export function WorkspaceHumanRow({ user, active, t, onPreview, onSelect }: WorkspaceHumanRowProps) {
  const displayName = user.name || user.id;
  const role = localizeRole(user.role || "admin", t);
  const feishuConnected = hasConnectedHumanChannel(user, "feishu");

  return (
    <button className={classNames(styles.row, styles.humanRow, active && styles.active)} onClick={() => onSelect(user)}>
      <span
        className={classNames(styles.icon, styles.avatarIcon, styles.clickableIcon)}
        role="button"
        tabIndex={0}
        aria-label={`${t("profilePreview")} ${displayName}`}
        onClick={(event) => {
          event.stopPropagation();
          onPreview?.(user, event.currentTarget);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            event.stopPropagation();
            onPreview?.(user, event.currentTarget);
          }
        }}
      >
        <AgentAvatarContent avatar={user.avatar} fallback={avatarFallbackText(user.avatar, displayName, user.id)} />
      </span>
      <span className={styles.main}>
        <span className={classNames(styles.title, "truncate")}>{displayName}</span>
        <span className={classNames(styles.meta, "truncate")}>
          {user.id} · {role}
        </span>
      </span>
      <span className={styles.badges}>
        {feishuConnected ? (
          <Tooltip content={t("feishuConnected")}>
            <span
              className={classNames(styles.channelBadge, styles.feishuChannelBadge)}
              aria-label={t("feishuConnected")}
            >
              <img src="icons/feishu.png" alt="" />
            </span>
          </Tooltip>
        ) : null}
      </span>
    </button>
  );
}

export type WorkspaceAgentRowProps = {
  active: boolean;
  item: AgentLike;
  notification?: boolean;
  onSelect: (item: AgentLike) => void;
  t: TranslateFn;
};

export function WorkspaceAgentRow({ item, active, t, onSelect, notification = false }: WorkspaceAgentRowProps) {
  const incomplete = isAgentIncomplete(item);
  const restartNeeded = isAgentRestartNeeded(item);
  const upgradeNeeded = isAgentUpgradeNeeded(item);
  const running = isAgentAvailable(item);
  const feishuConnected = hasConnectedAgentChannel(item, "feishu");
  const profile = agentProfileConfig(item);
  const provider = item.provider || profile?.provider || providerNameForProviderID(profile?.model_provider_id || "");
  const meta = notification
    ? notificationBotMetaLabel(item, t)
    : `${formatProviderLabel(provider)} · ${agentModelID(item)}`;
  return (
    <button
      className={classNames(styles.row, styles.agentRow, active && styles.active, incomplete && styles.warn)}
      onClick={() => onSelect(item)}
    >
      <span className={styles.icon} aria-hidden="true">
        <AgentAvatarContent avatar={item.avatar} fallback={avatarFallbackText(item.avatar, item.name, item.id)} />
      </span>
      <span className={styles.main}>
        <span className={styles.titleLine}>
          <span className={classNames(styles.title, "truncate")}>{item.name}</span>
          <span className={classNames(styles.statusDot, running && styles.online)} aria-hidden="true"></span>
        </span>
        <span className={classNames(styles.meta, "truncate")}>{meta}</span>
      </span>
      <span className={styles.badges}>
        {notification ? (
          <span className={classNames(styles.miniBadge, styles.miniBadgeType)}>{t("agentTypeNotification")}</span>
        ) : null}
        {feishuConnected ? (
          <Tooltip content={t("feishuConnected")}>
            <span
              className={classNames(styles.channelBadge, styles.feishuChannelBadge)}
              aria-label={t("feishuConnected")}
            >
              <img src="icons/feishu.png" alt="" />
            </span>
          </Tooltip>
        ) : null}
        {incomplete ? (
          <span className={classNames(styles.miniBadge, styles.miniBadgeWarn)}>{t("profileIncompleteBadge")}</span>
        ) : null}
        {upgradeNeeded ? (
          <span className={classNames(styles.miniBadge, styles.miniBadgeWarn)}>{t("profileUpgradeRequired")}</span>
        ) : null}
        {restartNeeded ? (
          <span className={classNames(styles.miniBadge, styles.miniBadgeWarn)}>{t("profileRestartRequired")}</span>
        ) : null}
      </span>
    </button>
  );
}

export function WorkspaceConversationRow({
  agents = [],
  conversation,
  active,
  currentUserID,
  usersById,
  locale,
  taskProgress,
  threadCount = 0,
  t,
  onSelect,
}: {
  active: boolean;
  agents?: AgentLike[];
  conversation: IMConversation;
  currentUserID: string;
  locale: LocaleCode;
  onSelect: (id: string) => void;
  /** Completed / total subtasks of a collaboration task, when it has any. */
  taskProgress?: { done: number; total: number };
  /** Number of discussion threads on this conversation, marked on the row so
   * threads stay a property of a conversation rather than a list of their own. */
  threadCount?: number;
  t: TranslateFn;
  usersById: UsersById;
}) {
  const lastMessage = conversation.messages[conversation.messages.length - 1];
  const isDirect = isDirectConversation(conversation);
  const onDemand = !isDirect && isOnDemandConversation(conversation);
  const displayUser = isDirect ? resolveConversationUser(conversation, currentUserID, usersById) : null;
  const directAgent = isDirect && displayUser ? resolveAgentForUser(agents, displayUser) : null;
  const directAgentRunning = isAgentAvailable(directAgent);
  const directAvatar = displayUser?.avatar || directAgent?.avatar || "";
  const directAvatarFallback = directAgent
    ? avatarFallbackText(displayUser?.avatar || directAgent.avatar, directAgent.name, directAgent.id)
    : avatarFallbackText(displayUser?.avatar, displayUser?.name, displayUser?.id);
  const title = isDirect && displayUser ? displayUser.name : conversation.title;
  const roomAvatarMembers = resolveRoomAvatarMembers(conversation, usersById, currentUserID);
  const questionCount = conversationPendingQuestionCount(conversation);
  const preview = isDirect
    ? ""
    : formatConversationPreview(lastMessage, conversation, currentUserID, usersById, locale, t);
  return (
    <button
      className={classNames(
        styles.row,
        styles.conversationRow,
        isDirect && styles.directConversationRow,
        active && styles.active,
      )}
      onClick={() => onSelect(conversation.id)}
    >
      <span className={classNames(styles.icon, isDirect && styles.avatarIcon)} aria-hidden="true">
        {isDirect && displayUser ? (
          <AgentAvatarContent avatar={directAvatar} fallback={directAvatarFallback} />
        ) : (
          <RoomAvatar members={roomAvatarMembers} count={conversation.members.length} />
        )}
      </span>
      <span className={styles.main}>
        <span className={styles.titleLine}>
          <span className={classNames(styles.title, "truncate")}>{title}</span>
          {questionCount > 0 ? (
            <span
              className={styles.pendingQuestionBadge}
              aria-label={t("questionPendingCount", { count: questionCount })}
            >
              ? {questionCount}
            </span>
          ) : null}
          {directAgent ? (
            <span
              className={classNames(styles.statusDot, directAgentRunning && styles.online)}
              aria-hidden="true"
            ></span>
          ) : null}
        </span>
        {isDirect ? null : (
          <span className={classNames(styles.meta, "truncate")}>
            <MessagePreviewText content={preview} />
          </span>
        )}
      </span>
      <span className={styles.conversationTail}>
        {threadCount > 0 ? (
          <Tooltip content={t("conversationThreadCount", { count: threadCount })}>
            <span className={styles.conversationThreadBadge} aria-label={t("threadsTab")}>
              <MessagesSquare size={13} strokeWidth={2} aria-hidden="true" />
              {threadCount}
            </span>
          </Tooltip>
        ) : null}
        {taskProgress && taskProgress.total > 0 ? (
          <Tooltip
            content={t("roomTaskProgressBadge", {
              done: taskProgress.done,
              total: taskProgress.total,
            })}
          >
            <span className={styles.roomTaskProgress}>
              {taskProgress.done}/{taskProgress.total}
            </span>
          </Tooltip>
        ) : null}
        {isDirect ? null : (
          <span className={classNames(styles.roomModeBadge, onDemand && styles.roomModeBadgeOnDemand)}>
            {t(onDemand ? "onDemandCollaborationTag" : "freeCollaborationTag")}
          </span>
        )}
        <span className={styles.time}>{formatSidebarTime(lastMessage?.created_at, locale, t)}</span>
      </span>
    </button>
  );
}

export type WorkspaceSessionRowProps = {
  active: boolean;
  conversation: IMConversation;
  currentUserID: string;
  deleting?: boolean;
  locale: LocaleCode;
  onDelete?: (conversation: IMConversation) => void;
  onSelect: (id: string) => void;
  t: TranslateFn;
  threadCount: number;
  usersById: UsersById;
};

/**
 * One conversation inside an agent's group. It is a single compact line — the
 * agent's avatar and name are already the group header — carrying what actually
 * tells sessions apart: the last thing said, any threads, and when.
 *
 * The delete action is a sibling button rather than a child, because a button
 * cannot contain another button.
 */
export function WorkspaceSessionRow({
  active,
  conversation,
  currentUserID,
  deleting = false,
  locale,
  onDelete,
  onSelect,
  t,
  threadCount,
  usersById,
}: WorkspaceSessionRowProps) {
  const lastMessage = conversation.messages[conversation.messages.length - 1];
  const preview = formatConversationPreview(lastMessage, conversation, currentUserID, usersById, locale, t);
  const label = preview || t("conversationEmptyPreview");
  return (
    <div className={classNames(styles.sessionRow, active && styles.active)}>
      <button type="button" className={styles.sessionMain} onClick={() => onSelect(conversation.id)}>
        <span className={classNames(styles.sessionLabel, "truncate")}>{label}</span>
      </button>
      {threadCount > 0 ? (
        <Tooltip content={t("conversationThreadCount", { count: threadCount })}>
          <span className={styles.conversationThreadBadge} aria-label={t("threadsTab")}>
            <MessagesSquare size={13} strokeWidth={2} aria-hidden="true" />
            {threadCount}
          </span>
        </Tooltip>
      ) : null}
      <span className={styles.sessionTime}>{formatSidebarTime(lastMessage?.created_at, locale, t)}</span>
      {onDelete ? (
        <Tooltip content={t("deleteConversation")}>
          <button
            type="button"
            className={styles.sessionDelete}
            aria-label={t("deleteConversation")}
            disabled={deleting}
            onClick={() => onDelete(conversation)}
          >
            <Trash2 size={14} strokeWidth={2} aria-hidden="true" />
          </button>
        </Tooltip>
      ) : null}
    </div>
  );
}

export type WorkspaceCollaborationRowProps = {
  active: boolean;
  conversation: IMConversation;
  currentUserID: string;
  locale: LocaleCode;
  onDelete: () => void;
  onSelect: (id: string) => void;
  taskProgress?: { done: number; total: number };
  t: TranslateFn;
  taskCount: number;
  usersById: UsersById;
};

/**
 * One collaboration task in the list. It mirrors the conversation rows — same
 * height, same hover-revealed delete — but keeps its own avatar, because unlike
 * a conversation it has no agent header above it to carry that.
 */
export function WorkspaceCollaborationRow({
  active,
  conversation,
  currentUserID,
  locale,
  onDelete,
  onSelect,
  taskProgress,
  t,
  taskCount,
  usersById,
}: WorkspaceCollaborationRowProps) {
  const lastMessage = conversation.messages[conversation.messages.length - 1];
  const roomAvatarMembers = resolveRoomAvatarMembers(conversation, usersById, currentUserID);
  const title = conversation.title || conversation.id;
  return (
    <div className={classNames(styles.row, styles.collaborationRow, active && styles.active)}>
      <button type="button" className={styles.collaborationMain} onClick={() => onSelect(conversation.id)}>
        <span className={classNames(styles.icon, styles.avatarIcon)} aria-hidden="true">
          <RoomAvatar members={roomAvatarMembers} count={conversation.members.length} />
        </span>
        <span className={classNames(styles.title, "truncate")}>{title}</span>
      </button>
      <span className={styles.collaborationTail}>
        {taskCount > 0 && taskProgress ? (
          <Tooltip content={t("roomTaskProgressBadge", { done: taskProgress.done, total: taskProgress.total })}>
            <span className={styles.roomTaskProgress}>
              {taskProgress.done}/{taskProgress.total}
            </span>
          </Tooltip>
        ) : null}
        <span className={styles.time}>{formatSidebarTime(lastMessage?.created_at, locale, t)}</span>
        <Tooltip content={t("deleteRoom")}>
          <button
            type="button"
            className={styles.sessionDelete}
            aria-label={t("deleteRoom")}
            onClick={onDelete}
          >
            <Trash2 size={14} strokeWidth={2} aria-hidden="true" />
          </button>
        </Tooltip>
      </span>
    </div>
  );
}

export type WorkspaceAgentConversationsRowProps = {
  activeConversationID: string;
  agent: AgentLike | null;
  agentID: string;
  /** Shown when the member could not be resolved to an agent, so the row never
   * falls back to an internal key. */
  displayName?: string;
  /** Channel user id a new conversation is created for. */
  channelUserID: string;
  conversations: IMConversation[];
  currentUserID: string;
  expanded: boolean;
  locale: LocaleCode;
  /** Resolves once the conversation exists; the button stays disabled until
   * then so a double click cannot open two conversations. */
  /** Channel user id a new conversation is created for. */
  onCreateConversation?: (channelUserID: string) => Promise<unknown> | void;
  /** Opens the conversations home introducing this agent. */
  onOpenAgentHome?: (channelUserID: string) => void;
  deletingConversationID?: string;
  onDeleteConversation?: (conversation: IMConversation) => void;
  onSelectConversation: (id: string) => void;
  onToggle: () => void;
  threadCounts: ReadonlyMap<string, number>;
  t: TranslateFn;
  usersById: UsersById;
};

/**
 * One agent in the conversations area: a header that expands to that agent's
 * conversations, plus the action to start another one. The header and the
 * action are sibling buttons because a button cannot contain another button.
 */
export function WorkspaceAgentConversationsRow({
  activeConversationID,
  agent,
  agentID,
  channelUserID,
  displayName: displayNameProp,
  conversations,
  currentUserID,
  expanded,
  locale,
  onCreateConversation,
  onOpenAgentHome,
  deletingConversationID = "",
  onDeleteConversation,
  onSelectConversation,
  onToggle,
  threadCounts,
  t,
  usersById,
}: WorkspaceAgentConversationsRowProps) {
  const displayName = displayNameProp || agent?.name || agentID;
  const agentRunning = isAgentAvailable(agent);
  const [creating, setCreating] = useState(false);
  // Which agent you are in is already said by the session row below, so this
  // header only carries the highlight when that row is hidden: a collapsed
  // group would otherwise show the open conversation nowhere at all.
  const headerActive = !expanded && conversations.some((conversation) => conversation.id === activeConversationID);
  return (
    <div className={styles.agentConversationGroup}>
      <div className={classNames(styles.row, styles.agentConversationHeader, headerActive && styles.active)}>
        {/* Two jobs, two buttons: the chevron still opens the list of sessions
            with this agent, while the agent itself — its face and its name — is
            what you press to start talking to it. */}
        <button
          type="button"
          className={styles.agentConversationToggle}
          aria-expanded={expanded}
          aria-label={t("conversationToggleAgentSessions", { name: displayName })}
          onClick={onToggle}
        >
          <span className={classNames(styles.chevron, expanded && styles.chevronOpen)} aria-hidden="true">
            <ChevronIcon />
          </span>
        </button>
        <button
          type="button"
          className={styles.agentConversationIdentity}
          aria-label={t("conversationTalkToAgent", { name: displayName })}
          aria-expanded={expanded}
          onClick={() => {
            // Both, not either: the sessions are what you came to the sidebar
            // for, and the panel alongside is the agent you want to talk to.
            // The chevron beside this stays for folding the list without
            // moving the conversation out from under you.
            onOpenAgentHome?.(channelUserID);
            onToggle();
          }}
        >
          <span className={classNames(styles.icon, styles.avatarIcon)} aria-hidden="true">
            <AgentAvatarContent
              avatar={agent?.avatar}
              fallback={avatarFallbackText(agent?.avatar, displayName, agentID)}
            />
          </span>
          <span className={styles.main}>
            <span className={styles.titleLine}>
              <span className={classNames(styles.title, "truncate")}>{displayName}</span>
              <span
                className={classNames(styles.statusDot, agentRunning && styles.online)}
                aria-hidden="true"
              ></span>
            </span>
          </span>
          {/* A count of one is noise — the single nested row already says so. */}
          {conversations.length > 1 ? (
            <span className={styles.rowCount}>{conversations.length}</span>
          ) : null}
        </button>
        {onCreateConversation ? (
          <Tooltip content={t("conversationCreateForAgent")}>
            <button
              type="button"
              className={styles.agentConversationCreate}
              aria-label={t("conversationCreateForAgent")}
              disabled={creating}
              onClick={() => {
                const pending = onCreateConversation(channelUserID);
                if (!pending || typeof (pending as Promise<unknown>).then !== "function") {
                  return;
                }
                setCreating(true);
                void (pending as Promise<unknown>).finally(() => setCreating(false));
              }}
            >
              <Plus size={15} strokeWidth={2.2} aria-hidden="true" />
            </button>
          </Tooltip>
        ) : null}
      </div>
      {expanded
        ? conversations.length
          ? conversations.map((conversation) => (
              <WorkspaceSessionRow
                key={conversation.id}
                active={activeConversationID === conversation.id}
                conversation={conversation}
                currentUserID={currentUserID}
                deleting={deletingConversationID === conversation.id}
                locale={locale}
                onDelete={onDeleteConversation}
                onSelect={onSelectConversation}
                t={t}
                threadCount={threadCounts.get(conversation.id) ?? 0}
                usersById={usersById}
              />
            ))
          : (
              <div className={styles.sessionEmpty}>
                <span>{t("conversationGroupEmpty")}</span>
                <span>{t("conversationGroupEmptyHint")}</span>
              </div>
            )
        : null}
    </div>
  );
}

export type WorkspaceThreadRowProps = {
  active: boolean;
  conversation: IMConversation;
  locale: LocaleCode;
  onSelect: (conversationID: string, message: IMMessage) => void | Promise<void>;
  t: TranslateFn;
  thread: ThreadView;
};

export function WorkspaceThreadRow({ conversation, thread, active, locale, t, onSelect }: WorkspaceThreadRowProps) {
  const root = thread?.root;
  const rootID = thread?.summary?.root_id || root?.id;
  if (!root || !rootID) {
    return null;
  }
  const latestReply = thread?.summary?.latest_reply;
  const title = formatMessagePreviewText(thread?.summary?.context_summary?.root_excerpt || root.content);
  const latestReplyText = latestReply ? formatMessagePreviewText(latestReply.content) : "";
  const meta = latestReply ? null : formatThreadReplyCount(thread?.summary?.reply_count, t);
  const updatedAt = latestReply?.created_at || root.created_at;
  const questionCount = threadPendingQuestionCount(thread);

  return (
    <Tooltip content={title}>
      <button
        className={classNames(styles.row, styles.threadRow, active && styles.active)}
        onClick={() => onSelect(conversation.id, root)}
      >
        <span className={styles.icon}>
          <RoomsIcon />
        </span>
        <span className={styles.main}>
          <Tooltip content={title}>
            <span className={classNames(styles.title, "truncate")}>
              <MessagePreviewText content={title} />
            </span>
          </Tooltip>
          {questionCount > 0 ? (
            <span
              className={styles.pendingQuestionBadge}
              aria-label={t("questionPendingCount", { count: questionCount })}
            >
              ? {questionCount}
            </span>
          ) : null}
          <span className={classNames(styles.meta, "truncate")}>
            {latestReply ? (
              <>
                <span>{`${t("latestThreadReply")}: `}</span>
                <MessagePreviewText content={latestReplyText} />
              </>
            ) : (
              meta
            )}
          </span>
        </span>
        <span className={styles.time}>{formatSidebarTime(updatedAt, locale, t)}</span>
      </button>
    </Tooltip>
  );
}
