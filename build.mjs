import { cp, mkdir, rm } from "node:fs/promises";

await rm("dist", { recursive: true, force: true });
await mkdir("dist", { recursive: true });
for (const file of ["index.html", "styles.css", "game.js", "manifest.webmanifest", "sw.js", "favicon.svg"]) {
  await cp(file, `dist/${file}`);
}
await cp("store-assets/app-icon-512.png", "dist/app-icon-512.png");
console.log("Built Sugar Splash to dist/");
