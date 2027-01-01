import { reactRouter } from "@react-router/dev/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [reactRouter()],
  resolve: {
    // The same three.js from its single files: what the scene does not use is then left out of the download.
    alias: [{ find: /^three$/, replacement: "three/src/Three.js" }],
  },
});
