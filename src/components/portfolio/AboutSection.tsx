import { profile } from "../../content/site";
import { useSite } from "../../shell/site";
import { ProfileExtras } from "./extra/ProfileExtras";
import styles from "./Portfolio.module.css";

export function AboutSection() {
  const { text, language, pick } = useSite();
  const { about, extras } = text.portfolio;
  const { photo, cv, linkedin, lookingFor, languages, certificates } = profile;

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
        <ProfileExtras
          language={language}
          photo={{ ...photo, alt: pick(photo.alt) }}
          cv={{ [language]: { href: cv[language], label: extras.cv } }}
          linkedin={{ href: linkedin, label: extras.linkedin }}
          lookingFor={"text" in lookingFor ? pick(lookingFor.text) : undefined}
          languages={{
            heading: extras.languages,
            items: languages.map(({ name, level }) => ({ name: pick(name), level: pick(level) })),
          }}
          certificates={{
            heading: extras.certificates,
            items: certificates.map(({ name, issuer, date, href, file }) => ({
              name: pick(name),
              issuer: pick(issuer),
              date,
              href: href || file,
              linkLabel: extras.showCertificate,
            })),
          }}
        />
      </div>
    </section>
  );
}
