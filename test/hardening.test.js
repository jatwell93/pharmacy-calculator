// Hardening: telling the user about clamped entries and announcing totals.
import { test } from "node:test";
import assert from "node:assert";
import { clampNotice, readPreference } from "../js/validation.js";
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

test("readPreference keeps usable entries without comment", () => {
  assert.deepStrictEqual(readPreference("20000", 15000), { value: 20000, message: null });
  assert.deepStrictEqual(readPreference("1e3", 12, { whole: true }), { value: 1000, message: null });
});

test("readPreference says when the default stands in", () => {
  assert.deepStrictEqual(readPreference("0", 15000), { value: 15000, message: "Must be more than 0, so 15,000 is used." });
  assert.deepStrictEqual(readPreference("-3", 12, { whole: true }), { value: 12, message: "Must be at least 1, so 12 is used." });
  assert.deepStrictEqual(readPreference("0.5", 12, { whole: true }), { value: 12, message: "Must be at least 1, so 12 is used." });
  assert.deepStrictEqual(readPreference("", 12), { value: 12, message: "Left empty, so 12 is used." });
  assert.deepStrictEqual(readPreference("", 12, { badInput: true }), { value: 12, message: "Not a number, so 12 is used." });
});

test("readPreference says when months are cut to a whole number", () => {
  assert.deepStrictEqual(readPreference("6.5", 12, { whole: true }), { value: 6, message: "Whole numbers only, so 6 is used." });
});

test("totalsAnnouncement gives one sentence with the total and additional value", () => {
  assert.strictEqual(
    totalsAnnouncement({ totalCurrent: 1000, totalAdditional: 250 }),
    "Estimated total value $1,250.00 a year, including $250.00 additional.",
  );
});
