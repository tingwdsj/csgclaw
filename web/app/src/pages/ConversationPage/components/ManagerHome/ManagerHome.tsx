import { AgentAvatarContent } from "@/components/business";
import { ConversationComposer } from "@/components/business/ConversationPane/ConversationComposer";
import type { ConversationComposerProps } from "@/components/business/ConversationPane/ConversationComposer";
import styles from "./ManagerHome.module.css";

export type ManagerHomeProps = ConversationComposerProps & {
  /** Who this screen is introducing: the Manager, or an agent you picked. */
  agentName: string;
  agentAvatar?: string | null;
  /**
   * The line under the greeting. Defaults to the Manager's, whose promise to
   * do the work itself is not one any other agent can make.
   */
  agentHint?: string;
};

/**
 * The conversations area's home: who you are about to talk to, and the
 * conversation composer under it.
 *
 * It renders the real `ConversationComposer` rather than a copy of it, so the
 * first message is written with the same controls as every message after it —
 * attachments, the add menu with its connector shortcuts, slash commands and
 * mentions all come from the composer itself. The conversation does not exist
 * until that composer is used: sending is what creates it, which is why picking
 * an agent from the list lands here rather than opening an empty room for it.
 */
export function ManagerHome({ agentName, agentAvatar = "", agentHint, ...composerProps }: ManagerHomeProps) {
  return (
    <div className={styles.home}>
      <div className={styles.intro}>
        <span className={styles.avatar} aria-hidden="true">
          <AgentAvatarContent avatar={agentAvatar} fallback={agentName.slice(0, 1).toUpperCase()} />
        </span>
        <strong className={styles.name}>{agentName}</strong>
        <span className={styles.greeting}>{composerProps.t("managerHomeGreeting")}</span>
        <span className={styles.hint}>{agentHint ?? composerProps.t("managerHomeHint")}</span>
      </div>
      <div className={styles.composerShell}>
        <ConversationComposer {...composerProps} />
      </div>
    </div>
  );
}
