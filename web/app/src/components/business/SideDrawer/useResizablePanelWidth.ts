import { useCallback, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from "react";

/** How far one arrow-key press moves the edge. */
const KEYBOARD_STEP = 24;

export type ResizablePanelWidth = {
  clamp: (value: number) => number;
  /** The widest this panel may get, given how much surface must stay visible. */
  containerWidth: number;
  finishResize: () => void;
  handleKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
  handlePointerDown: (event: PointerEvent<HTMLElement>) => void;
  handlePointerMove: (event: PointerEvent<HTMLElement>) => void;
  resizing: boolean;
  width: number;
};

export type ResizablePanelWidthOptions = {
  defaultWidth: number;
  minWidth: number;
  panelRef: RefObject<HTMLElement | null>;
  /** How much of what it covers has to stay visible beside it. */
  reserveWidth: number;
  /** Where to remember the width. Omit to keep it for this mount only. */
  storageKey?: string;
};

/**
 * The left edge of a panel that sits against the right edge of its surface.
 *
 * Three panels resize this way — the drawers, the thread, the activity log —
 * and they had three copies of the same pointer arithmetic, which is how the
 * first two ended up with behaviour the third did not have. The width lives
 * here once.
 *
 * Sizing is bounded at both ends and against the surface rather than the
 * viewport: the panel is positioned inside what it covers, so that is the only
 * width that means anything.
 */
export function useResizablePanelWidth({
  defaultWidth,
  minWidth,
  panelRef,
  reserveWidth,
  storageKey,
}: ResizablePanelWidthOptions): ResizablePanelWidth {
  const dragRef = useRef({ pointerID: -1, startWidth: defaultWidth, startX: 0, latestWidth: defaultWidth });
  const [width, setWidth] = useState(() => readStoredWidth(storageKey, defaultWidth, minWidth));
  const [containerWidth, setContainerWidth] = useState(() => window.innerWidth);
  const [resizing, setResizing] = useState(false);

  const clamp = useCallback(
    (value: number) =>
      Math.round(Math.max(minWidth, Math.min(value, Math.max(minWidth, containerWidth - reserveWidth)))),
    [containerWidth, minWidth, reserveWidth],
  );

  useLayoutEffect(() => {
    const measure = () => {
      const measured = panelRef.current?.parentElement?.getBoundingClientRect().width ?? 0;
      setContainerWidth(measured > 0 ? measured : window.innerWidth);
      setWidth((current) => clamp(current));
    };
    measure();
    const parent = panelRef.current?.parentElement;
    const observer = parent && typeof ResizeObserver !== "undefined" ? new ResizeObserver(measure) : null;
    observer?.observe(parent ?? document.body);
    window.addEventListener("resize", measure);
    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [clamp, panelRef]);

  function remember(next: number) {
    if (!storageKey) {
      return;
    }
    try {
      window.localStorage.setItem(storageKey, String(next));
    } catch {
      // Resizing stays available when browser storage is disabled.
    }
  }

  // Dragging writes on release rather than on every move: the value worth
  // keeping is where the reader let go, not the sixty positions they passed
  // through getting there.
  function finishResize() {
    setResizing(false);
    dragRef.current.pointerID = -1;
    // From the ref, not from `width`: a whole drag can happen between two
    // renders, and the state this closure captured would be where it started.
    remember(dragRef.current.latestWidth);
  }

  function handlePointerDown(event: PointerEvent<HTMLElement>) {
    dragRef.current = { pointerID: event.pointerId, startWidth: width, startX: event.clientX, latestWidth: width };
    event.currentTarget.setPointerCapture(event.pointerId);
    setResizing(true);
  }

  function handlePointerMove(event: PointerEvent<HTMLElement>) {
    if (dragRef.current.pointerID !== event.pointerId) {
      return;
    }
    const next = clamp(dragRef.current.startWidth + dragRef.current.startX - event.clientX);
    dragRef.current.latestWidth = next;
    setWidth(next);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") {
      return;
    }
    event.preventDefault();
    const next = clamp(width + (event.key === "ArrowLeft" ? KEYBOARD_STEP : -KEYBOARD_STEP));
    setWidth(next);
    remember(next);
  }

  return {
    clamp,
    containerWidth,
    finishResize,
    handleKeyDown,
    handlePointerDown,
    handlePointerMove,
    resizing,
    width,
  };
}

function readStoredWidth(storageKey: string | undefined, fallback: number, minWidth: number): number {
  if (!storageKey) {
    return fallback;
  }
  try {
    const value = Number(window.localStorage.getItem(storageKey));
    return Number.isFinite(value) && value >= minWidth ? value : fallback;
  } catch {
    return fallback;
  }
}
