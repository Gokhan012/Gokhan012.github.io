import type { Language } from "../../../content/types";
import { formatDateRange } from "./date";
import { DateRange } from "./DateRange";
import styles from "./ProjectFacts.module.css";

export interface ProjectFactLink {
  href: string;
  label: string;
}

export interface ProjectFactsLabels {
  role: string;
  team: string;
  dates: string;
  /** Needed only together with `links`. */
  links?: string;
  present: string;
}

export interface ProjectFactsProps {
  language: Language;
  role?: string | undefined;
  team?: string | undefined;
  dates?: {
    start?: string | undefined;
    end?: string | undefined;
    ongoing?: boolean | undefined;
  } | undefined;
  links?: readonly ProjectFactLink[] | undefined;
  labels: ProjectFactsLabels;
}

const hasText = (value: string | undefined): value is string => Boolean(value?.trim());

/** Compact description list of project metadata (role, team, dates, links). Returns null when empty. */
export function ProjectFacts({ language, role, team, dates, links, labels }: ProjectFactsProps) {
  const validRole = hasText(role) ? role.trim() : null;
  const validTeam = hasText(team) ? team.trim() : null;
  const hasDates = Boolean(dates && formatDateRange(dates.start, dates.end, dates.ongoing, language));
  const validLinks = (links ?? []).filter((link) => hasText(link.href) && hasText(link.label));

  if (!validRole && !validTeam && !hasDates && validLinks.length === 0) return null;

  return (
    <dl className={styles.list}>
      {validRole && (
        <div className={styles.row}>
          <dt>{labels.role}</dt>
          <dd>{validRole}</dd>
        </div>
      )}
      {validTeam && (
        <div className={styles.row}>
          <dt>{labels.team}</dt>
          <dd>{validTeam}</dd>
        </div>
      )}
      {hasDates && dates && (
        <div className={styles.row}>
          <dt>{labels.dates}</dt>
          <dd>
            <DateRange
              start={dates.start}
              end={dates.end}
              ongoing={dates.ongoing}
              language={language}
              presentLabel={labels.present}
            />
          </dd>
        </div>
      )}
      {validLinks.length > 0 && (
        <div className={styles.row}>
          <dt>{labels.links}</dt>
          <dd>
            <ul className={styles.links}>
              {validLinks.map((link) => (
                <li key={link.href}>
                  <a href={link.href} target="_blank" rel="noopener">
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </dd>
        </div>
      )}
    </dl>
  );
}
