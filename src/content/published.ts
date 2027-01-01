import { data } from "./raw";
import { publish } from "./project-data";

export const {
  messages,
  sections,
  profile,
  projects,
  quickOrder,
  skillProjectOrder,
  slugs,
  links,
  chapters,
  skills,
  phoneApps,
  phoneTexts,
  crewUpSample,
  slides,
  slideTexts,
  prints,
  codeQuestions,
  codeSample,
  questionTexts,
} = publish(data);
