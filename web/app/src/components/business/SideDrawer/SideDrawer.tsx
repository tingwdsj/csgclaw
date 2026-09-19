import { useEffect, useRef, type ReactNode } from "react";
import { X } from "lucide-react";
import { Button, Tooltip } from "@/components/ui";
import { classNames } from "@/shared/lib/classNames";
import "./SideDrawer.css";

export type SideDrawerProps = {
  /** Sits between the heading and the close button. */
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  /** The panel's accessible name, for when the heading is not literal text. */
  label: string;
  /** The close button's name — not the same thing as the panel's. */
  closeLabel: string;
  onClose: () => void;
  subtitle?: ReactNode;
  title: ReactNode;
};

/**
 * A panel that slides in over the right edge of the surface it belongs to.
 *
 * These used to be two different things — a docked column that pushed the chat
 * narrower, and a modal that covered the whole window — and which one you got
 * depended on which button you had pressed. Neither is right for something you
 * open *about* the conversation you are reading: docking makes the thing you
 * were reading jump, and a modal hides it entirely. This covers the right part
 * of it and leaves the rest where it was.
 *
 * Esc closes. Focus moves in on open and back to wherever it came from on
 * close, so the drawer is reachable and leavable without a mouse.
 */
export function SideDrawer({
  actions,
  children,
  className,
  closeLabel,
  label,
  onClose,
  subtitle,
  title,
}: SideDrawerProps) {
  const panelRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const restoreTo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    panelRef.current?.focus({ preventScroll: true });
    return () => restoreTo?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  return (
    <aside
      ref={panelRef}
      className={classNames("side-drawer", className)}
      aria-label={label}
      tabIndex={-1}
    >
      <header className="side-drawer-header">
        <div className="side-drawer-heading">
          <h2>{title}</h2>
          {subtitle ? <p>{subtitle}</p> : null}
        </div>
        <div className="side-drawer-actions">
          {actions}
          <Tooltip content={closeLabel}>
            <Button
              className="csg-dialog-close"
              iconOnly
              size="md"
              variant="tertiaryGray"
              aria-label={closeLabel}
              onClick={onClose}
            >
              <X aria-hidden="true" size={18} strokeWidth={2} />
            </Button>
          </Tooltip>
        </div>
      </header>
      <div className="side-drawer-body">{children}</div>
    </aside>
  );
}
