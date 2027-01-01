// Hardening: telling the user about clamped entries and announcing totals.
import { test } from "node:test";
import assert from "node:assert";
import { clampNotice } from "../js/validation.js";
import { totalsAnnouncement } from "../js/planning.js";

test("clampNotice is silent when the stored number is the one typed", () => {
  assert.strictEqual(clampNotice("12", 12), null);
  assert.strictEqual(clampNotice("007", 7), null);
  assert.strictEqual(clampNotice("1.50", 1.5), null);
  assert.strictEqual(clampNotice("", 0), null);
});

test("clampNotice names the limit that was applied", () => {
  assert.strictEqual(clampNotice("-5", 0), "Lowest allowed is 0, so 0 is used.");
  assert.strictEqual(clampNotice("0", 1), "Lowest allowed is 1, so 1 is used.");
  assert.strictEqual(clampNotice("40", 12), "Highest allowed is 12, so 12 is used.");
  assert.strictEqual(clampNotice("5000000", 1000000), "Highest allowed is 1,000,000, so 1,000,000 is used.");
});

test("clampNotice explains empty and unreadable entries", () => {
  assert.strictEqual(clampNotice("", 1), "Left empty, so 1 is used.");
  assert.strictEqual(clampNotice("", 0, { badInput: true }), "Not a number, so 0 is used.");
});

test("totalsAnnouncement gives one sentence with the total and additional value", () => {
  assert.strictEqual(
    totalsAnnouncement({ totalCurrent: 1000, totalAdditional: 250 }),
    "Estimated total value $1,250.00 a year, including $250.00 additional.",
  );
});
