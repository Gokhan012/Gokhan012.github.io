import type { Route } from "./+types/home";
import { defaultLanguage, messages } from "../content/site";
import styles from "./home.module.css";

const text = messages[defaultLanguage];

export const meta: Route.MetaFunction = () => [
  { title: text.title },
  { name: "description", content: text.description },
];

export default function Home() {
  return (
    <main className={styles.page}>
      <h1>{text.title}</h1>
      <p>{text.intro}</p>
    </main>
  );
}
