import { useLayoutEffect, useRef } from "react";
import { RefreshCw } from "lucide-react";
import { SideDrawer } from "@/components/business/SideDrawer";
import {
  Button,
  DialogCloseButton,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogRoot,
  DialogTitle,
  Tooltip,
} from "@/components/ui";
import type { TranslateFn } from "@/models/conversations";
import type { VoidOrPromise } from "./types";

export type ConversationRoomDangerConfirmDialogProps = {
  busy?: boolean;
  cancelLabel: string;
  closeLabel: string;
  confirmLabel: string;
  description: string;
  error?: string;
  open: boolean;
  title: string;
  onConfirm: () => VoidOrPromise;
  onOpenChange: (open: boolean) => void;
};

export function ConversationRoomDangerConfirmDialog({
  busy = false,
  cancelLabel,
  closeLabel,
  confirmLabel,
  description,
  error = "",
  open,
  title,
  onConfirm,
  onOpenChange,
}: ConversationRoomDangerConfirmDialogProps) {
  return (
    <DialogRoot open={open} onOpenChange={onOpenChange}>
      <DialogContent className="room-danger-dialog" overlayClassName="room-danger-backdrop">
        <DialogHeader className="room-danger-header">
          <div className="room-danger-copy">
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{description}</DialogDescription>
          </div>
          <DialogCloseButton className="room-danger-close" label={closeLabel} size="sm" variant="tertiaryGray" />
        </DialogHeader>
        {error ? (
          <div className="room-danger-error" role="alert">
            {error}
          </div>
        ) : null}
        <div className="room-danger-actions">
          <Button
            className="room-danger-button"
            disabled={busy}
            size="sm"
            variant="secondaryGray"
            onClick={() => onOpenChange(false)}
          >
            {cancelLabel}
          </Button>
          <Button className="room-danger-button" disabled={busy} size="sm" variant="danger" onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </div>
      </DialogContent>
    </DialogRoot>
  );
}

export type ConversationAgentLogsDialogProps = {
  agentName: string;
  content: string;
  error: string;
  loading: boolean;
  onClose: () => void;
  onRefresh: () => VoidOrPromise;
  t: TranslateFn;
};

export function ConversationAgentLogsDialog({
  agentName,
  content,
  error,
  loading,
  t,
  onClose,
  onRefresh,
}: ConversationAgentLogsDialogProps) {
  const logsViewerRef = useRef<HTMLPreElement | null>(null);
  const displayContent = content || (loading ? t("agentLogsLoading") : t("agentLogsEmpty"));

  useLayoutEffect(() => {
    const viewer = logsViewerRef.current;
    if (!viewer) {
      return;
    }
    viewer.scrollTop = viewer.scrollHeight;
  }, [content, error, loading]);

  return (
    <SideDrawer
      className="agent-logs-drawer"
      closeLabel={t("close")}
      defaultWidth={560}
      label={t("agentLogsTitle")}
      onClose={onClose}
      resizeKey="agent-logs"
      subtitle={agentName}
      title={t("agentLogsTitle")}
      actions={
        <Tooltip content={t("refreshLogs")}>
          <span>
            <Button
              className="icon-button agent-logs-refresh"
              aria-label={t("refreshLogs")}
              loading={loading}
              loadingLabel={t("agentLogsLoading")}
              onClick={onRefresh}
            >
              <span className="icon-button-mark" aria-hidden="true">
                <RefreshCw size={18} strokeWidth={2} />
              </span>
            </Button>
          </span>
        </Tooltip>
      }
    >
      <div className="agent-logs-body">
        {error ? <div className="form-error agent-logs-error">{error}</div> : null}
        <pre ref={logsViewerRef} className="agent-logs-viewer">
          {displayContent}
        </pre>
      </div>
    </SideDrawer>
  );
}
