import type { Language } from "../../../content/types";
import { DateRange } from "./DateRange";
import styles from "./ProfileExtras.module.css";

export interface ProfilePhoto {
  src: string;
  width: number;
  height: number;
  alt: string;
}

export interface ProfileLink {
  href: string;
  label: string;
}

export interface LanguageItem {
  name: string;
  level: string;
}

export interface CertificateItem {
  name: string;
  issuer?: string | undefined;
  /** `YYYY` or `YYYY-MM`. */
  date?: string | undefined;
  /** External link or PDF file URL. */
  href?: string | undefined;
  linkLabel?: string | undefined;
}

export interface ProfileExtrasProps {
  language: Language;
  photo?: ProfilePhoto | undefined;
  /** CV link per language; only the active language's CV is rendered. Label must state it is a PDF. */
  cv?: Partial<Record<Language, ProfileLink>> | undefined;
  linkedin?: ProfileLink | undefined;
  lookingFor?: string | undefined;
  languages?: {
    heading: string;
    items: readonly LanguageItem[];
  } | undefined;
  certificates?: {
    heading: string;
    items: readonly CertificateItem[];
  } | undefined;
}

const hasText = (value: string | undefined): value is string => Boolean(value?.trim());

/** Optional profile additions (photo, CV, LinkedIn, looking-for, languages, certificates). */
export function ProfileExtras({
  language,
  photo,
  cv,
  linkedin,
  lookingFor,
  languages,
  certificates,
}: ProfileExtrasProps) {
  const activeCv = cv?.[language];
  const validCv = activeCv && hasText(activeCv.href) && hasText(activeCv.label) ? activeCv : null;
  const validLinkedin = linkedin && hasText(linkedin.href) && hasText(linkedin.label) ? linkedin : null;
  const validPhoto = photo && hasText(photo.src) ? photo : null;
  const validLookingFor = hasText(lookingFor) ? lookingFor.trim() : null;
  const validLanguages =
    languages && hasText(languages.heading)
      ? languages.items.filter((item) => hasText(item.name) && hasText(item.level))
      : [];
  const validCertificates =
    certificates && hasText(certificates.heading)
      ? certificates.items.filter((item) => hasText(item.name))
      : [];

  const hasLinks = Boolean(validCv || validLinkedin);
  const hasIdentity = Boolean(validPhoto || validLookingFor || hasLinks);
  const hasLanguages = validLanguages.length > 0;
  const hasCertificates = validCertificates.length > 0;

  if (!hasIdentity && !hasLanguages && !hasCertificates) return null;

  return (
    <div className={styles.root}>
      {hasIdentity && (
        <div className={styles.identity}>
          {validPhoto && (
            <img
              className={styles.photo}
              src={validPhoto.src}
              width={validPhoto.width}
              height={validPhoto.height}
              alt={validPhoto.alt}
              loading="lazy"
              decoding="async"
            />
          )}
          {(validLookingFor || hasLinks) && (
            <div className={styles.intro}>
              {validLookingFor && <p className={styles.lookingFor}>{validLookingFor}</p>}
              {hasLinks && (
                <div className={styles.links}>
                  {validCv && (
                    <a className={styles.primaryLink} href={validCv.href} target="_blank" rel="noopener">
                      {validCv.label}
                    </a>
                  )}
                  {validLinkedin && (
                    <a className={styles.secondaryLink} href={validLinkedin.href} target="_blank" rel="noopener">
                      {validLinkedin.label}
                    </a>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {hasLanguages && languages && (
        <div className={styles.block}>
          <h3 className={styles.heading}>{languages.heading}</h3>
          <dl className={styles.langList}>
            {validLanguages.map((item) => (
              <div key={item.name} className={styles.langItem}>
                <dt>{item.name}</dt>
                <dd>{item.level}</dd>
              </div>
            ))}
          </dl>
        </div>
      )}

      {hasCertificates && certificates && (
        <div className={styles.block}>
          <h3 className={styles.heading}>{certificates.heading}</h3>
          <ul className={styles.certList}>
            {validCertificates.map((cert) => (
              <li key={`${cert.name}-${cert.issuer ?? ""}-${cert.date ?? ""}`} className={styles.certItem}>
                <div className={styles.certMain}>
                  <span className={styles.certName}>{cert.name}</span>
                  {hasText(cert.issuer) && <span className={styles.certIssuer}>{cert.issuer}</span>}
                </div>
                {(hasText(cert.date) || hasText(cert.href)) && (
                  <div className={styles.certMeta}>
                    {hasText(cert.date) && <DateRange start={cert.date} language={language} />}
                    {hasText(cert.href) && (
                      <a className={styles.certLink} href={cert.href} target="_blank" rel="noopener">
                        {hasText(cert.linkLabel) ? cert.linkLabel : cert.name}
                      </a>
                    )}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
