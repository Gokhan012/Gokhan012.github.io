import { useEffect, useRef } from "react";

import type { DriveKey, FetchItem } from "../../scene/contract";
import { useSite } from "../../shell/site";
import { useStage, useStageState } from "../../shell/stage/use-stage";
import styles from "./DrivePanel.module.css";
import { Icon } from "./icons";

const KEYS: readonly { key: DriveKey; icon: "up" | "left" | "down" | "right" }[] = [
  { key: "forward", icon: "up" },
  { key: "left", icon: "left" },
  { key: "back", icon: "down" },
  { key: "right", icon: "right" },
];
const ITEMS: readonly FetchItem[] = ["can", "elma", "bardak"];

/** Drive the robot with arrows or let it fetch things. */
export function DrivePanel() {
  const { text } = useSite();
  const stage = useStage();
  const camera = useRef<HTMLParagraphElement>(null);
  const open = useStageState((state) => state.view === "drive");
  const { says, busy, items } = useStageState((state) => state.drive);
  const pressed = useStageState((state) => state.keys);
  const copy = text.shell.robot;
  const left = ITEMS.filter((item) => items[item] === "floor").length;
  const fetchText = busy
    ? copy.working
    : left === 0
      ? copy.startAgain
      : left === ITEMS.length
        ? copy.fetchAll
        : copy.fetchRest;

  useEffect(() => {
    stage.attach("camera", camera.current);
    return () => {
      stage.attach("camera", null);
    };
  }, [stage]);

  return (
    <>
      <div id="drive" className={`${styles.panel} ${open ? styles.open : ""}`} role="group" aria-label={copy.drive}>
        <div className={styles.keys}>
          {KEYS.map(({ key, icon }) => {
            const release = () => {
              stage.press(key, false);
            };
            return (
              <button
                key={key}
                type="button"
                className={`${styles[key]} ${pressed[key] ? styles.pressed : ""}`}
                aria-label={copy[key]}
                onPointerDown={(event) => {
                  event.preventDefault();
                  // Without capture a finger that slides off the button would leave the robot driving.
                  event.currentTarget.setPointerCapture(event.pointerId);
                  stage.press(key, true);
                }}
                onPointerUp={release}
                onPointerCancel={release}
                onLostPointerCapture={release}
                onBlur={release}
                onContextMenu={(event) => {
                  event.preventDefault();
                }}
              >
                <Icon name={icon} />
              </button>
            );
          })}
        </div>
        <div className={styles.actions}>
          <div className={styles.items} role="group" aria-label={copy.fetchLabel}>
            {ITEMS.map((item) => (
              <button
                key={item}
                type="button"
                data-it={item}
                className={items[item] === "basket" ? styles.fetched : undefined}
                disabled={busy || items[item] !== "floor"}
                onClick={() => {
                  stage.fetch(item);
                }}
              >
                {copy.items[item]}
              </button>
            ))}
          </div>
          <button
            type="button"
            id="fetch"
            disabled={busy}
            onClick={() => {
              stage.fetch();
            }}
          >
            {fetchText}
          </button>
          <p id="dsay" aria-live="polite">
            {copy.says[says]}
          </p>
        </div>
      </div>
      <p ref={camera} id="gor" className={`${styles.camera} ${open ? styles.looking : ""}`} />
    </>
  );
}
