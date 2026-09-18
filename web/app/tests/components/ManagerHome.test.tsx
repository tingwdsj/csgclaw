import { fireEvent, render, screen } from "@testing-library/react";
import { ManagerHome } from "@/pages/ConversationPage/components/ManagerHome";
import type { TranslateFn } from "@/models/conversations";

const t: TranslateFn = (key) =>
  ({
    managerHomeGreeting: "Hi — I'm here.",
    managerHomeHint: "Tell me what you need.",
    managerHomePlaceholder: "Say something to start your first conversation…",
    managerHomeSecondary: "Or pick an existing conversation",
    managerHomeStarting: "Starting the conversation…",
    composerTip: "Enter to send",
    send: "Send",
  })[key] ?? key;

function renderHome(overrides: Partial<Parameters<typeof ManagerHome>[0]> = {}) {
  const onSubmit = vi.fn();
  render(<ManagerHome managerName="manager" onSubmit={onSubmit} t={t} {...overrides} />);
  return { onSubmit, input: screen.getByLabelText("Say something to start your first conversation…") };
}

describe("ManagerHome", () => {
  it("shows the Manager and the invitation to start", () => {
    renderHome();

    expect(screen.getByText("manager")).toBeInTheDocument();
    expect(screen.getByText("Hi — I'm here.")).toBeInTheDocument();
  });

  it("sends the trimmed message on submit", () => {
    const { onSubmit, input } = renderHome();

    fireEvent.change(input, { target: { value: "  write the report  " } });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));

    expect(onSubmit).toHaveBeenCalledWith("write the report");
  });

  it("sends with Enter and keeps Shift+Enter for a new line", () => {
    const { onSubmit, input } = renderHome();

    fireEvent.change(input, { target: { value: "hello" } });
    fireEvent.keyDown(input, { key: "Enter", shiftKey: true });
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.keyDown(input, { key: "Enter" });
    expect(onSubmit).toHaveBeenCalledWith("hello");
  });

  it("cannot be sent with nothing typed", () => {
    const { onSubmit, input } = renderHome();

    fireEvent.change(input, { target: { value: "   " } });
    fireEvent.click(screen.getByRole("button", { name: "Send" }));

    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Send" })).toBeDisabled();
  });

  it("reports why the conversation could not start", () => {
    renderHome({ error: "Manager profile incomplete." });

    expect(screen.getByRole("alert")).toHaveTextContent("Manager profile incomplete.");
  });

  it("explains the wait while the session is being created", () => {
    renderHome({ busy: true });

    expect(screen.getByText("Starting the conversation…")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send" })).toBeDisabled();
  });
});
