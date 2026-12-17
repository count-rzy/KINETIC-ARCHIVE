import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import assert from "node:assert/strict";

const root = "out";
const prefix = "/";
const site = "https://rzy-portfolio.pages.dev/";
const read = name => readFileSync(join(root, name), "utf8");
const checkFile = name => assert.ok(statSync(join(root, name)).isFile(), name);
const requests = new Set();
function check(url, from) {
  if (/^(?:#|https?:|data:)/i.test(url)) return;
  const pathname = new URL(url, site + from).pathname;
  assert.ok(pathname.startsWith(prefix), from + " escapes site root: " + url);
  const name = decodeURIComponent(pathname.slice(prefix.length)) + (pathname.endsWith("/") ? "index.html" : "");
  checkFile(name);
  requests.add(name);
}

for (const name of ["index.html", "archive/index.html", "404.html", ".nojekyll", "icon.svg", "social.png", "robots.txt", "sitemap.xml"]) checkFile(name);
for (const name of readdirSync("public", { recursive: true })) {
  if (statSync(join("public", name)).isFile()) checkFile(name);
}
const files = readdirSync(root, { recursive: true });
for (const rel of files) {
  const file = rel.replaceAll("\\", "/");
  assert.doesNotMatch(file, /(^|\/)(api|prisma|server|legacy)\/|\.db$|\.sqlite$|^\.env/);
  if (file.endsWith(".html")) {
    const html = read(file);
    for (const [, path] of html.matchAll(/(?:href|src)="([^"]+)"/g)) check(path, file);
    for (const [, path] of html.matchAll(/url\(([^)]+)\)/g)) check(path, file);
    if (file === "index.html" || file === "archive/index.html") {
      const route = file.replace("index.html", "");
      assert.ok(html.includes('rel="canonical" href="' + site + route + '"'), "Invalid canonical for " + file);
      assert.ok(html.includes('property="og:image" content="' + site + 'social.png"'));
      assert.ok(html.includes('name="twitter:image" content="' + site + 'social.png"'));
      assert.doesNotMatch(html, /localhost:|127\.0\.0\.1|\/api\/(guestbook|bookmarks)/);
    }
  } else if (file.endsWith(".css")) {
    for (const [, path] of read(file).matchAll(/url\(["']?([^"')]+)["']?\)/g)) check(path, file);
  }
}
const robots = read("robots.txt");
const sitemap = read("sitemap.xml");
assert.ok(robots.includes("Sitemap: " + site + "sitemap.xml"), "Robots sitemap declaration is missing");
for (const url of [site, site + "archive/"]) {
  assert.ok(sitemap.includes("<loc>" + url + "</loc>"), "Missing sitemap URL: " + url);
}
const home = read("index.html");
assert.ok(home.includes("application/ld+json") && home.includes("ProfilePage") && home.includes("count-rzy"), "Missing identity structured data");
assert.ok(home.includes('href="' + prefix + 'archive/"'));
assert.ok(read("archive/index.html").includes('href="' + prefix + '#lab"'));
console.log("PASS static routes, metadata, public assets and " + requests.size + " local references under " + prefix);
