import type { Route } from "./+types/home";
import { Portfolio } from "../components/portfolio/Portfolio";
import { QuickView } from "../components/quick-view/QuickView";
import { defaultLanguage, messages } from "../content/site";
import { useSite } from "../shell/site";
import { SiteProvider } from "../shell/SiteProvider";
import styles from "./home.module.css";

export const meta: Route.MetaFunction = () => [
  { title: messages[defaultLanguage].shell.title },
  { name: "description", content: messages[defaultLanguage].shell.description },
];

function FirstScreen() {
  const { text } = useSite();
  return (
    <main className={styles.page}>
      <h1>{text.shell.title}</h1>
      <p>{text.shell.intro}</p>
    </main>
  );
}

export default function Home() {
  return (
    <SiteProvider>
      <FirstScreen />
      <Portfolio />
      <QuickView />
    </SiteProvider>
  );
}
