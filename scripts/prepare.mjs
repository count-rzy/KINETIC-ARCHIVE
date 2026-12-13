import { closeSync, openSync, existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { execFileSync } from "node:child_process";

// Open in append mode so SQLite has a file on first launch. Never truncate existing data.
closeSync(openSync("prisma/dev.db", "a"));
if (process.platform === "win32") {
  const engines = resolve("node_modules/@prisma/engines");
  for (const [key, binary] of Object.entries({
    PRISMA_SCHEMA_ENGINE_BINARY: "schema-engine-windows.exe",
    PRISMA_QUERY_ENGINE_LIBRARY: "query_engine-windows.dll.node",
  })) {
    if (existsSync(resolve(engines, binary))) process.env[key] ??= resolve(engines, binary);
  }
}
const prisma = (...args) => execFileSync(process.execPath,
  ["node_modules/prisma/build/index.js", ...args], { stdio: "inherit" });
const cache = "node_modules/.prisma/client/schema.prisma";
if (!existsSync(cache) || !readFileSync(cache).equals(readFileSync("prisma/schema.prisma"))) prisma("generate");
prisma("db", "push", "--skip-generate");
