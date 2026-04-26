import sharp from "sharp";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const svg = await readFile(new URL("../public/icon.svg", import.meta.url));
const sizes = [192, 512];

await Promise.all(
  sizes.map((size) =>
    sharp(svg)
      .resize(size, size)
      .png()
      .toFile(fileURLToPath(new URL(`../public/icon-${size}.png`, import.meta.url)))
  )
);

console.log(`Generated ${sizes.map((size) => `icon-${size}.png`).join(", ")}`);
