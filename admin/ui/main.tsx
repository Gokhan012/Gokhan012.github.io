import { createRoot } from "react-dom/client";

import "./styles/admin.css";
import { App } from "./App.tsx";
import { createHttpClient, readSessionToken } from "./client.ts";
import { createMockClient } from "./mock/client.ts";

const token = readSessionToken();
const useMock = new URLSearchParams(window.location.search).get("mock") === "1" || !token;
const client = useMock ? createMockClient() : createHttpClient(token);

const rootEl = document.getElementById("root");
if (rootEl) {
  createRoot(rootEl).render(<App client={client} />);
}
