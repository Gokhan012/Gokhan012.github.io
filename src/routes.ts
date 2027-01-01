import { index, route, type RouteConfig } from "@react-router/dev/routes";

// The dev routes show one part of the page by itself. `npm run dev` has them, a normal build does not.
const withDevRoutes = process.env.NODE_ENV === "development" || process.env.DEV_ROUTES === "1";

export default [
  index("routes/home.tsx"),
  route("en", "routes/home-en.tsx"),
  route("projeler/:slug", "routes/project-tr.tsx"),
  route("en/projects/:slug", "routes/project-en.tsx"),
  ...(withDevRoutes
    ? [
        route("dev/scene", "routes/dev-scene.tsx"),
        route("dev/portfolio", "routes/dev-portfolio.tsx"),
        route("dev/face", "routes/dev-face.tsx"),
      ]
    : []),
] satisfies RouteConfig;
