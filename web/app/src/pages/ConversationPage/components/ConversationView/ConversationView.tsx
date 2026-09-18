import type { ConversationPaneProps } from "@/components/business/ConversationPane";
import type { AttachmentDraft } from "@/models/attachments";
import { ConversationPane } from "../ConversationPane";
import { ManagerHome } from "../ManagerHome";

type ConversationViewProps = Partial<Omit<ConversationPaneProps, "conversation" | "t">> & {
  conversation?: ConversationPaneProps["conversation"] | null;
  /** Name of the Manager agent, shown on the home screen. */
  managerName?: string;
  managerAvatar?: string | null;
  managerHomeBusy?: boolean;
  managerHomeError?: string;
  managerHomeAttachments?: readonly AttachmentDraft[];
  managerHomeAttachmentWarning?: string;
  onAddManagerHomeAttachments?: (files: File[]) => void;
  onRemoveManagerHomeAttachment?: (id: string) => void;
  /** Sends the opening message; only then does the session come into being. */
  onStartManagerConversation?: (message: string) => void | Promise<void>;
  t?: ConversationPaneProps["t"];
};

export function ConversationView({
  conversation,
  managerName,
  managerAvatar,
  managerHomeBusy,
  managerHomeError,
  managerHomeAttachments,
  managerHomeAttachmentWarning,
  onAddManagerHomeAttachments,
  onRemoveManagerHomeAttachment,
  onStartManagerConversation,
  t,
  ...props
}: ConversationViewProps) {
  const translate = t ?? ((key: string) => key);
  if (!conversation) {
    // Nothing is open: this is the conversations area's home rather than an
    // error or an empty shell. It also covers the case where the Manager is
    // not set up yet — the send attempt is what reports that, in place.
    return (
      <ManagerHome
        managerName={managerName || translate("managerFallbackName")}
        managerAvatar={managerAvatar}
        busy={managerHomeBusy}
        error={managerHomeError}
        attachments={managerHomeAttachments}
        attachmentWarning={managerHomeAttachmentWarning}
        onSubmit={onStartManagerConversation ?? (() => {})}
        onAddAttachments={onAddManagerHomeAttachments}
        onRemoveAttachment={onRemoveManagerHomeAttachment}
        t={translate}
      />
    );
  }

  return (
    <ConversationPane
      {...(props as Omit<ConversationPaneProps, "conversation" | "t">)}
      conversation={conversation}
      t={translate}
    />
  );
}
