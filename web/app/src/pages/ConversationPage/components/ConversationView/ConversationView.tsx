import type { ConversationComposerProps } from "@/components/business/ConversationPane/ConversationComposer";
import type { ConversationPaneProps } from "@/components/business/ConversationPane";
import { ConversationPane } from "../ConversationPane";
import { ManagerHome } from "../ManagerHome";

type ConversationViewProps = Partial<Omit<ConversationPaneProps, "conversation" | "t">> & {
  conversation?: ConversationPaneProps["conversation"] | null;
  /** Who the home screen introduces when nothing is open. */
  conversationHome?: { avatar: string; channelUserID: string; hint: string; isManager: boolean; name: string } | null;
  t?: ConversationPaneProps["t"];
};

export function ConversationView({ conversation, conversationHome, t, ...props }: ConversationViewProps) {
  const translate = t ?? ((key: string) => key);
  if (!conversation) {
    // Nothing is open: this is the conversations area's home rather than an
    // error or an empty shell. It renders the conversation composer itself, so
    // the props are the composer's — hence the cast, the same one the branch
    // below makes for the pane.
    const composerProps = props as ConversationComposerProps;
    return (
      <ManagerHome
        {...composerProps}
        t={translate}
        agentName={conversationHome?.name || translate("managerHomeTitle")}
        agentAvatar={conversationHome?.avatar || ""}
        agentHint={conversationHome && !conversationHome.isManager ? conversationHome.hint : undefined}
        // The Manager's own guards are not a reason to refuse typing here; the
        // send reports them in the composer, where the user can read why.
        composerDisabled={false}
        composerDisabledReason=""
        // Nothing is running in a conversation that does not exist yet.
        workingParticipants={[]}
        onStopWorkingTurn={undefined}
        onWorkingAction={undefined}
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
