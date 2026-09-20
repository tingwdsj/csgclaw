import { useState } from "react";
import { createRoomRequest } from "@/api/im";
import { act, renderHook, waitFor } from "@testing-library/react";
import {
  buildSlashPickerState,
  normalizeSlashShorthandForPayload,
  skillDescriptionFromMarkdown,
  slashSkillCommandText,
  slashCommandInputText,
  slashPickerQueryForDraft,
  useConversationController,
} from "@/hooks/workspace/useConversationController";
import type { IMData, LocaleCode, TranslateFn } from "@/models/conversations";
import { WorkspacePaneTypes } from "@/models/routing";
import { openCSGAuthGuardStub } from "../helpers/openCSGAuthGuard";

vi.mock("@/shared/realtime/imEvents", () => ({
  subscribeIMEvents: () => () => {},
}));

vi.mock("@/api/im", async () => {
  const actual = await vi.importActual<typeof import("@/api/im")>("@/api/im");
  return {
    ...actual,
    createRoomRequest: vi.fn().mockResolvedValue({
      id: "room-new",
      is_direct: true,
      members: ["u-admin", "user-tina"],
      messages: [],
    }),
    deleteRoomRequest: vi.fn().mockResolvedValue(undefined),
  };
});

const t: TranslateFn = (key) =>
  ({
    sendFailed: "Failed to send the message. Please retry.",
  })[key] ?? key;

const testData: IMData = {
  current_user_id: "u-admin",
  rooms: [
    {
      id: "room-1",
      is_direct: true,
      members: ["u-admin", "u-manager"],
      messages: [],
      title: "manager",
    },
  ],
  users: [
    {
      accent_hex: "#8b1d2c",
      avatar: "AD",
      id: "u-admin",
      name: "Admin",
      role: "admin",
    },
    {
      accent_hex: "#0f5b66",
      avatar: "MG",
      id: "u-manager",
      name: "manager",
      role: "worker",
    },
  ],
};

function useConversationControllerTestHarness() {
  const [data, setData] = useState<IMData | null>(testData);
  return useConversationController({
    activeConversationId: "room-1",
    activePane: { type: WorkspacePaneTypes.conversation, id: "room-1" },
    agents: [],
    authBusyProvider: "",
    authStatuses: {},
    data,
    locale: "en" as LocaleCode,
    managerProfile: null,
    managerProfileIncomplete: false,
    hasObservedWorkLease: () => false,
    messageActionBusy: "",
    messageActionFeedback: {},
    navigatePane: () => {},
    onMessageAction: () => {},
    onProviderLogin: async () => {},
    openCSGAuthGuard: openCSGAuthGuardStub(),
    rooms: data?.rooms ?? [],
    selectComputer: () => {},
    selectConversation: () => {},
    selectConversationHome: () => {},
    setActiveConversationId: () => {},
    setBootstrapData: (value) => {
      setData((current) => (typeof value === "function" ? value(current) : value));
    },
    setShowToolCalls: () => {},
    showToolCalls: false,
    t,
    theme: "light",
    workingParticipantsForRoom: () => [],
  });
}

describe("useConversationController conversations home", () => {
  it("starts the conversation with the agent the home is introducing", async () => {
    // The home screen is the same screen for every agent; which agent it talks
    // to is the one it was opened for, not always the Manager.
    const { result } = renderHook(() =>
      useConversationController({
        activeConversationId: "",
        activePane: { type: WorkspacePaneTypes.conversation, id: "" },
        agents: [],
        authBusyProvider: "",
        authStatuses: {},
        data: testData,
        homeAgentID: "user-tina",
        locale: "en" as LocaleCode,
        managerProfile: null,
        managerProfileIncomplete: false,
        hasObservedWorkLease: () => false,
        messageActionBusy: "",
        messageActionFeedback: {},
        navigatePane: () => {},
        onMessageAction: () => {},
        onProviderLogin: async () => {},
        openCSGAuthGuard: openCSGAuthGuardStub(),
        rooms: testData.rooms,
        selectComputer: vi.fn(),
        selectConversation: vi.fn(),
        selectConversationHome: vi.fn(),
        setActiveConversationId: vi.fn(),
        setBootstrapData: vi.fn(),
        setShowToolCalls: () => {},
        showToolCalls: false,
        t,
        theme: "light",
        workingParticipantsForRoom: () => [],
      }),
    );

    const editor = document.createElement("div");
    editor.textContent = "hello";
    await act(async () => {
      (result.current.conversationViewProps.editorRef as { current: HTMLDivElement | null }).current = editor;
      result.current.conversationViewProps.onSyncComposer();
    });
    await waitFor(() => expect(result.current.conversationViewProps.draftText).toBe("hello"));

    await act(async () => {
      await result.current.conversationViewProps.onSendMessage();
    });

    expect(createRoomRequest).toHaveBeenCalledWith(expect.objectContaining({ member_ids: ["user-tina"] }));
  });
});

describe("useConversationController conversation deletion", () => {
  it("lands on the conversations home when the conversation you were reading is deleted", async () => {
    // Deleting used to open whichever conversation sorted first, which decides
    // for the reader what they are working on next. The home screen leaves that
    // choice where it belongs.
    const selectConversation = vi.fn();
    const selectConversationHome = vi.fn();
    function Harness() {
      // `data` has to move for the room to actually go away — the effect fires
      // on the room disappearing from it, not on the delete call.
      const [data, setData] = useState<IMData | null>(testData);
      return useConversationController({
        activeConversationId: "room-1",
        activePane: { type: WorkspacePaneTypes.conversation, id: "room-1" },
        agents: [],
        authBusyProvider: "",
        authStatuses: {},
        data,
        locale: "en" as LocaleCode,
        managerProfile: null,
        managerProfileIncomplete: false,
        hasObservedWorkLease: () => false,
        messageActionBusy: "",
        messageActionFeedback: {},
        navigatePane: () => {},
        onMessageAction: () => {},
        onProviderLogin: async () => {},
        openCSGAuthGuard: openCSGAuthGuardStub(),
        rooms: data?.rooms ?? [],
        selectComputer: vi.fn(),
        selectConversation,
        selectConversationHome,
        setActiveConversationId: vi.fn(),
        setBootstrapData: (value) => {
          setData((current) => (typeof value === "function" ? value(current as IMData) : value));
        },
        setShowToolCalls: () => {},
        showToolCalls: false,
        t,
        theme: "light",
        workingParticipantsForRoom: () => [],
      });
    }
    const { result } = renderHook(() => Harness());

    await act(async () => {
      await result.current.conversationViewProps.onDeleteRoom("room-1");
    });

    expect(selectConversationHome).toHaveBeenCalled();
    expect(selectConversation).not.toHaveBeenCalled();
  });
});

describe("useConversationController slash skill helpers", () => {
  it("leaves the empty conversation route on the conversations home", async () => {
    // The empty route used to be filled with whatever room sorted first (the
    // Manager's DM, here). It is now a destination in its own right: the home
    // screen, where sending the first message is what creates the session.
    const managerData: IMData = {
      ...testData,
      rooms: [
        {
          id: "room-general",
          is_direct: false,
          members: ["u-admin"],
          messages: [],
          title: "general",
        },
        {
          id: "dm-manager",
          is_direct: true,
          members: ["u-admin", "u-manager"],
          messages: [],
          title: "manager",
        },
      ],
    };
    const navigatePane = vi.fn();
    const setActiveConversationId = vi.fn();

    renderHook(() =>
      useConversationController({
        activeConversationId: "",
        activePane: { type: WorkspacePaneTypes.conversation, id: "" },
        agents: [],
        authBusyProvider: "",
        authStatuses: {},
        data: managerData,
        locale: "en" as LocaleCode,
        managerProfile: null,
        managerProfileIncomplete: false,
        hasObservedWorkLease: () => false,
        messageActionBusy: "",
        messageActionFeedback: {},
        navigatePane,
        onMessageAction: () => {},
        onProviderLogin: async () => {},
        openCSGAuthGuard: openCSGAuthGuardStub(),
        preferredFallbackConversationId: "dm-manager",
        rooms: managerData.rooms,
        selectComputer: () => {},
        selectConversation: () => {},
    selectConversationHome: () => {},
        setActiveConversationId,
        setBootstrapData: () => {},
        setShowToolCalls: () => {},
        showToolCalls: false,
        t,
        theme: "light",
        workingParticipantsForRoom: () => [],
      }),
    );

    // Let the fallback effect run to completion before asserting it did nothing.
    await act(async () => {});
    expect(setActiveConversationId).not.toHaveBeenCalled();
    expect(navigatePane).not.toHaveBeenCalled();
  });

  it("keeps the skill picker open only while editing the command name", () => {
    expect(slashPickerQueryForDraft("/")).toBe("");
    expect(slashPickerQueryForDraft("  /sk")).toBe("sk");
    expect(slashPickerQueryForDraft("/skill-creator ")).toBeNull();
    expect(slashPickerQueryForDraft("/skill-creator make a skill")).toBeNull();
    expect(slashPickerQueryForDraft("hello /skill-creator")).toBeNull();
  });

  it("includes builtin slash commands before workspace skills", () => {
    expect(
      buildSlashPickerState({
        t: (key: string) => key,
        draftText: "/",
        enabled: true,
        skillOptions: [{ name: "skill-creator", description: "Create useful skills" }, { name: "new" }],
      }).candidates,
    ).toEqual([
      { description: "slashCommandNewDescription", name: "new", type: "command" },
      { description: "Create useful skills", name: "skill-creator", type: "skill" },
      { description: "slashCommandCreateAgentDescription", name: "创建智能体", type: "command" },
      { description: "slashCommandCreateTaskDescription", name: "创建协作任务", type: "command" },
    ]);
    expect(
      buildSlashPickerState({
        t: (key: string) => key,
        draftText: "/ne",
        enabled: true,
        skillOptions: [{ name: "skill-creator" }],
      }).candidates,
    ).toEqual([{ description: "slashCommandNewDescription", name: "new", type: "command" }]);
    expect(
      buildSlashPickerState({
        t: (key: string) => key,
        draftText: "/existing prompt",
        enabled: true,
        query: "",
        skillOptions: [{ name: "skill-creator" }],
      }).candidates,
    ).toEqual([
      { description: "slashCommandNewDescription", name: "new", type: "command" },
      { description: undefined, name: "skill-creator", type: "skill" },
      { description: "slashCommandCreateAgentDescription", name: "创建智能体", type: "command" },
      { description: "slashCommandCreateTaskDescription", name: "创建协作任务", type: "command" },
    ]);
  });

  it("extracts optional skill descriptions from SKILL.md frontmatter", () => {
    expect(
      skillDescriptionFromMarkdown('---\nname: browser\ndescription: "Control the in-app browser"\n---\n# Browser'),
    ).toBe("Control the in-app browser");
    expect(skillDescriptionFromMarkdown("---\nname: empty\n---\n# Empty")).toBe("");
  });

  it("renders selected skills as canonical slash-command XML", () => {
    expect(slashSkillCommandText("skill-creator")).toBe(
      '<slash-command name="use-skill" arg="skill-creator"></slash-command>',
    );
    expect(slashSkillCommandText('a&b"c<d>')).toBe(
      '<slash-command name="use-skill" arg="a&amp;b&quot;c&lt;d&gt;"></slash-command>',
    );
  });

  it("renders skill input as /slug command text", () => {
    expect(slashCommandInputText("skill-creator")).toBe("/skill-creator ");
    expect(slashCommandInputText(" agent-teams ")).toBe("/agent-teams ");
  });

  it("normalizes slash-command shorthand into canonical XML before send", () => {
    expect(normalizeSlashShorthandForPayload("/skill-creator")).toBe(
      '<slash-command name="use-skill" arg="skill-creator"></slash-command>',
    );
    expect(normalizeSlashShorthandForPayload("/skill-creator build a review")).toBe(
      '<slash-command name="use-skill" arg="skill-creator"></slash-command> build a review',
    );
    expect(normalizeSlashShorthandForPayload("  /skill-creator   build a review  ")).toBe(
      '<slash-command name="use-skill" arg="skill-creator"></slash-command> build a review',
    );
    expect(normalizeSlashShorthandForPayload("/new")).toBe(
      '<slash-command name="new" arg="conversation"></slash-command>',
    );
    expect(normalizeSlashShorthandForPayload("/new reset before rebuild")).toBe(
      '<slash-command name="new" arg="conversation"></slash-command> reset before rebuild',
    );
    expect(normalizeSlashShorthandForPayload("/new conversation reset before rebuild")).toBe(
      '<slash-command name="new" arg="conversation"></slash-command> conversation reset before rebuild',
    );
  });

  it("does not normalize invalid shorthand payloads", () => {
    expect(normalizeSlashShorthandForPayload("/skill/creator")).toBe("/skill/creator");
    expect(normalizeSlashShorthandForPayload("/")).toBe("/");
    expect(normalizeSlashShorthandForPayload("hello /skill-creator")).toBe("hello /skill-creator");
    expect(normalizeSlashShorthandForPayload("//skill-creator")).toBe("//skill-creator");
  });
});

describe("useConversationController send errors", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("shows the complete API error body when message send fails", async () => {
    const fullError =
      "Error processing message: LLM call failed after retries: API request failed:\n" +
      "Status: 500\n" +
      'Body: {"error":{"message":"Post \\"https://chatgpt.com/backend-api/codex/responses\\": EOF","type":"server_error","code":"internal_server_error","param":null}}';
    const fetchMock = vi.fn<typeof fetch>(async () => new Response(fullError, { status: 500 }));
    vi.stubGlobal("fetch", fetchMock);
    vi.stubGlobal(
      "EventSource",
      class {
        onmessage: ((event: MessageEvent) => void) | null = null;
        onerror: ((event: Event) => void) | null = null;
        close() {}
      },
    );

    const { result } = renderHook(() => useConversationControllerTestHarness());
    const editor = document.createElement("div");
    editor.textContent = "hello";

    await act(async () => {
      (result.current.conversationViewProps.editorRef as { current: HTMLDivElement | null }).current = editor;
      result.current.conversationViewProps.onSyncComposer();
    });
    await waitFor(() => expect(result.current.conversationViewProps.draftText).toBe("hello"));

    await act(async () => {
      await result.current.conversationViewProps.onSendMessage();
    });

    await waitFor(() => expect(result.current.conversationViewProps.composerError).toBe(fullError));
  });
});
