import { createRef } from "react";
import { render, screen } from "@testing-library/react";
import { ManagerHome } from "@/pages/ConversationPage/components/ManagerHome";
import { emptyGitLabConnectorStatus } from "@/models/connectors";

function t(key: string) {
  return (
    {
      composerAddContent: "Add content",
      composerAdd: "Add",
      composerConnectors: "Connectors",
      managerHomeGreeting: "Hi — I'm here.",
      managerHomeHint: "Tell me what you need.",
    }[key] ?? key
  );
}

function renderHome(overrideProps: Partial<React.ComponentProps<typeof ManagerHome>> = {}) {
  return render(
    <ManagerHome
      managerName="CSGClaw Manager"
      authBusyProvider=""
      authStatuses={{}}
      composerDisabled={false}
      composerError=""
      draftSegments={[]}
      draftText=""
      editorRef={createRef<HTMLDivElement>()}
      gitlabConnectorStatus={emptyGitLabConnectorStatus()}
      managerProvider=""
      mentionCandidates={[]}
      mentionIndex={0}
      mentionableUsersByName={new Map()}
      slashCandidates={[]}
      slashIndex={0}
      slashPickerLoading={false}
      slashPickerOpen={false}
      t={t}
      onAddAttachments={vi.fn()}
      onApplyMention={vi.fn()}
      onApplySlashCandidate={vi.fn()}
      onComposerCompositionEnd={vi.fn()}
      onComposerCompositionStart={vi.fn()}
      onComposerKeyDown={vi.fn()}
      onProviderLogin={vi.fn()}
      onSendMessage={vi.fn()}
      onSyncComposer={vi.fn()}
      {...overrideProps}
    />,
  );
}

describe("ManagerHome", () => {
  it("introduces the Manager and invites the first message", () => {
    renderHome();

    expect(screen.getByText("CSGClaw Manager")).toBeInTheDocument();
    expect(screen.getByText("Hi — I'm here.")).toBeInTheDocument();
    expect(screen.getByText("Tell me what you need.")).toBeInTheDocument();
  });

  it("carries the conversation composer itself, not a copy of it", () => {
    // The home's whole promise is that the first message is written with the
    // same controls as every one after it, so these have to be the composer's
    // own: its add menu, its editor, its send action.
    renderHome();

    expect(screen.getByRole("button", { name: "Add content" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Add content" })).toHaveAttribute("aria-haspopup", "dialog");
    expect(screen.getByRole("button", { name: "send" })).toBeInTheDocument();
    expect(screen.getByRole("textbox")).toBeInTheDocument();
  });

  it("reports what the composer reports", () => {
    renderHome({ composerError: "Manager profile incomplete." });

    expect(screen.getByText("Manager profile incomplete.")).toBeInTheDocument();
  });
});
