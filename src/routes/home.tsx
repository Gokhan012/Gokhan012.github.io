import type { Route } from "./+types/home";
import { Header } from "../components/header/Header";
import { Portfolio } from "../components/portfolio/Portfolio";
import { QuickView } from "../components/quick-view/QuickView";
import { FirstScreen } from "../components/stage/FirstScreen";
import { defaultLanguage, messages } from "../content/site";
import { SiteProvider } from "../shell/SiteProvider";

const ADDRESS = "https://gokhan012.github.io/";

// The scene writes with these fonts too. Measured on a slow line (tests/speed/measure.ts) it is there over a second
// earlier with them in front; the text itself is painted at the same time with or without.
export const links: Route.LinksFunction = () =>
  ["saira-latin", "saira-turkish", "saira-condensed-700-latin"].map((name) => ({
    rel: "preload",
    as: "font",
    type: "font/woff2",
    href: `/fonts/${name}.woff2`,
    crossOrigin: "anonymous",
  }));

export const meta: Route.MetaFunction = () => {
  const { title, description } = messages[defaultLanguage].shell;
  return [
    { title },
    { name: "description", content: description },
    { name: "theme-color", content: "#0d1c19" },
    { tagName: "link", rel: "canonical", href: ADDRESS },
    { property: "og:type", content: "website" },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:url", content: ADDRESS },
    { property: "og:image", content: `${ADDRESS}images/kapak.jpg` },
    { property: "og:image:width", content: "1200" },
    { property: "og:image:height", content: "630" },
    { property: "og:locale", content: "tr_TR" },
    { name: "twitter:card", content: "summary_large_image" },
  ];
};

export default function Home() {
  return (
    <SiteProvider>
      <Header />
      <FirstScreen />
      <Portfolio />
      <QuickView />
    </SiteProvider>
  );
}
