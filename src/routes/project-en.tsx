import type { Route } from "./+types/project-en";
import { ProjectPage } from "../components/project/ProjectPage";
import { projectMeta } from "../components/project/meta";

export const meta: Route.MetaFunction = ({ params }) => projectMeta(params.slug, "en");

export default function ProjectEn({ params }: Route.ComponentProps) {
  return <ProjectPage slug={params.slug} language="en" />;
}
