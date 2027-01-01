/* global module */
// Compiled into dist/css/tailwind.css by build.js.
module.exports = {
  // Class names are found by scanning these files, so keep them whole in JS strings.
  content: ["./index.html", "./js/**/*.js"],
  theme: {
    extend: {
      // Values come from brand-identity/design-tokens.css
      colors: {
        brand: { teal: "var(--color-teal)", amber: "var(--color-amber)", navy: "var(--ink)" },
        ink: { muted: "var(--ink-muted)", meta: "var(--ink-meta)", subtle: "var(--ink-subtle)" },
        surface: { 2: "var(--surface-2)", 3: "var(--surface-3)" },
        hairline: "var(--hairline-strong)",
        success: "var(--color-success-strong)",
        critical: "var(--color-critical)",
      },
      borderRadius: { md: "var(--radius-md)", lg: "var(--radius-lg)" },
      fontFamily: {
        sans: ["var(--font-body)"],
        display: ["var(--font-display)"],
        heading: ["var(--font-heading)"],
        mono: ["var(--font-mono)"],
      },
    },
  },
};
