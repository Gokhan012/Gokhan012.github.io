import { Suspense, useEffect, useRef, useState, type ComponentType, type LazyExoticComponent } from "react";

import demoStyles from "./demo.module.css";

interface LazyDemoProps {
  component: LazyExoticComponent<ComponentType>;
  minHeight: number;
}

/** Loads a demo chunk when its container approaches the viewport, keeping space reserved. */
export function LazyDemo({ component: Component, minHeight }: LazyDemoProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [shouldLoad, setShouldLoad] = useState(
    () => typeof window !== "undefined" && typeof IntersectionObserver === "undefined",
  );

  useEffect(() => {
    if (shouldLoad) return;
    if (typeof IntersectionObserver === "undefined") {
      setShouldLoad(true); // eslint-disable-line react-hooks/set-state-in-effect
      return;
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
      { rootMargin: "300px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [shouldLoad]);

  const fallback = <div className={demoStyles.card} style={{ minHeight }} aria-hidden="true" />;

  if (!shouldLoad) {
    return <div ref={hostRef}>{fallback}</div>;
  }

  return (
    <Suspense fallback={fallback}>
      <Component />
    </Suspense>
  );
}
