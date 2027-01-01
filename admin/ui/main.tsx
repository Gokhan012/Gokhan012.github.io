import { createRoot } from "react-dom/client";

import "./styles/admin.css";
import { App } from "./App.tsx";
import { createHttpClient, readSessionToken } from "./client.ts";
import { createMockClient } from "./mock/client.ts";

const token = readSessionToken();
const allowMock = import.meta.env.DEV && new URLSearchParams(window.location.search).get("mock") === "1";

const rootEl = document.getElementById("root");
if (rootEl) {
  if (!token && !allowMock) {
    createRoot(rootEl).render(
      <main style={{ maxWidth: 560, margin: "12vh auto", padding: 24, display: "grid", gap: 14 }}>
        <h1>Paneli npm run admin ile aç</h1>
        <p>
          Bu sayfa tek başına açılamaz. Terminalde <code>npm run admin</code> komutunu çalıştırdığında panel sana özel
          anahtarla tarayıcıda açılır.
        </p>
      </main>,
    );
  } else {
    const client = allowMock ? createMockClient() : createHttpClient(token);
    createRoot(rootEl).render(<App client={client} />);
  }
}
