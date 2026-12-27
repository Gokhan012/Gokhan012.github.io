import type { Route } from "./+types/project-tr";
import { ProjectPage } from "../components/project/ProjectPage";
import { projectMeta } from "../components/project/meta";

export const meta: Route.MetaFunction = ({ params }) => projectMeta(params.slug, "tr");

export default function ProjectTr({ params }: Route.ComponentProps) {
  return <ProjectPage slug={params.slug} language="tr" />;
}
