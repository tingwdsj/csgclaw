import { AgentAvatarContent } from "@/components/business";
import { ConversationComposer } from "@/components/business/ConversationPane/ConversationComposer";
import type { ConversationComposerProps } from "@/components/business/ConversationPane/ConversationComposer";
import styles from "./ManagerHome.module.css";

export type ManagerHomeProps = ConversationComposerProps & {
  /** Product name for the Manager, which is what this screen introduces. */
  managerName: string;
  managerAvatar?: string | null;
};

/**
 * The conversations area's home: who you are about to talk to, and the
 * conversation composer under it.
 *
 * It renders the real `ConversationComposer` rather than a copy of it, so the
 * first message is written with the same controls as every message after it —
 * attachments, the add menu with its connector shortcuts, slash commands and
 * mentions all come from the composer itself. The session does not exist until
 * that composer is used: sending is what creates it.
 */
export function ManagerHome({ managerName, managerAvatar = "", ...composerProps }: ManagerHomeProps) {
  return (
    <div className={styles.home}>
      <div className={styles.intro}>
        <span className={styles.avatar} aria-hidden="true">
          <AgentAvatarContent avatar={managerAvatar} fallback={managerName.slice(0, 1).toUpperCase()} />
        </span>
        <strong className={styles.name}>{managerName}</strong>
        <span className={styles.greeting}>{composerProps.t("managerHomeGreeting")}</span>
        <span className={styles.hint}>{composerProps.t("managerHomeHint")}</span>
      </div>
      <div className={styles.composerShell}>
        <ConversationComposer {...composerProps} />
      </div>
    </div>
  );
}
