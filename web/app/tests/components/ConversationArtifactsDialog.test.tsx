import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { fetchAgentWorkspace, fetchAgentWorkspaceFile } from "@/api/agents";
import type { TranslateFn } from "@/models/conversations";
import type { WorkspaceEntry } from "@/models/workspace";
import { ConversationArtifactsDialog } from "@/pages/ConversationPage/components/ConversationArtifactsDialog/ConversationArtifactsDialog";
import type { ConversationActivityAgent } from "@/pages/ConversationPage/components/ConversationActivityPanel/conversationActivity";

vi.mock("@/api/agents", () => ({
  fetchAgentWorkspace: vi.fn(),
  fetchAgentWorkspaceFile: vi.fn(),
}));

const labels: Record<string, string> = {
  close: "Close",
  conversationArtifactsCount: "{count} files",
  conversationArtifactsEmptyAll: "There are no files in this workspace yet.",
  conversationArtifactsEmptyRecent: "Nothing produced in this session yet.",
  conversationArtifactsFileFailed: "Could not load this file.",
  conversationArtifactsList: "Output files",
  conversationArtifactsLoadFailed: "Could not load the output.",
  conversationArtifactsOpen: "Output",
  conversationArtifactsScopeAll: "Whole workspace",
  conversationArtifactsScopeLabel: "Show",
  conversationArtifactsScopeRecent: "This session",
  conversationArtifactsTitle: "Output",
  resourcesWorkspaceBinary: "binary",
  resourcesWorkspaceEmptyFile: "empty",
  resourcesWorkspaceFileLoading: "Loading…",
  resourcesWorkspacePreviewHint: "Pick a file",
  resourcesWorkspacePreviewTitle: "Nothing selected",
  workspacePreviewCodeTab: "Code",
  workspacePreviewPreviewTab: "Preview",
  workspacePreviewTruncated: "truncated",
  workspacePreviewViewMode: "View",
};

const t: TranslateFn = (key, params) => {
  const value = labels[key] ?? key;
  return params ? Object.entries(params).reduce((acc, [k, v]) => acc.replace(`{${k}}`, String(v)), value) : value;
};

const manager: ConversationActivityAgent = { id: "agent-manager", identities: ["manager"], name: "Manager" };

function file(path: string, modifiedAt: number): WorkspaceEntry {
  return { modified_at: modifiedAt, name: path.split("/").pop(), path, size: 12, type: "file" };
}

function renderDialog(props: Partial<Parameters<typeof ConversationArtifactsDialog>[0]> = {}) {
  return render(
    <ConversationArtifactsDialog
      agents={[manager]}
      conversationStartedAt={1_000}
      locale="en"
      open
      t={t}
      onOpenChange={() => {}}
      {...props}
    />,
  );
}

describe("ConversationArtifactsDialog", () => {
  beforeEach(() => {
    vi.mocked(fetchAgentWorkspace).mockReset();
    vi.mocked(fetchAgentWorkspaceFile).mockReset();
    vi.mocked(fetchAgentWorkspaceFile).mockResolvedValue({ content: "body", path: "report.md" });
  });

  it("opens on what this session produced, not the whole workspace", async () => {
    vi.mocked(fetchAgentWorkspace).mockResolvedValue({
      entries: [file("old.md", 900), file("fresh.md", 1_500)],
    });

    renderDialog();

    expect(await screen.findByText("fresh.md")).toBeInTheDocument();
    // The pre-existing file is reachable, just not under "this session".
    expect(screen.queryByText("old.md")).not.toBeInTheDocument();
    expect(screen.getByText("1 files")).toBeInTheDocument();
  });

  it("shows the whole workspace once the scope is switched", async () => {
    vi.mocked(fetchAgentWorkspace).mockResolvedValue({
      entries: [file("old.md", 900), file("fresh.md", 1_500)],
    });

    renderDialog();
    await screen.findByText("fresh.md");
    await userEvent.click(screen.getByRole("button", { name: "Whole workspace" }));

    expect(screen.getByText("old.md")).toBeInTheDocument();
    expect(screen.getByText("fresh.md")).toBeInTheDocument();
    expect(screen.getByText("2 files")).toBeInTheDocument();
  });

  it("says the session produced nothing rather than showing history", async () => {
    vi.mocked(fetchAgentWorkspace).mockResolvedValue({ entries: [file("old.md", 900)] });

    renderDialog();

    expect(await screen.findByText("Nothing produced in this session yet.")).toBeInTheDocument();
    expect(screen.queryByText("old.md")).not.toBeInTheDocument();
  });

  it("treats a conversation with no messages as having produced nothing", async () => {
    // A brand-new room must not present the workspace's whole history as this
    // session's output.
    vi.mocked(fetchAgentWorkspace).mockResolvedValue({ entries: [file("old.md", 900)] });

    renderDialog({ conversationStartedAt: null });

    expect(await screen.findByText("Nothing produced in this session yet.")).toBeInTheDocument();
  });

  it("loads a file's contents when it is picked", async () => {
    vi.mocked(fetchAgentWorkspace).mockResolvedValue({ entries: [file("fresh.md", 1_500)] });

    renderDialog();
    await userEvent.click(await screen.findByText("fresh.md"));

    await waitFor(() => expect(fetchAgentWorkspaceFile).toHaveBeenCalledWith("agent-manager", "fresh.md"));
  });

  it("surfaces a listing failure instead of an empty workspace", async () => {
    // `localizeAPIError` prefers the error's own message over the generic
    // fallback, because that is the only part with diagnostic value.
    vi.mocked(fetchAgentWorkspace).mockRejectedValue(new Error("network unreachable"));

    renderDialog();

    expect(await screen.findByText("network unreachable")).toBeInTheDocument();
    // The distinction matters: an empty workspace and a failed load must not
    // look the same.
    expect(screen.queryByText("Nothing produced in this session yet.")).not.toBeInTheDocument();
  });

  it("asks for each agent's workspace when a room has several", async () => {
    const worker: ConversationActivityAgent = { id: "agent-worker", identities: ["worker"], name: "Worker" };
    vi.mocked(fetchAgentWorkspace).mockResolvedValue({ entries: [file("fresh.md", 1_500)] });

    renderDialog({ agents: [manager, worker] });

    await waitFor(() => expect(fetchAgentWorkspace).toHaveBeenCalledTimes(2));
    expect(fetchAgentWorkspace).toHaveBeenCalledWith("agent-manager");
    expect(fetchAgentWorkspace).toHaveBeenCalledWith("agent-worker");
    // Two agents means the list needs names to tell them apart.
    expect(await screen.findByText("Manager")).toBeInTheDocument();
    expect(screen.getByText("Worker")).toBeInTheDocument();
  });
});
