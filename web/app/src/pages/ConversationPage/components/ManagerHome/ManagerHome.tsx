import { useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import { ArrowUp } from "lucide-react";
import { AgentAvatarContent } from "@/components/business";
import { Button } from "@/components/ui";
import styles from "./ManagerHome.module.css";

type TranslateFn = (key: string) => string;

export type ManagerHomeProps = {
  /** Display name of the Manager agent, as configured by the user. */
  managerName: string;
  managerAvatar?: string | null;
  busy?: boolean;
  /** Why the last attempt did not start a conversation. */
  error?: string;
  /**
   * Starts the conversation. The session does not exist until this is called —
   * arriving on this screen must not create anything.
   */
  onSubmit: (message: string) => void | Promise<void>;
  t: TranslateFn;
};

/**
 * The conversations area's home: who you are about to talk to, and one box to
 * say the first thing. Sending is what creates the session, so this screen is
 * deliberately inert — no empty conversation is written just by landing here.
 */
export function ManagerHome({
  managerName,
  managerAvatar = "",
  busy = false,
  error = "",
  onSubmit,
  t,
}: ManagerHomeProps) {
  const [draft, setDraft] = useState("");
  const trimmed = draft.trim();
  const sendDisabled = busy || !trimmed;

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
        <div className={styles.actions}>
          <span className={styles.tip}>{busy ? t("managerHomeStarting") : t("composerTip")}</span>
          <Button
            variant="primary"
            className={styles.send}
            type="submit"
            iconOnly
            size="lg"
            aria-label={t("send")}
            disabled={sendDisabled}
            loading={busy}
          >
            <ArrowUp aria-hidden="true" size={22} strokeWidth={2.25} />
          </Button>
        </div>
      </form>
      {error ? (
        <div className={styles.error} role="alert">
          {error}
        </div>
      ) : null}
      <span className={styles.secondary}>{t("managerHomeSecondary")}</span>
    </div>
  );
}
