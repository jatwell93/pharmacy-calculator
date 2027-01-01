#!/usr/bin/env node
// Copies only the files the website needs into dist/, which is what Netlify
// publishes, then compiles Tailwind into it. Anything not listed here is never
// served.

const { execFileSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const SITE_FILES = [
  "index.html",
  "css",
  "js",
  "brand-identity/fonts.css",
  "brand-identity/design-tokens.css",
  "brand-identity/logo",
];

const outDir = path.join(__dirname, "dist");
fs.rmSync(outDir, { recursive: true, force: true });

for (const file of SITE_FILES) {
  fs.cpSync(path.join(__dirname, file), path.join(outDir, file), {
    recursive: true,
    // brand-identity/logo holds React sources (Logo.tsx) next to the SVGs;
    // only the SVGs belong on the site.
    filter: (source) => !source.endsWith(".tsx"),
  });
}

execFileSync(
  process.execPath,
  [require.resolve("tailwindcss/lib/cli.js"), "--config", "tailwind.config.js", "--output", "dist/css/tailwind.css", "--minify"],
  { cwd: __dirname, stdio: "inherit" },
);

console.log(`Built site into ${outDir}`);
