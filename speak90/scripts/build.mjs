import { readFileSync, writeFileSync, cpSync, mkdirSync } from "node:fs";

const read = file => readFileSync(file, "utf8");
const html = read("public/index.html").replace(/<!-- include:([\w.]+) -->/g,
  (_, name) => name.endsWith(".woff2") ? readFileSync("public/" + name).toString("base64") : read("public/" + name));
const swCode = read("public/sw.js");
const iconSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512"><rect width="512" height="512" rx="116" fill="#6245d9"/><path fill="#ffffff" fill-opacity=".14" d="M256 76C140 76 72 144 72 246c0 58 20 96 58 134l-12 56 96-28c134 28 226-48 226-162 0-102-76-170-184-170Z"/><path stroke="#ffffff" stroke-width="34" stroke-linecap="round" d="M156 226v60m64-112v164m72-198v232m64-154v80"/></svg>`;
const pagesManifest = JSON.stringify({
  name: "Speak90 · Luyện nói 90 ngày",
  short_name: "Speak90",
  description: "Lộ trình 90 ngày luyện nói tiếng Anh theo CV, JD và công việc thực tế.",
  start_url: "./",
  display: "standalone",
  background_color: "#f6f6fb",
  theme_color: "#6245d9",
  lang: "vi",
  icons: [{ src: "./icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any maskable" }]
});

mkdirSync("dist/server", { recursive: true });
mkdirSync("dist/pages", { recursive: true });
cpSync(".openai/hosting.json", "dist/.openai/hosting.json");
cpSync("drizzle", "dist/drizzle", { recursive: true });
writeFileSync(
  "dist/server/index.js",
  "const page = " + JSON.stringify(html) + ";\nconst swCode = " + JSON.stringify(swCode) + ";\n" + read("worker/index.js")
);
writeFileSync("Speak90.html", html);
writeFileSync("dist/pages/index.html", html);
writeFileSync("dist/pages/manifest.webmanifest", pagesManifest);
writeFileSync("dist/pages/icon.svg", iconSvg);
writeFileSync("dist/pages/sw.js", swCode);
writeFileSync("dist/pages/.nojekyll", "");
