import { canAsk } from "../../content/laptop-slides";
import { codeQuestions } from "../../content/code-questions";
import { phoneApps } from "../../content/phone-apps";
import type { PhoneAppId } from "../../scene/contract";
import { useSite } from "../../shell/site";
import { useStage, useStageState } from "../../shell/stage/use-stage";
import { Icon } from "./icons";
import styles from "./StopTexts.module.css";

const APPS = Object.keys(phoneApps) as PhoneAppId[];

/** Title, text and buttons of each stop. Only the chosen stop is visible. */
export function StopTexts() {
  const { text, pick, setQuickViewOpen } = useSite();
  const stage = useStage();
  const goal = useStageState((state) => state.goal);
  const { shell } = text;
  const at = (stop: number) => `${styles.stop} ${goal === stop ? styles.on : ""}`;

  return (
    <main id="ust" className={styles.texts}>
      <section id="kart" className={at(0)}>
        <div className={styles.say}>
          <h1>{shell.title}</h1>
          <p>{shell.intro}</p>
          <button
            type="button"
            className={`${styles.quick} ozetac`}
            onClick={(event) => {
              // Safari does not focus a button that is tapped; the quick view gives the focus back to it.
              event.currentTarget.focus();
              setQuickViewOpen(true);
            }}
          >
            {shell.quickView}
          </button>
        </div>
      </section>
      <section id="telefon" className={at(1)}>
        <div className={styles.say}>
          <h2>{shell.phone.title}</h2>
          {APPS.length > 0 && <p>{shell.phone.text}</p>}
          <div id="apps" className={styles.apps}>
            {APPS.map((id) => (
              <button
                key={id}
                type="button"
                id={`app-${id}`}
                onClick={() => {
                  stage.openApp(id);
                }}
              >
                {phoneApps[id] && pick(phoneApps[id].name)}
              </button>
            ))}
          </div>
        </div>
      </section>
      <section id="robot" className={at(2)}>
        <div className={styles.say}>
          <h2>{shell.robot.title}</h2>
          <p>{shell.robot.text}</p>
          <button
            type="button"
            id="tofaces"
            onClick={() => {
              stage.openView("face");
            }}
          >
            {shell.robot.showAnimations}
          </button>{" "}
          <button
            type="button"
            id="todrive"
            onClick={() => {
              stage.openView("drive");
            }}
          >
            {shell.robot.drive}
          </button>
        </div>
      </section>
      <section id="pc" className={at(3)}>
        <LaptopText />
      </section>
    </main>
  );
}

function LaptopText() {
  const { text, pick } = useSite();
  const stage = useStage();
  const project = useStageState((state) => state.project);
  const close = useStageState((state) => state.view === "laptop");
  const question = useStageState((state) => state.question);
  const asked = question ? codeQuestions[question.index] : undefined;
  const copy = text.shell.laptop;

  return (
    <div className={styles.say}>
      <h2>{copy.title}</h2>
      <div id="work" className={styles.work} aria-live="polite">
        <button
          type="button"
          id="wprev"
          aria-label={copy.previousProject}
          onClick={() => {
            stage.stepProject(-1);
          }}
        >
          <Icon name="left" />
        </button>
        <p>
          <b>{pick(project.title)}</b>
          <span>{`${pick(project.summary)}.`}</span>
        </p>
        <button
          type="button"
          id="wnext"
          aria-label={copy.nextProject}
          onClick={() => {
            stage.stepProject(1);
          }}
        >
          <Icon name="right" />
        </button>
      </div>
      <button
        type="button"
        id="topc"
        onClick={() => {
          if (close) stage.closeView();
          else stage.openView("laptop");
        }}
      >
        {close ? copy.zoomOut : copy.details}
      </button>{" "}
      {canAsk && (
        <>
          <button
            type="button"
            id="totry"
            onClick={() => {
              stage.ask(0);
            }}
          >
            {copy.ask}
          </button>
          <div id="ask" className={styles.ask}>
            <div className={styles.questions}>
              {codeQuestions.map((entry, i) => (
                <button
                  key={entry.question.tr}
                  type="button"
                  aria-pressed={question?.index === i}
                  onClick={() => {
                    stage.ask(i);
                  }}
                >
                  {pick(entry.question)}
                </button>
              ))}
            </div>
            <p id="asay" className={styles.answer} aria-live="polite">
              {asked && (question?.answered ? pick(asked.longAnswer) : copy.gathering)}
            </p>
            <p className={styles.note}>{copy.sampleNote}</p>
          </div>
        </>
      )}
    </div>
  );
}
