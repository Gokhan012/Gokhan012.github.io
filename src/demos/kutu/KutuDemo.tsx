import { useState } from "react";

import { useSite } from "../../shell/site";
import demoStyles from "../demo.module.css";
import styles from "./KutuDemo.module.css";

export default function KutuDemo() {
  const { text, boxLocked, toggleBox, playSound } = useSite();
  const copy = text.portfolio.demos.kutu;
  const [message, setMessage] = useState("");

  const handleToggle = () => {
    toggleBox();
    playSound("kilit");
  };

  return (
    <div
      id="kutu"
      className={`${demoStyles.card} ${styles.kutu} ${boxLocked ? styles.locked : ""}`}
    >
      <div className={styles.body}>
        <i className={styles.lid} />
        <div className={styles.lcd}>
          <span id="lcd1">{boxLocked ? copy.lockedLine : copy.unlockedLine}</span>
          <span id="lcd2">{message || copy.defaultMessage}</span>
        </div>
        <i className={styles.padlock} />
      </div>
      <div className={styles.controls}>
        <label htmlFor="lcdin">{copy.inputLabel}</label>
        <input
          id="lcdin"
          maxLength={16}
          autoComplete="off"
          placeholder={copy.placeholder}
          value={message}
          onChange={(event) => setMessage(event.target.value.slice(0, 16))}
        />
        <button type="button" className={demoStyles.primary} id="kilitle" onClick={handleToggle}>
          {boxLocked ? copy.unlock : copy.lock}
        </button>
      </div>
    </div>
  );
}
