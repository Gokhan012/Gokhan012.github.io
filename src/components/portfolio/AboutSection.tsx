import { useSite } from "../../shell/site";
import styles from "./Portfolio.module.css";

export function AboutSection() {
  const { text } = useSite();
  const { about } = text.portfolio;

  return (
    <section id="hak" className={styles.section}>
      <div className={styles.inner}>
        <h2>{about.title}</h2>
        <p className={styles.lead}>{about.lead}</p>
        <dl className={styles.facts}>
          {about.facts.map((fact) => (
            <div key={fact.label}>
              <dt>{fact.label}</dt>
              <dd>{fact.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
