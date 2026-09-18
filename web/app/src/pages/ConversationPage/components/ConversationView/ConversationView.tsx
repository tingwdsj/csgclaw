import type { ConversationPaneProps } from "@/components/business/ConversationPane";
import { Button } from "@/components/ui";
import { ConversationPane } from "../ConversationPane";

type ConversationViewProps = Partial<Omit<ConversationPaneProps, "conversation" | "t">> & {
  conversation?: ConversationPaneProps["conversation"] | null;
  /** Opens the Manager's direct conversation; omitted when there is none yet. */
  onStartManagerConversation?: () => void;
  t?: ConversationPaneProps["t"];
};

export function ConversationView({
  conversation,
  onStartManagerConversation,
  t,
  ...props
}: ConversationViewProps) {
  const translate = t ?? ((key: string) => key);
  if (!conversation) {
    return (
      <div className="empty-state shell-empty-state">
        <span className="rich-empty-mark" aria-hidden="true">
          {">"}
        </span>
        <strong>{translate("emptyConversation")}</strong>
        <span>{translate("emptyConversationHint")}</span>
        {onStartManagerConversation ? (
          <Button variant="primary" size="sm" onClick={onStartManagerConversation}>
            {translate("emptyConversationCta")}
          </Button>
        ) : null}
      </div>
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
