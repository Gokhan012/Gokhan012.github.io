import {
  Component,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type LazyExoticComponent,
  type ReactNode,
} from "react";

import { useSite } from "../shell/site";
import demoStyles from "./demo.module.css";
import styles from "./LazyDemo.module.css";

export type LazyDemoKey = "crewup" | "robot" | "fiksera" | "kutu" | "turnike" | "smart";

interface ErrorBoundaryProps {
  fallback: ReactNode;
  children: ReactNode;
}

interface ErrorBoundaryState {
  failed: boolean;
}

class DemoErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { failed: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { failed: true };
  }

  render() {
    if (this.state.failed) return this.props.fallback;
    return this.props.children;
  }
}

interface LazyDemoProps {
  demo: LazyDemoKey;
  component: LazyExoticComponent<ComponentType>;
}

/** Loads a demo chunk when its container approaches the viewport, keeping space reserved. */
export function LazyDemo({ demo, component: DemoComponent }: LazyDemoProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [shouldLoad, setShouldLoad] = useState(false);
  const { text } = useSite();

  useEffect(() => {
    if (shouldLoad) return;
    if (typeof IntersectionObserver === "undefined") {
      const id = window.setTimeout(() => setShouldLoad(true), 0);
      return () => window.clearTimeout(id);
    }
    const el = hostRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoad(true);
          observer.disconnect();
        }
      },
      { rootMargin: "800px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [shouldLoad]);

  const placeholderClass = `${demoStyles.card} ${styles.placeholder} ${styles[demo] ?? ""}`;
  // This prompt takes one or two lines depending on the system's text rendering, so it holds its own place.
  const prompt = demo === "fiksera" && (
    <p className={`${demoStyles.prompt} ${styles.unseen}`}>{text.portfolio.demos.fiksera.prompt}</p>
  );
  const fallback = (
    <div className={placeholderClass} aria-hidden="true">
      {prompt}
    </div>
  );

  if (!shouldLoad) {
    return (
      <div ref={hostRef} className={placeholderClass} aria-hidden="true">
        {prompt}
      </div>
    );
  }

  return (
    <DemoErrorBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <DemoComponent />
      </Suspense>
    </DemoErrorBoundary>
  );
}
