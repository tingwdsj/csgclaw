import { useEffect, useMemo, useState } from "react";
import { fetchAgentWorkspace, fetchAgentWorkspaceFile } from "@/api/agents";
import { errorMessage } from "@/api/client";
import { WorkspaceFilePreview, WorkspaceFileTree } from "@/components/business/WorkspaceFileTree";
import { Button, DialogContent, DialogRoot, DialogTitle } from "@/components/ui";
import { artifactAgeLabel, recentArtifactEntries } from "@/models/conversationArtifacts";
import type { TranslateFn } from "@/models/conversations";
import { classNames } from "@/shared/lib/classNames";
import type { WorkspaceEntry, WorkspaceFile } from "@/models/workspace";
import { localizeAPIError } from "@/shared/i18n";
import type { ConversationActivityAgent } from "@/pages/ConversationPage/components/ConversationActivityPanel/conversationActivity";
import "./ConversationArtifactsDialog.css";

export type ConversationArtifactsScope = "recent" | "all";

export type ConversationArtifactsDialogProps = {
  /** Agents taking part in this conversation; only they have a workspace. */
  agents: readonly ConversationActivityAgent[];
  /**
   * Unix seconds the conversation began — the boundary for "this session".
   * Null when the conversation has no messages yet.
   */
  conversationStartedAt: number | null;
  locale: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  t: TranslateFn;
};

/**
 * What the conversation produced, without leaving the conversation.
 *
 * Output lands in an agent's workspace, which used to be reachable only from
 * the agent's own page — so finishing a piece of work meant navigating away
 * from the thread that produced it. This shows the same files where the work
 * happened, defaulting to what changed since the conversation started so the
 * answer to "what did it just make" is the first thing on screen.
 */
export function ConversationArtifactsDialog({
  agents,
  conversationStartedAt,
  locale,
  open,
  onOpenChange,
  t,
}: ConversationArtifactsDialogProps) {
  const [scope, setScope] = useState<ConversationArtifactsScope>("recent");
  const [listings, setListings] = useState<Record<string, WorkspaceEntry[]>>({});
  const [listingsLoading, setListingsLoading] = useState(false);
  const [listingsError, setListingsError] = useState("");
  const [selectedAgentID, setSelectedAgentID] = useState("");
  const [selectedPath, setSelectedPath] = useState("");
  const [file, setFile] = useState<WorkspaceFile | null>(null);
  const [fileLoading, setFileLoading] = useState(false);
  const [fileError, setFileError] = useState("");
  const [now, setNow] = useState(() => Date.now());

  const agentIDs = useMemo(() => agents.map((agent) => agent.id).filter(Boolean), [agents]);
  // A stable dependency: `agents` is a fresh array on every parent render.
  const agentKey = agentIDs.join("|");

  useEffect(() => {
    if (!open || agentIDs.length === 0) {
      return undefined;
    }
    let cancelled = false;
    setListingsLoading(true);
    setListingsError("");
    Promise.all(
      agentIDs.map((id) =>
        fetchAgentWorkspace(id).then((listing) => [id, listing.entries ?? []] as const),
      ),
    )
      .then((pairs) => {
        if (!cancelled) {
          setListings(Object.fromEntries(pairs));
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setListingsError(localizeAPIError(err, t, errorMessage(err, t("conversationArtifactsLoadFailed"))));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setListingsLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, agentKey]);

  useEffect(() => {
    if (!open) {
      setSelectedPath("");
      setSelectedAgentID("");
      setFile(null);
      setFileError("");
      return;
    }
    // Ages are rendered, so the clock has to move while the dialog is open.
    setNow(Date.now());
  }, [open]);

  useEffect(() => {
    if (!open || !selectedAgentID || !selectedPath) {
      setFile(null);
      return undefined;
    }
    let cancelled = false;
    setFileLoading(true);
    setFileError("");
    fetchAgentWorkspaceFile(selectedAgentID, selectedPath)
      .then((next) => {
        if (!cancelled) {
          setFile(next);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setFileError(localizeAPIError(err, t, errorMessage(err, t("conversationArtifactsFileFailed"))));
        }
      })
      .finally(() => {
        if (!cancelled) {
          setFileLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, selectedAgentID, selectedPath]);

  // An unanchored conversation (no messages yet) has produced nothing, so the
  // boundary sits at "now" rather than at 0 — otherwise the first thing the
  // dialog shows is the workspace's entire history, labelled as this session's.
  const since = conversationStartedAt ?? Math.floor(now / 1000);
  const groups = useMemo(
    () =>
      agents
        .map((agent) => {
          const entries = listings[agent.id] ?? [];
          return {
            agent,
            id: agent.id,
            // "Recent" is computed per agent so an agent that produced nothing
            // is shown as such instead of silently disappearing.
            entries: scope === "recent" ? recentArtifactEntries(entries, since) : entries,
          };
        })
        .filter((group) => Boolean(group.id)),
    [agents, listings, scope, since],
  );

  const totalFiles = groups.reduce(
    (sum, group) => sum + group.entries.filter((entry) => entry.type === "file").length,
    0,
  );
  const showGroupHeaders = groups.length > 1;
  const emptyText = scope === "recent" ? t("conversationArtifactsEmptyRecent") : t("conversationArtifactsEmptyAll");

  function selectFile(agentID: string, path: string) {
    setSelectedAgentID(agentID);
    setSelectedPath(path);
  }

  return (
    <DialogRoot open={open} onOpenChange={onOpenChange}>
      {open ? (
        <DialogContent className="conversation-artifacts-dialog" aria-describedby={undefined}>
          <DialogTitle className="sr-only">{t("conversationArtifactsTitle")}</DialogTitle>
          <header className="conversation-artifacts-head">
            <div className="conversation-artifacts-heading">
              <h2>{t("conversationArtifactsTitle")}</h2>
              {!listingsLoading && !listingsError ? (
                <span className="conversation-artifacts-count">
                  {t("conversationArtifactsCount", { count: totalFiles })}
                </span>
              ) : null}
            </div>
            <div className="conversation-artifacts-scope" role="group" aria-label={t("conversationArtifactsScopeLabel")}>
              <Button
                size="md"
                variant={scope === "recent" ? "primary" : "secondaryGray"}
                aria-pressed={scope === "recent"}
                onClick={() => setScope("recent")}
              >
                {t("conversationArtifactsScopeRecent")}
              </Button>
              <Button
                size="md"
                variant={scope === "all" ? "primary" : "secondaryGray"}
                aria-pressed={scope === "all"}
                onClick={() => setScope("all")}
              >
                {t("conversationArtifactsScopeAll")}
              </Button>
            </div>
            <Button
              className="icon-button"
              iconOnly
              size="lg"
              variant="secondaryGray"
              aria-label={t("close")}
              data-tooltip={t("close")}
              onClick={() => onOpenChange(false)}
            >
              <span className="icon-button-mark" aria-hidden="true">
                ×
              </span>
            </Button>
          </header>
          <div className="conversation-artifacts-body">
            <div className="conversation-artifacts-list" role="listbox" aria-label={t("conversationArtifactsList")}>
              {listingsLoading ? (
                <p className="conversation-artifacts-note">{t("resourcesWorkspaceFileLoading")}</p>
              ) : listingsError ? (
                <p className="conversation-artifacts-note" data-tone="error">
                  {listingsError}
                </p>
              ) : groups.length === 0 || totalFiles === 0 ? (
                <p className="conversation-artifacts-note">{emptyText}</p>
              ) : (
                groups.map((group) => (
                  <div key={group.id} className="conversation-artifacts-group">
                    {showGroupHeaders ? (
                      <div className="conversation-artifacts-group-head">
                        {group.agent.name || group.id}
                        <span className="conversation-artifacts-count">
                          {group.entries.filter((entry) => entry.type === "file").length}
                        </span>
                      </div>
                    ) : null}
                    {group.entries.length === 0 ? (
                      <p className="conversation-artifacts-note">{emptyText}</p>
                    ) : scope === "recent" ? (
                      <ul className="conversation-artifacts-files">
                        {group.entries.map((entry) => {
                          const name = entry.name || entry.path;
                          // The directory is what tells two files with the same
                          // basename apart — but at the workspace root it just
                          // repeats the name, so it is dropped there.
                          const showPath = entry.path !== name;
                          return (
                            <li key={entry.path}>
                              <button
                                type="button"
                                className={classNames(
                                  "conversation-artifacts-file",
                                  selectedPath === entry.path && selectedAgentID === group.id
                                    ? "is-selected"
                                    : "",
                                )}
                                data-flat={showPath ? undefined : "true"}
                                onClick={() => selectFile(group.id, entry.path)}
                              >
                                <span className="conversation-artifacts-file-name">{name}</span>
                                {showPath ? (
                                  <span className="conversation-artifacts-file-path">{entry.path}</span>
                                ) : null}
                                <span className="conversation-artifacts-file-age">
                                  {entry.modified_at
                                    ? artifactAgeLabel(entry.modified_at, now, locale)
                                    : ""}
                                </span>
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                    ) : (
                      <WorkspaceFileTree
                        emptyText={emptyText}
                        entries={group.entries}
                        loadingText={t("resourcesWorkspaceFileLoading")}
                        selectedPath={selectedAgentID === group.id ? selectedPath : ""}
                        onSelectFile={(path) => selectFile(group.id, path)}
                      />
                    )}
                  </div>
                ))
              )}
            </div>
            <div className="conversation-artifacts-preview">
              <WorkspaceFilePreview
                binaryText={t("resourcesWorkspaceBinary")}
                closeText={t("close")}
                codeText={t("workspacePreviewCodeTab")}
                emptyFileText={t("resourcesWorkspaceEmptyFile")}
                emptyHint={t("resourcesWorkspacePreviewHint")}
                emptyTitle={t("resourcesWorkspacePreviewTitle")}
                error={fileError}
                file={file}
                loading={fileLoading}
                loadingText={t("resourcesWorkspaceFileLoading")}
                previewText={t("workspacePreviewPreviewTab")}
                truncatedText={t("workspacePreviewTruncated")}
                viewToggleLabel={t("workspacePreviewViewMode")}
              />
            </div>
          </div>
        </DialogContent>
      ) : null}
    </DialogRoot>
  );
}
