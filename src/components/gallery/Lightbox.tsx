import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

import styles from "./Lightbox.module.css";
import { createSwipeTracker, isViewportZoomed, keyToIndex, lightboxTouchAction, stepIndex } from "./swipe";

export interface GalleryImage {
  src: string;
  width: number;
  height: number;
  alt: string;
}

export interface LightboxLabels {
  dialogLabel: string;
  close: string;
  previous: string;
  next: string;
}

export interface LightboxProps {
  images: readonly GalleryImage[];
  /** Active image index, or `null` when closed. */
  index: number | null;
  onChangeIndex: (nextIndex: number) => void;
  onClose: () => void;
  labels: LightboxLabels;
}

/** Native modal `<dialog>` lightbox with keyboard navigation, single-finger swipe, and pinch-zoom support. */
export function Lightbox({ images, index, onChangeIndex, onClose, labels }: LightboxProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const surfaceRef = useRef<HTMLDivElement>(null);
  const invokerRef = useRef<HTMLElement | null>(null);
  const swipeRef = useRef(
    createSwipeTracker(48, () => isViewportZoomed(typeof window !== "undefined" ? window.visualViewport?.scale : 1)),
  );
  const outsidePressRef = useRef(false);
  const [zoomed, setZoomed] = useState(false);

  const open = index !== null && index >= 0 && index < images.length;
  const active = open ? images[index] : undefined;
  const many = images.length > 1;

  useEffect(() => {
    if (!open) return;
    const vv = window.visualViewport;
    if (!vv) return;
    const syncZoom = () => {
      const next = isViewportZoomed(vv.scale);
      setZoomed(next);
      if (next) swipeRef.current.reset();
    };
    syncZoom();
    vv.addEventListener("resize", syncZoom);
    return () => {
      vv.removeEventListener("resize", syncZoom);
      setZoomed(false);
    };
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      invokerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
      swipeRef.current.reset();
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleClose = () => {
    swipeRef.current.reset();
    onClose();
    const invoker = invokerRef.current;
    invokerRef.current = null;
    if (invoker && document.activeElement === document.body) {
      invoker.focus();
    }
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLDialogElement>) => {
    if (!open || !many) return;
    const next = keyToIndex(event.key, index, images.length);
    if (next === null) return;
    event.preventDefault();
    onChangeIndex(next);
  };

  const isOutsideSurface = (clientX: number, clientY: number) => {
    const surface = surfaceRef.current;
    if (!surface) return false;
    const rect = surface.getBoundingClientRect();
    return clientX < rect.left || clientX > rect.right || clientY < rect.top || clientY > rect.bottom;
  };

  const handleDialogPointerDown = (event: PointerEvent<HTMLDialogElement>) => {
    if ("closedBy" in HTMLDialogElement.prototype) return;
    outsidePressRef.current = isOutsideSurface(event.clientX, event.clientY);
  };

  const handleDialogPointerUp = (event: PointerEvent<HTMLDialogElement>) => {
    if ("closedBy" in HTMLDialogElement.prototype) return;
    if (outsidePressRef.current && isOutsideSurface(event.clientX, event.clientY)) {
      dialogRef.current?.close();
    }
    outsidePressRef.current = false;
  };

  const handleSwipeDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "touch" || !many) return;
    swipeRef.current.down(event.pointerId, event.clientX, event.clientY);
  };

  const handleSwipeMove = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "touch" || !many) return;
    swipeRef.current.move(event.pointerId, event.clientX, event.clientY);
  };

  const handleSwipeUp = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "touch" || !many || !open) return;
    const delta = swipeRef.current.up(event.pointerId, event.clientX, event.clientY);
    if (delta !== 0) onChangeIndex(stepIndex(index, delta, images.length));
  };

  const handleSwipeCancel = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "touch") return;
    swipeRef.current.cancel(event.pointerId);
  };

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-label={labels.dialogLabel}
      onClose={handleClose}
      onKeyDown={handleKeyDown}
      onPointerDown={handleDialogPointerDown}
      onPointerUp={handleDialogPointerUp}
      {...({ closedby: "any" } as Record<string, string>)}
    >
      {active && index !== null && (
        <div
          ref={surfaceRef}
          className={styles.surface}
          style={{ touchAction: lightboxTouchAction(zoomed) }}
          onPointerDown={handleSwipeDown}
          onPointerMove={handleSwipeMove}
          onPointerUp={handleSwipeUp}
          onPointerCancel={handleSwipeCancel}
        >
          <div className={styles.top}>
            <p className={styles.counter} aria-live="polite" aria-atomic="true">
              {`${String(index + 1)} / ${String(images.length)}`}
            </p>
            <button
              type="button"
              className={styles.iconButton}
              aria-label={labels.close}
              autoFocus
              onClick={() => dialogRef.current?.close()}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </div>

          <div className={styles.stage}>
            <figure className={styles.figure}>
              <img
                className={styles.image}
                src={active.src}
                width={active.width}
                height={active.height}
                alt={active.alt}
                decoding="async"
              />
            </figure>

            {many && (
              <div className={styles.navRow}>
                <button
                  type="button"
                  className={`${styles.iconButton} ${styles.prev}`}
                  aria-label={labels.previous}
                  onClick={() => {
                    onChangeIndex(stepIndex(index, -1, images.length));
                  }}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M15 5l-7 7 7 7" />
                  </svg>
                </button>
                <button
                  type="button"
                  className={`${styles.iconButton} ${styles.next}`}
                  aria-label={labels.next}
                  onClick={() => {
                    onChangeIndex(stepIndex(index, 1, images.length));
                  }}
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              </div>
            )}
          </div>

          <p className={styles.caption}>{active.alt}</p>
        </div>
      )}
    </dialog>
  );
}
