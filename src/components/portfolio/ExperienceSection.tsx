import { useSite } from "../../shell/site";
import { DateRange } from "./extra/DateRange";
import styles from "./Portfolio.module.css";

export function ExperienceSection() {
  const { text, language } = useSite();
  const { experience, extras } = text.portfolio;

  return (
    <section id="deneyim" className={`${styles.section} ${styles.lastSection}`}>
      <div className={styles.inner}>
        <h2>{experience.title}</h2>
        {experience.items.map((item) => (
          <article className={styles.school} key={item.title}>
            <div>
              <h3>{item.title}</h3>
              <DateRange
                className={styles.dates}
                start={item.start}
                end={item.end}
                ongoing={item.ongoing}
                language={language}
                presentLabel={extras.present}
              />
              <p>{item.text}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
