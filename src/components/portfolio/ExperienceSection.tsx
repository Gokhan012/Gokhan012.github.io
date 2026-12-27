import { useSite } from "../../shell/site";
import styles from "./Portfolio.module.css";

export function ExperienceSection() {
  const { text } = useSite();
  const { experience } = text.portfolio;

  return (
    <section id="deneyim" className={`${styles.section} ${styles.lastSection}`}>
      <div className={styles.inner}>
        <h2>{experience.title}</h2>
        {experience.items.map((item) => (
          <article className={styles.school} key={item.title}>
            <div>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
