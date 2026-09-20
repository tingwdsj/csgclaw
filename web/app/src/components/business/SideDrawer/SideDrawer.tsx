import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { X } from "lucide-react";
import { Button, Tooltip } from "@/components/ui";
import { SIDE_DRAWER_WIDTH_STORAGE_PREFIX } from "@/shared/storage/keys";
import { classNames } from "@/shared/lib/classNames";
import { useResizablePanelWidth } from "./useResizablePanelWidth";
import "./SideDrawer.css";

const MIN_DRAWER_WIDTH = 360;
/** Enough of the conversation stays visible to keep it a drawer, not a page. */
const MIN_REMAINING_WIDTH = 240;

export type SideDrawerProps = {
  /** Sits between the heading and the close button. */
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  /** The close button's name — not the same thing as the panel's. */
  closeLabel: string;
  /** Starting width, before the reader has dragged anything. */
  defaultWidth?: number;
  /** The panel's accessible name, for when the heading is not literal text. */
  label: string;
  onClose: () => void;
  /**
   * Gives this drawer its own remembered width. Drawers hold different things
   * — a file browser wants more room than a checklist — so one shared width
   * would make resizing one resize them all.
   */
  resizeKey?: string;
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
 * What it covers is still there, and still yours to dismiss: clicking beside
 * the panel closes it, as does Esc. Focus moves in on open and back to wherever
 * it came from on close, so it is reachable and leavable without a mouse. The
 * left edge drags.
 */
export function SideDrawer({
  actions,
  children,
  className,
  closeLabel,
  defaultWidth = 520,
  label,
  onClose,
  resizeKey = "default",
  subtitle,
  title,
}: SideDrawerProps) {
  const panelRef = useRef<HTMLElement | null>(null);
  const { containerWidth, finishResize, handleKeyDown, handlePointerDown, handlePointerMove, resizing, width } =
    useResizablePanelWidth({
      defaultWidth,
      minWidth: MIN_DRAWER_WIDTH,
      panelRef,
      reserveWidth: MIN_REMAINING_WIDTH,
      storageKey: `${SIDE_DRAWER_WIDTH_STORAGE_PREFIX}.${resizeKey}`,
    });

  useEffect(() => {
    const restoreTo = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    panelRef.current?.focus({ preventScroll: true });
    return () => restoreTo?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    const handler = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [onClose]);

  return (
    <>
      {/* Invisible, but it is what makes clicking beside the panel mean "close
          this" — the conversation underneath is still legible, which is the
          whole point of a drawer over a modal. */}
      <div className="side-drawer-backdrop" onClick={onClose} />
      <aside
        ref={panelRef}
        className={classNames("side-drawer", resizing && "is-resizing", className)}
        aria-label={label}
        style={{ "--side-drawer-width": `${width}px` } as CSSProperties}
        tabIndex={-1}
      >
        <div
          className="side-drawer-resize-handle"
          role="separator"
          tabIndex={0}
          aria-label={label}
          aria-orientation="vertical"
          aria-valuemin={MIN_DRAWER_WIDTH}
          aria-valuemax={Math.max(MIN_DRAWER_WIDTH, containerWidth - MIN_REMAINING_WIDTH)}
          aria-valuenow={width}
          onKeyDown={handleKeyDown}
          onPointerCancel={finishResize}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishResize}
        />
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
    </>
  );
}

