import { Plus } from "lucide-react";
import styles from "./PinnedCreateAction.module.css";

export type PinnedCreateActionProps = {
  /** One line explaining what gets created — the label alone rarely says. */
  hint: string;
  label: string;
  onClick: () => void | Promise<void>;
};

export function PinnedCreateAction({ hint, label, onClick }: PinnedCreateActionProps) {
  return (
    <button type="button" className={styles.pinnedPrimaryAction} onClick={onClick}>
      <span className={styles.pinnedActionIcon} aria-hidden="true">
        <Plus size={16} strokeWidth={2.2} />
      </span>
      <span className={styles.pinnedActionText}>
        <span className="truncate">{label}</span>
        <small className="truncate">{hint}</small>
      </span>
    </button>
  );
}
