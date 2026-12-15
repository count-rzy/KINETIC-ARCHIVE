// Local preview of the root-domain Cloudflare Pages export. Never fall back to the homepage for a missing asset.
import { createServer } from "node:http";
import { createReadStream, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const prefix = "/";
const port = Number(process.env.PORT || 4173);
const types = {
  html: "text/html; charset=utf-8", js: "text/javascript; charset=utf-8",
  css: "text/css; charset=utf-8", json: "application/json", txt: "text/plain; charset=utf-8",
  svg: "image/svg+xml", webp: "image/webp", png: "image/png", jpg: "image/jpeg",
  woff2: "font/woff2", ico: "image/x-icon",
};
const exportedFiles = () => new Set(readdirSync("out", { recursive: true, withFileTypes: true })
  .filter(entry => entry.isFile())
  .map(entry => join(entry.parentPath, entry.name).replaceAll("\\", "/").slice(4)));
let files = exportedFiles();
let stamp = statSync("out/index.html").mtimeMs;
if (!files.has("index.html")) throw Error("Run npm run build first.");

createServer((req, res) => {
  if (req.method !== "GET" && req.method !== "HEAD") return res.writeHead(405).end();
  let path;
  try { path = decodeURIComponent(new URL(req.url, "http://localhost").pathname); }
  catch { return res.writeHead(400).end(); }
  if (path === prefix.slice(0,-1) || path === prefix + "archive") {
    return res.writeHead(308, { Location: path + "/" }).end();
  }
  const current = statSync("out/index.html", {throwIfNoEntry:false})?.mtimeMs;
  if (!current) return res.writeHead(503).end("Rebuilding");
  if (stamp !== current) { files = exportedFiles(); stamp = current; }
  const relative = path.slice(prefix.length) + (path.endsWith("/") ? "index.html" : "");
  const found = path.startsWith(prefix) && files.has(relative);
  const file = found ? relative : "404.html";
  res.writeHead(found ? 200 : 404, {
    "Content-Type": types[file.split(".").pop()] || "application/octet-stream",
    "Cache-Control": "no-store",
  });
  if (req.method === "HEAD") return res.end();
  createReadStream(join("out", file)).on("error", () => res.destroy()).pipe(res);
}).listen(port, "127.0.0.1", () => console.log("Static preview http://127.0.0.1:" + port + prefix));
