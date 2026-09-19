import { Outlet } from "react-router-dom";

export function WorkspaceMainPanel() {
  // The panel's overflow is decided by which drawers are inside it, not by a
  // class on this element.
  return (
    <main className="chat-panel">
      <Outlet />
    </main>
  );
}
