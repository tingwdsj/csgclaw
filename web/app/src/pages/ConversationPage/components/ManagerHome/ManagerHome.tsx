import { useRef, useState } from "react";
import type { ChangeEvent, FormEvent, KeyboardEvent } from "react";
import { ArrowUp, Plus } from "lucide-react";
import { AgentAvatarContent } from "@/components/business";
import { AttachmentDraftStrip } from "@/components/business/ConversationPane/ConversationAttachments";
import { Button } from "@/components/ui";
import type { AttachmentDraft } from "@/models/attachments";
import type { TranslateFn } from "@/models/conversations";
import styles from "./ManagerHome.module.css";

export type ManagerHomeProps = {
  /** Display name of the Manager agent, as configured by the user. */
  managerName: string;
  managerAvatar?: string | null;
  busy?: boolean;
  /** Why the last attempt did not start a conversation. */
  error?: string;
  /** Files picked for the first message; they travel with the send. */
  attachments?: readonly AttachmentDraft[];
  attachmentWarning?: string;
  /**
   * Starts the conversation. The session does not exist until this is called —
   * arriving on this screen must not create anything.
   */
  onSubmit: (message: string) => void | Promise<void>;
  onAddAttachments?: (files: File[]) => void;
  onRemoveAttachment?: (id: string) => void;
  t: TranslateFn;
};

/**
 * The conversations area's home: who you are about to talk to, and one box to
 * say the first thing. Sending is what creates the session, so this screen is
 * deliberately inert — no empty conversation is written just by landing here.
 *
 * The box is the conversation composer's box: same shell, same round add and
 * send controls inside it, so the first message is typed the same way as every
 * one after it.
 */
export function ManagerHome({
  managerName,
  managerAvatar = "",
  busy = false,
  error = "",
  attachments = [],
  attachmentWarning = "",
  onSubmit,
  onAddAttachments,
  onRemoveAttachment,
  t,
}: ManagerHomeProps) {
  const [draft, setDraft] = useState("");
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const trimmed = draft.trim();
  const sendDisabled = busy || (!trimmed && attachments.length === 0);

  function submit() {
    if (sendDisabled) {
      return;
    }
    void onSubmit(trimmed);
    setDraft("");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    submit();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    // Same convention as the composer: Enter sends, Shift+Enter breaks the line.
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      submit();
    }
  }

  function handleFiles(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files || []);
    event.currentTarget.value = "";
    if (files.length > 0) {
      onAddAttachments?.(files);
    }
  }

  return (
    <div className={styles.home}>
      <div className={styles.intro}>
        <span className={styles.avatar} aria-hidden="true">
          <AgentAvatarContent avatar={managerAvatar} fallback={managerName.slice(0, 1).toUpperCase()} />
        </span>
        <strong className={styles.name}>{managerName}</strong>
        <span className={styles.greeting}>{t("managerHomeGreeting")}</span>
        <span className={styles.hint}>{t("managerHomeHint")}</span>
      </div>
      <form className={styles.composer} onSubmit={handleSubmit}>
        {attachments.length > 0 ? (
          <AttachmentDraftStrip drafts={attachments} t={t} onRemove={(id) => onRemoveAttachment?.(id)} />
        ) : null}
        <textarea
          className={styles.input}
          value={draft}
          rows={2}
          placeholder={t("managerHomePlaceholder")}
          aria-label={t("managerHomePlaceholder")}
          disabled={busy}
          onChange={(event) => setDraft(event.currentTarget.value)}
          onKeyDown={handleKeyDown}
        />
        <div className={styles.toolbar}>
          {/* The composer's "+" opens a menu of add-sources and connector
              shortcuts. On a first message the only one that means anything is
              a file, so this goes straight to the picker. */}
          <Button
            className="composer-add-button"
            aria-label={t("composerAddContent")}
            disabled={busy}
            iconOnly
            size="lg"
            variant="tertiaryGray"
            onClick={() => fileInputRef.current?.click()}
          >
            <Plus aria-hidden="true" size={24} strokeWidth={1.8} />
          </Button>
          <input
            ref={fileInputRef}
            className="sr-only"
            type="file"
            multiple
            aria-label={t("addAttachment")}
            onChange={handleFiles}
          />
          <span className={styles.toolbarActions}>
            {/* Where the composer reports progress: the same slot, the same way. */}
            {busy ? (
              <span className={styles.sendState} role="status" aria-live="polite">
                {t("managerHomeStarting")}
              </span>
            ) : null}
            <Button
              className="composer-send-button"
              variant="primary"
              type="submit"
              iconOnly
              size="lg"
              aria-label={t("send")}
              disabled={sendDisabled}
              loading={busy}
            >
              <ArrowUp aria-hidden="true" size={22} strokeWidth={2.25} />
            </Button>
          </span>
        </div>
        <span className="sr-only">{t("composerTip")}</span>
      </form>
      {attachmentWarning ? (
        <div className={styles.error} role="alert">
          {attachmentWarning}
        </div>
      ) : null}
      {error ? (
        <div className={styles.error} role="alert">
          {error}
        </div>
      ) : null}
      <span className={styles.secondary}>{t("managerHomeSecondary")}</span>
    </div>
  );
}
