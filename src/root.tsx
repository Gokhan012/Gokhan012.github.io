import type { ReactNode } from "react";
import { Links, Meta, Outlet, Scripts, ScrollRestoration, useLocation } from "react-router";

import { defaultLanguage } from "./content/site";
import "./styles/global.css";

/**
 * `ScrollRestoration` brings a reloaded page back to its place at once, but switches the browser's own memory off only
 * after hydration. Until then Safari's engine puts its older position on top when the reload follows soon after scrolling.
 */
const OWN_SCROLL_POSITION = 'history.scrollRestoration="manual"';

export function Layout({ children }: { children: ReactNode }) {
  const english = /^\/en(\/|$)/.test(useLocation().pathname);
  return (
    <html lang={english ? "en" : defaultLanguage}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <link rel="icon" href="/simge.svg" type="image/svg+xml" />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <script dangerouslySetInnerHTML={{ __html: OWN_SCROLL_POSITION }} />
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function Root() {
  return <Outlet />;
}
