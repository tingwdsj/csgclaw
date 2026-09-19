import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { X } from "lucide-react";
import { Button, Tooltip } from "@/components/ui";
import { SIDE_DRAWER_WIDTH_STORAGE_PREFIX } from "@/shared/storage/keys";
import { classNames } from "@/shared/lib/classNames";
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
  const resizeRef = useRef({ pointerID: -1, startWidth: defaultWidth, startX: 0, latestWidth: defaultWidth });
  const [width, setWidth] = useState(() => readStoredWidth(resizeKey, defaultWidth));
  const [containerWidth, setContainerWidth] = useState(() => window.innerWidth);
  const [resizing, setResizing] = useState(false);

  const clampWidth = useCallback(
    (value: number) =>
      Math.round(
        Math.max(MIN_DRAWER_WIDTH, Math.min(value, Math.max(MIN_DRAWER_WIDTH, containerWidth - MIN_REMAINING_WIDTH))),
      ),
    [containerWidth],
  );

  useLayoutEffect(() => {
    const measure = () => {
      const measured = panelRef.current?.parentElement?.getBoundingClientRect().width ?? 0;
      const next = measured > 0 ? measured : window.innerWidth;
      setContainerWidth(next);
      setWidth((current) => clampWidth(current));
    };
    measure();
    const parent = panelRef.current?.parentElement;
    const observer = parent && typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    if (parent) {
      observer?.observe(parent);
    }
    window.addEventListener("resize", measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [clampWidth]);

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

  function rememberWidth(next: number) {
    try {
      window.localStorage.setItem(`${SIDE_DRAWER_WIDTH_STORAGE_PREFIX}.${resizeKey}`, String(next));
    } catch {
      // Resizing stays available when browser storage is disabled.
    }
  }

  function commitWidth(next: number) {
    setWidth(next);
    rememberWidth(next);
  }

  // Dragging writes on release rather than on every move: the value that is
  // worth keeping is where the reader let go, not the 60 positions they passed
  // through on the way there.
  function finishResize() {
    setResizing(false);
    resizeRef.current.pointerID = -1;
    // Read from the ref, not from `width`: a whole drag can happen between two
    // renders, and the state this closure captured would be where it started.
    rememberWidth(resizeRef.current.latestWidth);
  }

  function handleResizePointerDown(event: PointerEvent<HTMLDivElement>) {
    resizeRef.current = { pointerID: event.pointerId, startWidth: width, startX: event.clientX, latestWidth: width };
    event.currentTarget.setPointerCapture(event.pointerId);
    setResizing(true);
  }

  function handleResizePointerMove(event: PointerEvent<HTMLDivElement>) {
    if (resizeRef.current.pointerID !== event.pointerId) {
      return;
    }
    const next = clampWidth(resizeRef.current.startWidth + resizeRef.current.startX - event.clientX);
    resizeRef.current.latestWidth = next;
    setWidth(next);
  }

  function handleResizeKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") {
      return;
    }
    event.preventDefault();
    commitWidth(clampWidth(width + (event.key === "ArrowLeft" ? 24 : -24)));
  }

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
        style={{ "--side-drawer-width": `${width}px` } as React.CSSProperties}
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
          onKeyDown={handleResizeKeyDown}
          onPointerCancel={finishResize}
          onPointerDown={handleResizePointerDown}
          onPointerMove={handleResizePointerMove}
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

function readStoredWidth(key: string, fallback: number): number {
  try {
    const value = Number(window.localStorage.getItem(`${SIDE_DRAWER_WIDTH_STORAGE_PREFIX}.${key}`));
    return Number.isFinite(value) && value >= MIN_DRAWER_WIDTH ? value : fallback;
  } catch {
    return fallback;
  }
}
