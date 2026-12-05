import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

const dist = join(process.cwd(), "dist");
const htmlPath = join(dist, "index.html");
function fail(message) {
  console.error("Build verification failed:", message);
  process.exit(1);
}
if (!existsSync(htmlPath)) fail("dist/index.html is missing.");
const html = readFileSync(htmlPath, "utf8");
const base = "/RdPayne6-Audio-Intelligence/";
const js = html.match(/src="([^"]+\.js)"/);
const css = html.match(/href="([^"]+\.css)"/);
if (!js) fail("No compiled JavaScript entry was found.");
if (!css) fail("No compiled stylesheet was found.");
if (!js[1].startsWith(base) || !css[1].startsWith(base)) fail("Asset paths do not include the GitHub Pages base path.");
for (const asset of [js[1], css[1]]) {
  const relativePath = asset.slice(base.length);
  if (!existsSync(join(dist, relativePath))) fail("Missing built asset: " + asset);
}
console.log("Production output verified: HTML, JavaScript, CSS and GitHub Pages asset paths are present.");
