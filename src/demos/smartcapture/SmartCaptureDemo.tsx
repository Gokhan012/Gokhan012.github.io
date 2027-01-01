import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";

import { useSite } from "../../shell/site";
import demoStyles from "../demo.module.css";
import {
  computeCrop,
  INITIAL_FRAME,
  moveFrame,
  resizeFrame,
  resizeFrameFromCorner,
  type FrameRect,
} from "./frame";
import styles from "./SmartCaptureDemo.module.css";

interface DragState {
  pointerId: number;
  startX: number;
  startY: number;
  startRect: FrameRect;
  resizing: boolean;
}

const KEY_STEPS: Record<string, readonly [number, number]> = {
  ArrowLeft: [-0.03, 0],
  ArrowRight: [0.03, 0],
  ArrowUp: [0, -0.04],
  ArrowDown: [0, 0.04],
};

export default function SmartCaptureDemo() {
  const { text, playSound } = useSite();
  const copy = text.portfolio.demos.smartCapture;

  const [rect, setRect] = useState<FrameRect>(INITIAL_FRAME);
  const [captured, setCaptured] = useState<{ width: number; height: number } | null>(null);

  const screenRef = useRef<HTMLDivElement>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const dragRef = useRef<DragState | null>(null);

  const onPointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.preventDefault();
    if (dragRef.current) return; // a second finger does not take the frame from the first
    event.currentTarget.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    const target = event.target as HTMLElement;
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      startRect: rect,
      resizing: target.id === "kose",
    };
  };

  const onPointerMove = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const screen = screenRef.current;
    if (!screen || drag?.pointerId !== event.pointerId) return;
    const bounds = screen.getBoundingClientRect();
    const dx = (event.clientX - drag.startX) / bounds.width;
    const dy = (event.clientY - drag.startY) / bounds.height;
    setRect(
      drag.resizing
        ? resizeFrameFromCorner(drag.startRect, dx, dy)
        : moveFrame(drag.startRect, dx, dy),
    );
  };

  const endDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId === event.pointerId) dragRef.current = null;
  };

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = KEY_STEPS[event.key];
    if (!step) return;
    event.preventDefault();
    event.stopPropagation();
    const [dx, dy] = step;
    setRect((prev) => (event.shiftKey ? resizeFrame(prev, dx, dy) : moveFrame(prev, dx, dy)));
  };

  const capture = () => {
    const img = imgRef.current;
    const screen = screenRef.current;
    const canvas = canvasRef.current;
    if (!img || !screen || !canvas || !img.naturalWidth) return;

    const bounds = screen.getBoundingClientRect();
    const crop = computeCrop(rect, bounds.width, bounds.height, img.naturalWidth, img.naturalHeight);
    canvas.width = crop.width;
    canvas.height = crop.height;
    const ctx = canvas.getContext("2d");
    ctx?.drawImage(img, crop.sx, crop.sy, crop.sw, crop.sh, 0, 0, crop.width, crop.height);
    setCaptured({ width: crop.width, height: crop.height });
    if (styles.flash) {
      screen.classList.remove(styles.flash);
      void screen.offsetWidth;
      screen.classList.add(styles.flash);
    }
    playSound("tik");
  };

  return (
    <div className={demoStyles.card} id="scap">
      <div id="ekran" ref={screenRef} className={styles.screen}>
        <img ref={imgRef} src="/scene/oda-pc-d.jpg" alt="" loading="lazy" draggable={false} />
        <div
          id="sec"
          className={styles.selection}
          tabIndex={0}
          role="group"
          aria-label={copy.frameLabel}
          style={{
            left: `${rect.x * 100}%`,
            top: `${rect.y * 100}%`,
            width: `${rect.w * 100}%`,
            height: `${rect.h * 100}%`,
          }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endDrag}
          onPointerCancel={endDrag}
          onLostPointerCapture={endDrag}
          onKeyDown={onKeyDown}
        >
          <i id="kose" className={styles.corner} />
        </div>
      </div>
      <div className={styles.bar}>
        <button type="button" className={demoStyles.primary} id="yakala" onClick={capture}>
          {copy.captureButton}
        </button>
        <p id="kbilgi" aria-live="polite">
          {captured
            ? `${captured.width} × ${captured.height} ${copy.capturedUnit}`
            : copy.hint}
        </p>
      </div>
      <canvas
        id="kesit"
        ref={canvasRef}
        className={styles.result}
        hidden={!captured}
        role="img"
        aria-label={copy.canvasLabel}
      />
    </div>
  );
}
