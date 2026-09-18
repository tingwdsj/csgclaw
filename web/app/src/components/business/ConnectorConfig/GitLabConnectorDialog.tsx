import { useEffect, useState } from "react";
import {
  Button,
  DialogBody,
  DialogCloseButton,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogRoot,
  DialogTitle,
  TextInput,
} from "@/components/ui";
import { gitLabConnectorDraftFromStatus } from "@/models/connectors";
import type { ConnectorStatus, GitLabConnectorConfigDraft } from "@/models/connectors";
import type { TranslateFn } from "@/models/conversations";

type VoidOrPromise = void | Promise<void>;

export type GitLabConnectorDialogProps = {
  /** Shown when saving fails, in place of the generic failure copy. */
  error?: string;
  onOpenChange: (open: boolean) => void;
  onSave: (draft: GitLabConnectorConfigDraft) => VoidOrPromise;
  open: boolean;
  status: ConnectorStatus;
  saving?: boolean;
  t: TranslateFn;
};

/**
 * GitLab connection settings. Extracted from the composer's add-menu so the
 * same dialog can be opened from the resources area, where connectors are
 * configured alongside MCP servers and knowledge bases.
 */
export function GitLabConnectorDialog({
  error = "",
  onOpenChange,
  onSave,
  open,
  saving = false,
  status,
  t,
}: GitLabConnectorDialogProps) {
  const [draft, setDraft] = useState(() => gitLabConnectorDraftFromStatus(status));
  const [feedback, setFeedback] = useState<{ tone: "success" | "error"; message: string } | null>(null);

  // Re-seed the form each time it opens, so it never shows a stale token or a
  // previous attempt's message.
  useEffect(() => {
    if (!open) {
      return;
    }
    setDraft(gitLabConnectorDraftFromStatus(status));
    setFeedback(null);
  }, [open, status]);

  const canSave = Boolean(draft.base_url.trim()) && (status.access_token_set || Boolean(draft.access_token.trim()));

  async function save() {
    if (!canSave) {
      return;
    }
    setFeedback(null);
    try {
      await onSave(draft);
      setFeedback({ tone: "success", message: t("connectorGitLabSaveSuccess") });
      setDraft((current) => ({ ...current, access_token: "" }));
    } catch (_) {
      setFeedback({ tone: "error", message: error || t("connectorGitLabSaveFailed") });
    }
  }

  return (
    <DialogRoot open={open} onOpenChange={onOpenChange}>
      <DialogContent className="connector-config-dialog">
        <DialogHeader className="connector-config-dialog-header">
          <div className="connector-config-dialog-heading">
            <DialogTitle>{t("connectorGitLab")}</DialogTitle>
          </div>
          <DialogCloseButton label={t("close")} size="sm" variant="tertiaryGray" />
        </DialogHeader>
        <DialogBody className="connector-config-dialog-body">
          <label className="connector-config-field">
            <span>{t("connectorGitLabBaseURL")}</span>
            <TextInput
              aria-label={t("connectorGitLabBaseURL")}
              autoComplete="url"
              placeholder="https://gitlab.example.com"
              value={draft.base_url}
              onChange={(event) => {
                const value = event.currentTarget.value;
                setFeedback(null);
                setDraft((current) => ({ ...current, base_url: value }));
              }}
            />
          </label>
          <label className="connector-config-field">
            <span>{t("connectorGitLabToken")}</span>
            <TextInput
              aria-label={t("connectorGitLabToken")}
              autoComplete="off"
              placeholder={status.access_token_set ? t("connectorGitLabTokenKeep") : "glpat-…"}
              type="password"
              value={draft.access_token}
              onChange={(event) => {
                const value = event.currentTarget.value;
                setFeedback(null);
                setDraft((current) => ({ ...current, access_token: value }));
              }}
            />
          </label>
          {feedback ? (
            <div
              className={`connector-config-feedback${feedback.tone === "success" ? " success" : ""}`}
              role={feedback.tone === "success" ? "status" : "alert"}
            >
              {feedback.message}
            </div>
          ) : null}
        </DialogBody>
        <DialogFooter className="connector-config-dialog-actions">
          <Button
            size="sm"
            variant="tertiaryGray"
            onClick={() => {
              setFeedback(null);
              onOpenChange(false);
            }}
          >
            {t("cancel")}
          </Button>
          <Button loading={saving} size="sm" disabled={!canSave} onClick={() => void save()}>
            {t("connectorSave")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </DialogRoot>
  );
}
