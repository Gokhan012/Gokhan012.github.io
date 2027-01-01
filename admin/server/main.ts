import { execFile } from "node:child_process";
import { fileURLToPath } from "node:url";
import { startAdmin } from "./server.ts";
import { startPreview } from "./preview.ts";

const root = fileURLToPath(new URL("../../", import.meta.url));
const server = await startAdmin(root, startPreview);
console.log("Yerel yönetim paneli (bu adresi paylaşmayın):", server.url);
const open =
  process.platform === "win32"
    ? ["rundll32.exe", "url.dll,FileProtocolHandler"]
    : process.platform === "darwin"
      ? ["open"]
      : ["xdg-open"];
execFile(open[0] ?? "xdg-open", [...open.slice(1), server.url], { windowsHide: true }, (error) => {
  if (error) console.log("Adresi tarayıcıda açın.");
});
for (const signal of ["SIGINT", "SIGTERM"] as const)
  process.once(signal, () => {
    void server.close();
  });
