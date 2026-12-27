import { useLayoutEffect, useRef, useState } from "react";

import { useSite } from "../../shell/site";
import demoStyles from "../demo.module.css";
import styles from "./FikseraDemo.module.css";
import { toggleVote, type VoteItem } from "./votes";

export default function FikseraDemo() {
  const { text, playSound } = useSite();
  const copy = text.portfolio.demos.fiksera;

  const [items, setItems] = useState<VoteItem[]>(() =>
    copy.ideas.map((idea) => ({ id: idea.id, votes: idea.votes, voted: false })),
  );

  const rowRefs = useRef<Map<string, HTMLLIElement>>(new Map());
  const buttonRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const prevTopsRef = useRef<Map<string, number> | null>(null);
  const focusedIdRef = useRef<string | null>(null);

  const titleById = new Map(copy.ideas.map((idea) => [idea.id, idea.title]));

  const onVote = (id: string) => {
    const tops = new Map<string, number>();
    for (const [key, node] of rowRefs.current) {
      tops.set(key, node.offsetTop);
    }
    prevTopsRef.current = tops;
    focusedIdRef.current = id;
    setItems((prev) => toggleVote(prev, id));
    playSound("tik");
  };

  useLayoutEffect(() => {
    const prevTops = prevTopsRef.current;
    if (!prevTops) return;
    prevTopsRef.current = null;

    if (focusedIdRef.current) {
      buttonRefs.current.get(focusedIdRef.current)?.focus({ preventScroll: true });
      focusedIdRef.current = null;
    }

    const reducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reducedMotion) return;

    for (const [id, node] of rowRefs.current) {
      const oldTop = prevTops.get(id);
      if (oldTop === undefined) continue;
      const delta = oldTop - node.offsetTop;
      if (delta && typeof node.animate === "function") {
        node.animate([{ transform: `translateY(${delta}px)` }, { transform: "none" }], {
          duration: 380,
          easing: "cubic-bezier(.3,.9,.3,1)",
        });
      }
    }
  }, [items]);

  return (
    <div className={demoStyles.card}>
      <p className={demoStyles.prompt}>{copy.prompt}</p>
      <ol id="fikir" className={styles.list}>
        {items.map((item) => {
          const title = titleById.get(item.id) ?? item.id;
          return (
            <li
              key={item.id}
              ref={(node) => {
                if (node) rowRefs.current.set(item.id, node);
                else rowRefs.current.delete(item.id);
              }}
            >
              <button
                type="button"
                ref={(node) => {
                  if (node) buttonRefs.current.set(item.id, node);
                  else buttonRefs.current.delete(item.id);
                }}
                aria-pressed={item.voted}
                aria-label={`${title}, ${item.votes} ${copy.pointsUnit}`}
                onClick={() => onVote(item.id)}
              >
                <svg viewBox="0 0 20 14" aria-hidden="true">
                  <path d="M3 11l7-8 7 8" />
                </svg>
                <b>{item.votes}</b>
              </button>
              <span>{title}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
