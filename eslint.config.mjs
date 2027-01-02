import js from "@eslint/js";
import globals from "globals";
import json from "@eslint/json";
import css from "@eslint/css";
import { defineConfig, globalIgnores } from "eslint/config";

// Files that run in Node rather than the browser.
const NODE_FILES = ["build.js", "tailwind.config.js", "dev/**/*.js", "test/**/*.js", "brand-identity/setup.mjs"];

export default defineConfig([
  // Build output and local tool directories (node_modules and .git are ignored by default).
  globalIgnores(["dist/", ".agents/", ".claude/", ".netlify/", "package-lock.json"]),
  { files: ["**/*.{js,mjs,cjs}"], plugins: { js }, extends: ["js/recommended"] },
  { files: ["**/*.{js,mjs,cjs}"], ignores: NODE_FILES, languageOptions: { globals: globals.browser } },
  { files: NODE_FILES, languageOptions: { globals: globals.node } },
  // build.js, dev/ and tailwind.config.js use require(); test/ and setup.mjs use import.
  { files: ["build.js", "tailwind.config.js", "dev/**/*.js"], languageOptions: { sourceType: "commonjs" } },
  { files: ["**/*.json"], plugins: { json }, language: "json/json", extends: ["json/recommended"] },
  { files: ["**/*.jsonc"], plugins: { json }, language: "json/jsonc", extends: ["json/recommended"] },
  {
    files: ["**/*.css"],
    plugins: { css },
    language: "css/css",
    extends: ["css/recommended"],
    rules: {
      // Design tokens are defined in brand-identity/, which a per-file lint cannot see.
      "css/no-invalid-properties": ["error", { allowUnknownVariables: true }],
      // Print and reduced-motion styles override utilities with !important on purpose.
      "css/no-important": "off",
      // :has(), subgrid, content-visibility and the like are progressive enhancements.
      "css/use-baseline": "off",
    },
  },
]);
