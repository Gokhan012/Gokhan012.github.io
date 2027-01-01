import { phoneApps, phoneTexts } from "../../content/phone-apps";
import { useSite } from "../../shell/site";
import { useStageState } from "../../shell/stage/use-stage";
import styles from "./FirstScreen.module.css";

/** The text on the 3D phone's screen, for screen readers. */
export function AppText() {
  const { text, pick } = useSite();
  const open = useStageState((state) => state.app);
  let says = text.shell.phone.homeScreen;
  const app = open && phoneApps[open.id];
  if (open && app) {
    const { name, kind, description, points, tools, state, about } = app;
    says =
      open.page === "about"
        ? [pick(name), pick(phoneTexts.about), ...about.map((part) => `${pick(part.title)} ${pick(part.text)}`)].join(
            ". ",
          )
        : [pick(name), pick(kind), pick(description), ...points.map(pick), pick(tools), pick(state)].join(". ");
  }
  return (
    <p id="appsay" className="sr-only" aria-live="polite">
      {says}
    </p>
  );
}

/** What just happened on the board. */
export function BoardNews() {
  const { text } = useSite();
  const news = useStageState((state) => state.news);
  const copy = text.shell.board;
  const texts = {
    locked: [copy.locked, copy.byBluetooth],
    unlocked: [copy.unlocked, copy.byBluetooth],
    restarted: [copy.restarted, copy.fromStart],
    running: [copy.running, copy.lights],
  };
  const [title, detail] = news ? texts[news.text] : [];
  return (
    <p id="toast" className={styles.news} role="status" data-news={news?.shown ? "shown" : undefined}>
      <b>{title}</b>
      <span>{detail}</span>
    </p>
  );
}
