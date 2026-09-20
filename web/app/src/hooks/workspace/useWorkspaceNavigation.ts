import { useCallback, useEffect } from "react";
import { DefaultWorkspacePaneIds, WorkspacePaneTypes, paneFromLocation, pathForPane } from "@/models/routing";
import type { WorkspacePane } from "@/models/routing";
import { useWorkspaceUiStore } from "./workspaceUiStore";
import type { NavigatePaneOptions, UseWorkspaceNavigationArgs, WorkspaceNavigationController } from "./types";

export function useWorkspaceNavigation({
  location,
  navigate,
  dataReady,
  setActiveConversationId,
  rooms,
}: UseWorkspaceNavigationArgs): WorkspaceNavigationController {
  const setHomeAgentID = useWorkspaceUiStore((state) => state.setHomeAgentID);
  const navigatePane = useCallback(
    (pane: WorkspacePane, roomList = rooms, options: NavigatePaneOptions = {}) => {
      const nextPath = pathForPane(pane, roomList);
      if (!nextPath || location.pathname === nextPath) {
        return;
      }
      navigate(nextPath, { replace: Boolean(options.replace) });
    },
    [location.pathname, navigate, rooms],
  );

  const selectConversation = useCallback(
    (id: string, options: NavigatePaneOptions = {}) => {
      setActiveConversationId(id);
      const next: WorkspacePane = { type: WorkspacePaneTypes.conversation, id };
      navigatePane(next, options.rooms ?? rooms, options);
    },
    [navigatePane, rooms, setActiveConversationId],
  );

  const selectAgent = useCallback(
    (item: { id?: string | null } | null | undefined, options: NavigatePaneOptions = {}) => {
      if (!item?.id) {
        return;
      }
      const next: WorkspacePane = { type: WorkspacePaneTypes.agent, id: item.id };
      navigatePane(next, rooms, options);
    },
    [navigatePane, rooms],
  );

  const selectTeam = useCallback(
    (item: { id?: string | null } | null | undefined, options: NavigatePaneOptions = {}) => {
      if (!item?.id) {
        return;
      }
      const next: WorkspacePane = { type: WorkspacePaneTypes.team, id: item.id };
      navigatePane(next, rooms, options);
    },
    [navigatePane, rooms],
  );

  const selectTeamSection = useCallback(
    (options: NavigatePaneOptions = {}) => {
      const next: WorkspacePane = { type: WorkspacePaneTypes.team, id: "" };
      navigatePane(next, rooms, options);
    },
    [navigatePane, rooms],
  );

  const selectNotificationSection = useCallback(
    (options: NavigatePaneOptions = {}) => {
      const next: WorkspacePane = { type: WorkspacePaneTypes.notifications, id: "" };
      navigatePane(next, rooms, options);
    },
    [navigatePane, rooms],
  );

  const selectModelProvider = useCallback(
    (item: { id?: string | null } | null | undefined, options: NavigatePaneOptions = {}) => {
      if (!item?.id) {
        return;
      }
      const next: WorkspacePane = { type: WorkspacePaneTypes.modelProvider, id: item.id };
      navigatePane(next, rooms, options);
    },
    [navigatePane, rooms],
  );

  const selectHuman = useCallback(
    (item: { id?: string | null } | null | undefined, options: NavigatePaneOptions = {}) => {
      if (!item?.id) {
        return;
      }
      const next: WorkspacePane = { type: WorkspacePaneTypes.human, id: item.id };
      navigatePane(next, rooms, options);
    },
    [navigatePane, rooms],
  );

  const selectComputer = useCallback(
    (options: NavigatePaneOptions = {}) => {
      const next: WorkspacePane = { type: WorkspacePaneTypes.computer, id: DefaultWorkspacePaneIds.computer };
      navigatePane(next, rooms, options);
    },
    [navigatePane, rooms],
  );

  /**
   * The conversations area with nothing open — its home. Clearing the selection
   * is part of it: the pane, not the last room read, decides what is shown.
   */
  const selectConversationHome = useCallback(
    (options: NavigatePaneOptions = {}) => {
      setActiveConversationId("");
      // Going home means the Manager's home. Anything else is opened by asking
      // for it by name, which is what `openAgentHome` does.
      setHomeAgentID("");
      navigatePane({ type: WorkspacePaneTypes.conversation, id: "" }, rooms, options);
    },
    [navigatePane, rooms, setActiveConversationId, setHomeAgentID],
  );

  /**
   * The conversations home, introducing one particular agent rather than the
   * Manager. Sending its first message is what opens the conversation.
   */
  const openAgentHome = useCallback(
    (agentID: string, options: NavigatePaneOptions = {}) => {
      setHomeAgentID(String(agentID || "").trim());
      setActiveConversationId("");
      navigatePane({ type: WorkspacePaneTypes.conversation, id: "" }, rooms, options);
    },
    [navigatePane, rooms, setActiveConversationId, setHomeAgentID],
  );

  const selectHub = useCallback(
    (options: NavigatePaneOptions = {}) => {
      const next: WorkspacePane = { type: WorkspacePaneTypes.hub, id: DefaultWorkspacePaneIds.hub };
      navigatePane(next, rooms, options);
    },
    [navigatePane, rooms],
  );

  const selectSettings = useCallback(
    (options: NavigatePaneOptions = {}) => {
      const next: WorkspacePane = { type: WorkspacePaneTypes.settings, id: "" };
      navigatePane(next, rooms, options);
    },
    [navigatePane, rooms],
  );

  const selectTasks = useCallback(
    (taskID = "", options: NavigatePaneOptions = {}) => {
      const next: WorkspacePane = { type: WorkspacePaneTypes.task, id: taskID };
      navigatePane(next, rooms, options);
    },
    [navigatePane, rooms],
  );

  const selectTaskBoard = useCallback(
    (options: NavigatePaneOptions = {}) => {
      const next: WorkspacePane = { type: WorkspacePaneTypes.taskBoard, id: "" };
      navigatePane(next, rooms, options);
    },
    [navigatePane, rooms],
  );

  useEffect(() => {
    const next = paneFromLocation(location.pathname);
    if (next.type === WorkspacePaneTypes.conversation) {
      setActiveConversationId(next.id || "");
    }
  }, [location.pathname, setActiveConversationId]);

  useEffect(() => {
    if (!dataReady) {
      return;
    }
    const locationPane = paneFromLocation(location.pathname);
    if (!locationPane.id) {
      return;
    }
    const nextPath = pathForPane(locationPane, rooms);
    if (nextPath && location.pathname !== nextPath) {
      navigate(nextPath, { replace: true });
    }
  }, [dataReady, location.pathname, navigate, rooms]);

  return {
    navigatePane,
    selectConversation,
    openAgentHome,
    selectConversationHome,
    selectAgent,
    selectHuman,
    selectModelProvider,
    selectTeam,
    selectTeamSection,
    selectNotificationSection,
    selectComputer,
    selectHub,
    selectSettings,
    selectTasks,
    selectTaskBoard,
  };
}
