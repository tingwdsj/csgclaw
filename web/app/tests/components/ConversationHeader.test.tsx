import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ConversationHeader } from "@/components/business/ConversationPane/ConversationHeader";
import type { AgentLike } from "@/models/agents";
import type { IMConversation, TranslateFn } from "@/models/conversations";

const labels: Record<string, string> = {
  conversationLabel: "Collaboration task",
  directMessagesSection: "Conversations",
  managerModeCoordinator: "Coordinator",
  managerModeCoordinatorHint: "plans and dispatches",
  managerModeGeneral: "General assistant",
  managerModeGeneralHint: "does the work directly",
  membersTitle: "Members",
};

const t: TranslateFn = (key) => labels[key] ?? key;

const manager: AgentLike = { id: "agent-manager", name: "manager", role: "manager" };

function conversation(extra: Partial<IMConversation> = {}): IMConversation {
  return {
    description: "",
    id: "room-1",
    is_direct: true,
    members: ["u-admin", "user-manager"],
    messages: [],
    title: "manager",
    ...extra,
  } as IMConversation;
}

function renderHeader(logAgent: AgentLike | null, target: IMConversation) {
  render(
    <ConversationHeader
      channelToolsRef={createRef<HTMLDivElement>()}
      conversation={target}
      conversationMembers={[]}
      inviteActionLabel="Invite"
      logAgent={logAgent}
      logModalOpen={false}
      onClearMessages={vi.fn()}
      onDeleteRoom={vi.fn()}
      onInviteAction={vi.fn()}
      onOpenAgentLogs={vi.fn()}
      onPreviewUser={vi.fn()}
      onToggleChannelTools={vi.fn()}
      onToggleMemberList={vi.fn()}
      onToggleToolCalls={vi.fn()}
      selectedMessageCount={0}
      showChannelTools={false}
      showInviteAction={false}
      showToolCalls={false}
      t={t}
    />,
  );
}

describe("ConversationHeader manager mode", () => {
  it("shows the Manager working directly in a one-to-one conversation", () => {
    renderHeader(manager, conversation());

    expect(screen.getByText("General assistant")).toBeInTheDocument();
    expect(screen.queryByText("Coordinator")).not.toBeInTheDocument();
  });

  it("shows the Manager coordinating inside a collaboration task", () => {
    renderHeader(manager, conversation({ id: "room-2", is_direct: false, type: "on_demand" }));

    expect(screen.getByText("Coordinator")).toBeInTheDocument();
    expect(screen.queryByText("General assistant")).not.toBeInTheDocument();
  });

  it("says nothing about a mode for a non-manager agent", () => {
    renderHeader({ id: "agent-worker", name: "worker", role: "worker" }, conversation());

    expect(screen.queryByText("General assistant")).not.toBeInTheDocument();
    expect(screen.queryByText("Coordinator")).not.toBeInTheDocument();
  });
});
