// node tests/speed/lossless-webp.ts <image.png> [<image.png>...]
// Writes a lossless WebP next to each PNG and checks that every pixel is the same.
import { readFile, writeFile } from "node:fs/promises";

import { chromium } from "@playwright/test";

const browser = await chromium.launch({ channel: "chromium" });
try {
  const page = await browser.newPage();
  for (const file of process.argv.slice(2)) {
    const png = (await readFile(file)).toString("base64");
    const { webp, same } = await page.evaluate(async (data) => {
      const pixels = async (url: string) => {
        const image = new Image();
        image.src = url;
        await image.decode();
        const canvas = document.createElement("canvas");
        canvas.width = image.naturalWidth;
        canvas.height = image.naturalHeight;
        const context = canvas.getContext("2d", { willReadFrequently: true });
        if (!context) throw new Error("No canvas");
        context.drawImage(image, 0, 0);
        return { canvas, data: context.getImageData(0, 0, canvas.width, canvas.height).data };
      };
      const before = await pixels(`data:image/png;base64,${data}`);
      // Chromium writes WebP without loss at quality 1.
      const webp = before.canvas.toDataURL("image/webp", 1);
      const after = await pixels(webp);
      return { webp, same: before.data.every((value, i) => value === after.data[i]) };
    }, png);
    if (!same || !webp.startsWith("data:image/webp")) throw new Error(`${file}: the WebP is not the same picture`);
    const body = Buffer.from(webp.slice(webp.indexOf(",") + 1), "base64");
    await writeFile(file.replace(/\.png$/, ".webp"), body);
    console.log(`${file}: ${(await readFile(file)).length} -> ${body.length} bytes, every pixel the same`);
  }
} finally {
  await browser.close();
}
