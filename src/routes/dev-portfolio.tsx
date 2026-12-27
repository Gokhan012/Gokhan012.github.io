import { Portfolio } from "../components/portfolio/Portfolio";
import { QuickView } from "../components/quick-view/QuickView";
import { SiteProvider } from "../shell/SiteProvider";

/** Development only: the sections below the first screen by themselves. */
export default function DevPortfolio() {
  return (
    <SiteProvider>
      <Portfolio />
      <QuickView />
    </SiteProvider>
  );
}
