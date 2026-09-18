import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { useWorkspaceShellController } from "@/hooks/workspace/useWorkspaceShellController";
import { WorkspacePaneTypes, WorkspaceTabs } from "@/models/routing";
import type { TranslateFn } from "@/models/conversations";
import type { WorkspaceTab } from "@/models/routing";
import { HUB_NEW_BADGE_SEEN_STORAGE_KEY } from "@/shared/storage/keys";

const t: TranslateFn = (key) => key;
const selectTasks = vi.fn();
const setIsSidebarCollapsed = vi.fn();
const selectConversationHome = vi.fn();

function ShellHarness() {
  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>(WorkspaceTabs.messages);
  const shell = useWorkspaceShellController({
    activePane: { type: WorkspacePaneTypes.conversation, id: "room-1" },
    collapsedWorkspaceGroups: {},
    isSidebarCollapsed: false,
    locale: "en",
    selectComputer: vi.fn(),
    selectConversationHome,
    selectHub: vi.fn(),
    selectTasks,
    setCollapsedWorkspaceGroups: vi.fn(),
    setIsSidebarCollapsed,
    setWorkspaceTab,
    t,
    theme: "dark",
    workspaceTab,
  });

  return (
    <>
      <div data-testid="workspace-tab">{shell.workspaceTab}</div>
      <div data-testid="hub-new-badge">{String(shell.showHubNewBadge)}</div>
      <button type="button" onClick={() => shell.selectWorkspaceTab(WorkspaceTabs.threads)}>
        Threads
      </button>
      <button type="button" onClick={() => shell.selectWorkspaceTab(WorkspaceTabs.messages)}>
        Messages
      </button>
      <button type="button" onClick={() => shell.selectWorkspaceTab(WorkspaceTabs.tasks)}>
        Tasks
      </button>
    </>
  );
}

describe("useWorkspaceShellController", () => {
  afterEach(() => {
    window.localStorage.clear();
    selectTasks.mockReset();
    setIsSidebarCollapsed.mockReset();
    selectConversationHome.mockReset();
  });

  it("keeps the explicit Threads tab active on room routes", async () => {
    render(<ShellHarness />);

    fireEvent.click(screen.getByRole("button", { name: "Threads" }));

    await waitFor(() => {
      expect(screen.getByTestId("workspace-tab")).toHaveTextContent(WorkspaceTabs.threads);
    });

    fireEvent.click(screen.getByRole("button", { name: "Messages" }));

    await waitFor(() => {
      expect(screen.getByTestId("workspace-tab")).toHaveTextContent(WorkspaceTabs.messages);
    });
  });

  it("opens the conversations home from the conversations entry, even with a room open", async () => {
    // The entry is the way back to the area's home, so it must act while the
    // area is already current — the case the early return used to swallow.
    render(<ShellHarness />);

    fireEvent.click(screen.getByRole("button", { name: "Messages" }));

    expect(selectConversationHome).toHaveBeenCalledTimes(1);
  });

  it("navigates to the tasks pane when requested", async () => {
    render(<ShellHarness />);

    fireEvent.click(screen.getByRole("button", { name: "Tasks" }));

    await waitFor(() => {
      expect(selectTasks).toHaveBeenCalledTimes(1);
    });
  });

  it("navigates from settings when selecting the preserved messages tab", async () => {
    const home = vi.fn();

    function SettingsShellHarness() {
      const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>(WorkspaceTabs.messages);
      const shell = useWorkspaceShellController({
        activePane: { type: WorkspacePaneTypes.settings, id: "" },
        collapsedWorkspaceGroups: {},
        isSidebarCollapsed: false,
        locale: "en",
        selectComputer: vi.fn(),
        selectConversationHome: home,
        selectHub: vi.fn(),
        selectTasks: vi.fn(),
        setCollapsedWorkspaceGroups: vi.fn(),
        setIsSidebarCollapsed: vi.fn(),
        setWorkspaceTab,
        t,
        theme: "dark",
        workspaceTab,
      });

      return (
        <button type="button" onClick={() => shell.selectWorkspaceTab(WorkspaceTabs.messages)}>
          Messages
        </button>
      );
    }

    render(<SettingsShellHarness />);

    fireEvent.click(screen.getByRole("button", { name: "Messages" }));

    await waitFor(() => {
      expect(home).toHaveBeenCalledTimes(1);
    });
  });

  it("keeps the sidebar collapse state when selecting a workspace tab", async () => {
    render(<ShellHarness />);

    fireEvent.click(screen.getByRole("button", { name: "Messages" }));

    expect(setIsSidebarCollapsed).not.toHaveBeenCalled();
  });

  it("marks the hub badge as seen after selecting the hub tab", async () => {
    function HubShellHarness() {
      const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>(WorkspaceTabs.messages);
      const shell = useWorkspaceShellController({
        activePane: { type: WorkspacePaneTypes.conversation, id: "room-1" },
        collapsedWorkspaceGroups: {},
        isSidebarCollapsed: false,
        locale: "en",
        selectComputer: vi.fn(),
        selectConversationHome: vi.fn(),
        selectHub: vi.fn(),
        selectTasks: vi.fn(),
        setCollapsedWorkspaceGroups: vi.fn(),
        setIsSidebarCollapsed: vi.fn(),
        setWorkspaceTab,
        t,
        theme: "dark",
        workspaceTab,
      });

      return (
        <>
          <div data-testid="hub-new-badge">{String(shell.showHubNewBadge)}</div>
          <button type="button" onClick={() => shell.selectWorkspaceTab(WorkspaceTabs.hub)}>
            Hub
          </button>
        </>
      );
    }

    render(<HubShellHarness />);

    expect(screen.getByTestId("hub-new-badge")).toHaveTextContent("true");

    fireEvent.click(screen.getByRole("button", { name: "Hub" }));

    await waitFor(() => {
      expect(screen.getByTestId("hub-new-badge")).toHaveTextContent("false");
    });
    expect(window.localStorage.getItem(HUB_NEW_BADGE_SEEN_STORAGE_KEY)).toBe("seen");
  });
});
