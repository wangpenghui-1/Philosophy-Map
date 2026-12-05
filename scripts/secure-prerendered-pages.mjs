// Next emits SRI hashes for external bundles. Its inline hydration scripts are
// specific to each page, so calculate their CSP hashes from the final HTML.
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import htmlParser from "next/dist/compiled/node-html-parser/index.js";
import nextEnv from "@next/env";
import { contentSecurityPolicy } from "../config/content-security-policy.mjs";

process.env.NODE_ENV = "production";
nextEnv.loadEnvConfig(process.cwd());
const dist = path.resolve(".next");
const manifestFile = path.join(dist, "prerender-manifest.json");
const manifest = JSON.parse(await readFile(manifestFile, "utf8"));
const bundles = JSON.parse(await readFile(path.join(dist, "server/subresource-integrity-manifest.json"), "utf8"));
let count = 0;

for (const [route, entry] of Object.entries(manifest.routes)) {
  if (!entry.dataRoute?.endsWith(".rsc")) continue;
  const stem = path.join(dist, "server/app", entry.dataRoute.slice(0, -4));
  let html = await readFile(stem + ".html", "utf8");
  const hashes = new Set();
  for (const script of htmlParser.parse(html).querySelectorAll("script").reverse()) {
    if (script.hasAttribute("src")) {
      const src = script.getAttribute("src").split("?")[0];
      const asset = src.startsWith("/_next/static/") && decodeURIComponent(src.slice("/_next/".length));
      const integrity = bundles[asset];
      if (!/^sha256-[A-Za-z0-9+/]{43}=$/.test(integrity ?? "")) {
        throw new Error(`Missing bundle integrity on ${route}: ${script.getAttribute("src")}`);
      }
      // Some App Router page chunks lack integrity on their initial script tag.
      // Insert from the end backwards to leave inline script bytes untouched.
      if (!script.hasAttribute("integrity")) {
        const offset = script.range[0] + "<script".length;
        html = html.slice(0, offset) + ` integrity="${integrity}"` + html.slice(offset);
      } else if (script.getAttribute("integrity") !== integrity) {
        throw new Error(`Bundle integrity mismatch on ${route}: ${src}`);
      }
      hashes.add(`'${integrity}'`);
    } else {
      const bytes = script.innerHTML.replace(/\r\n?/g, "\n");
      hashes.add(`'sha256-${createHash("sha256").update(bytes).digest("base64")}'`);
    }
  }
  const policy = contentSecurityPolicy([...hashes, "'strict-dynamic'"].join(" "));
  const metaFile = stem + ".meta";
  const meta = JSON.parse(await readFile(metaFile, "utf8"));
  // next start reads the cache entry; the deployment adapter reads the manifest.
  meta.headers = { ...meta.headers, "content-security-policy": policy };
  entry.initialHeaders = { ...entry.initialHeaders, "content-security-policy": policy };
  await writeFile(stem + ".html", html);
  await writeFile(metaFile, JSON.stringify(meta));
  count++;
}
for (const route of ["/", "/knowledge", "/thinker/confucius"]) {
  if (!manifest.routes[route]?.initialHeaders?.["content-security-policy"]) {
    throw new Error(`Expected protected static page: ${route}`);
  }
}
await writeFile(manifestFile, JSON.stringify(manifest));
console.log(`Applied per-page script hashes to ${count} prerendered pages.`);
