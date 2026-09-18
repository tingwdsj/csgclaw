import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { CreateRoomModal } from "@/pages/WorkspacePage/components/WorkspaceModals/CreateRoomModal";
import type { CreateRoomModalProps } from "@/pages/WorkspacePage/components/WorkspaceModals/CreateRoomModal";

const candidates = [
  { id: "user-admin", name: "admin" },
  { id: "user-qa", name: "qa" },
];

const team = {
  id: "team-1",
  title: "Release",
  lead_agent_id: "agent-manager",
  member_agent_ids: ["user-qa"],
  status: "active",
  created_at: "",
  updated_at: "",
};

function renderModal(overrides: Partial<CreateRoomModalProps> = {}) {
  const props: CreateRoomModalProps = {
    t: (key: string, params?: Record<string, string | number>) =>
      params ? `${key}:${Object.values(params).join(",")}` : key,
    candidates,
    lockedRoomMemberIDs: [],
    roomMemberIDs: [],
    roomTitle: "Build",
    roomDescription: "",
    onRoomTitleChange: vi.fn(),
    onRoomDescriptionChange: vi.fn(),
    onRoomMemberIDsChange: vi.fn(),
    onClose: vi.fn(),
    onCreate: vi.fn(),
    roomType: "on_demand",
    managerAvailable: true,
    onRoomTypeChange: vi.fn(),
    teams: [],
    selectedTeamID: "",
    onSelectedTeamChange: vi.fn(),
    ...overrides,
  };
  render(<CreateRoomModal {...props} />);
  return props;
}

describe("collaboration room creation", () => {
  it("explains the mode and prevents creation without a manager", async () => {
    const props = renderModal({ managerAvailable: false });

    expect(screen.getByText("collaborationManagerRequired")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "create" })).toBeDisabled();
    await userEvent.setup().click(screen.getByRole("radio", { name: /freeCollaboration/ }));
    expect(props.onRoomTypeChange).toHaveBeenCalledWith("free");
    expect(props.onCreate).not.toHaveBeenCalled();
  });

  it("offers the teams to staff the room from", async () => {
    const props = renderModal({ teams: [team] });

    expect(screen.getByRole("radio", { name: "initialMembersTeamNone" })).toBeInTheDocument();
    await userEvent.setup().click(screen.getByRole("radio", { name: "Release" }));

    expect(props.onSelectedTeamChange).toHaveBeenCalledWith("team-1");
  });

  it("rules out picking agents one by one while a team is chosen", () => {
    // The two are the same decision made two ways; the list greys out under a
    // chosen team rather than fighting it.
    renderModal({
      teams: [team],
      selectedTeamID: "team-1",
      roomMemberIDs: ["user-qa"],
      lockedRoomMemberIDs: ["user-admin"],
    });

    expect(screen.getByRole("radio", { name: "Release" })).toHaveAttribute("aria-checked", "true");
    // Rows come in order: the all-members row, then the candidates.
    const [allMembers, admin, qa] = screen.getAllByRole("checkbox");
    expect(allMembers).toBeDisabled();
    expect(admin).toBeDisabled();
    expect(qa).toBeDisabled();
    expect(qa).toBeChecked();
    expect(screen.getByText(/initialMembersTeamLocked:Release/)).toBeInTheDocument();
  });

  it("leaves the agent list alone when no team is chosen", () => {
    renderModal({ teams: [team] });

    const [allMembers, , qa] = screen.getAllByRole("checkbox");
    expect(allMembers).toBeEnabled();
    expect(qa).toBeEnabled();
  });
});
