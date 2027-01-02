// Goal tracker: measures, monthly targets, saved goals and the printed sheet.
import { test } from "node:test";
import assert from "node:assert";
import {
  MEASURES,
  measureById,
  measureValues,
  rampTargets,
  sheetMonths,
  nextMonth,
  seasonTargets,
  goalRows,
  suggestGoals,
  capNote,
} from "../js/tracker.js";
import {
  createState,
  setValue,
  saveState,
  loadState,
  clearState,
  addGoal,
  removeGoal,
  setGoal,
  setTrackerStart,
} from "../js/state.js";
import { sheetHTML, startChoices } from "../js/tracker-ui.js";
import { exampleState } from "./example-store.js";

function memoryStorage() {
  const data = new Map();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: (key) => data.delete(key),
  };
}

const sum = (values) => values.reduce((total, v) => total + (v ?? 0), 0);
const STORE = "pharmiq:store:v1";

// ---- Measures ----

test("each current and target pair is a measure, with the excluded ones left out", () => {
  const ids = MEASURES.map((m) => m.id);
  assert.ok(ids.includes("daa-eligible:pot"));
  assert.ok(ids.includes("daa-private:pot"));
  assert.ok(ids.includes("medschecks:mcPot"));
  assert.ok(ids.includes("medschecks:dmcPot"));
  assert.ok(ids.includes("staged-supply:potPatients"));
  for (const service of ["adalimumab", "etanercept", "acop", "rpma", "qum"]) {
    assert.ok(!ids.some((id) => id.startsWith(`${service}:`)), `${service} should not be a measure`);
  }
  assert.ok(!ids.includes("vic-uti-ocp:trialPot"));
  assert.strictEqual(new Set(ids).size, ids.length);
});

test("yearly measures are exactly the vaccines, NIPVIP and RMMRs", () => {
  const yearly = MEASURES.filter((m) => m.yearly).map((m) => m.id).sort();
  const vaccines = [
    "flu-comm", "flu-corp", "mmr", "dtpa", "dtpa-polio", "polio", "cholera", "haemophilus",
    "meningococcal", "pneumococcal", "hepa", "shingles", "hepb", "hpv", "varicella", "rsv",
    "rmmr", "rmmr-f1", "rmmr-f2",
  ].map((id) => `${id}:pot`);
  const nipvip = ["pot", "u1Pot", "u2Pot", "u3Pot"].map((key) => `nipvip:${key}`);
  assert.deepStrictEqual(yearly, [...vaccines, ...nipvip].sort());
});

test("season shape defaults: flu, autumn peak for NIPVIP, even otherwise", () => {
  assert.strictEqual(measureById["flu-comm:pot"].shape, "flu");
  assert.strictEqual(measureById["flu-corp:pot"].shape, "flu");
  assert.strictEqual(measureById["nipvip:pot"].shape, "autumn");
  assert.strictEqual(measureById["shingles:pot"].shape, "even");
  assert.strictEqual(measureById["delivery:pot"].shape, "");
});

test("measure names tell apart the numbers inside one service", () => {
  assert.strictEqual(measureById["medschecks:mcPot"].name, "MedsChecks");
  assert.strictEqual(measureById["medschecks:dmcPot"].name, "Diabetes MedsChecks");
  const names = MEASURES.map((m) => m.name);
  assert.strictEqual(new Set(names).size, names.length);
});

test("measure values come from the calculator, counting staged supply patients", () => {
  const state = createState();
  setValue(state, "delivery", "pot", 15);
  assert.deepStrictEqual(measureValues(state, "delivery:pot"), { now: 0, target: 15 });
  setValue(state, "staged-supply", "p1", 3);
  setValue(state, "staged-supply", "p4", 2);
  setValue(state, "staged-supply", "potPatients", 6);
  assert.deepStrictEqual(measureValues(state, "staged-supply:potPatients"), { now: 2, target: 6 });
});

// ---- Ramp ----

test("6 to 12 over 6 months steps by one and then holds", () => {
  assert.deepStrictEqual(rampTargets(6, 12, 6), [7, 8, 9, 10, 11, 12, 12, 12, 12, 12, 12, 12]);
});

test("fractions round up", () => {
  assert.deepStrictEqual(rampTargets(2, 10, 12), [3, 4, 4, 5, 6, 6, 7, 8, 8, 9, 10, 10]);
});

test("floating point error does not push a whole number up", () => {
  // A step that lands exactly on a whole number must stay there.
  assert.strictEqual(rampTargets(0, 3, 10)[9], 3);
  assert.strictEqual(rampTargets(0, 7, 7)[2], 3);
});

test("a timeframe of one month reaches the target at once", () => {
  assert.deepStrictEqual(rampTargets(4, 9, 1), Array(12).fill(9));
});

test("a month's target never passes the goal", () => {
  assert.ok(rampTargets(1, 2.5, 3).every((v) => v <= 2.5));
});

// ---- Months and seasons ----

test("the sheet covers twelve months from the start month", () => {
  const months = sheetMonths("2027-02");
  assert.strictEqual(months.length, 12);
  assert.deepStrictEqual(months[0], { key: "2027-02", month: 2, label: "Feb 27" });
  assert.deepStrictEqual(months[11], { key: "2028-01", month: 1, label: "Jan 28" });
});

test("the next month rolls over the year", () => {
  assert.strictEqual(nextMonth("2027-01-02"), "2027-02");
  assert.strictEqual(nextMonth("2027-12-31"), "2028-01");
});

test("corporate flu is spread over the flu season", () => {
  const cells = seasonTargets(70, "flu", "2027-01");
  assert.deepStrictEqual(cells, [null, null, 10, 25, 25, 10, null, null, null, null, null, null]);
});

test("season months add up to the yearly target from every start month", () => {
  for (const shape of ["flu", "autumn", "even"]) {
    for (let month = 1; month <= 12; month++) {
      const start = `2027-${String(month).padStart(2, "0")}`;
      for (const total of [1, 5, 70, 703]) {
        assert.strictEqual(sum(seasonTargets(total, shape, start)), total, `${shape} ${start} ${total}`);
      }
    }
  }
});

test("each calendar month gets the same share whatever the start month", () => {
  const january = seasonTargets(703, "autumn", "2027-01");
  const july = seasonTargets(703, "autumn", "2027-07");
  assert.deepStrictEqual(july, [...january.slice(6), ...january.slice(0, 6)]);
});

// ---- Saved goals ----

test("up to five different known measures can be tracked", () => {
  const state = createState();
  assert.strictEqual(addGoal(state, "nonsense:pot"), false);
  assert.strictEqual(addGoal(state, "constructor"), false);
  assert.strictEqual(addGoal(state, "delivery:pot"), true);
  assert.strictEqual(addGoal(state, "delivery:pot"), false);
  for (const id of ["absence-cert:pot", "flu-corp:pot", "weight:pot", "sleep:pot"]) addGoal(state, id);
  assert.strictEqual(addGoal(state, "woundcare:pot"), false);
  assert.strictEqual(state.tracker.goals.length, 5);
  removeGoal(state, "delivery:pot");
  assert.strictEqual(state.tracker.goals.length, 4);
});

test("a new goal starts at 12 months with the measure's season shape", () => {
  const state = createState();
  addGoal(state, "flu-corp:pot");
  assert.deepStrictEqual(state.tracker.goals[0], {
    id: "flu-corp:pot", months: 12, shape: "flu", owner: "", action: "",
  });
});

test("goal settings are validated", () => {
  const state = createState();
  addGoal(state, "flu-corp:pot");
  const goal = state.tracker.goals[0];
  setGoal(state, goal.id, "months", "40");
  assert.strictEqual(goal.months, 12);
  setGoal(state, goal.id, "months", "0");
  assert.strictEqual(goal.months, 1);
  setGoal(state, goal.id, "shape", "triangle");
  assert.strictEqual(goal.shape, "flu");
  setGoal(state, goal.id, "shape", "even");
  assert.strictEqual(goal.shape, "even");
  setGoal(state, goal.id, "owner", "x".repeat(200));
  assert.strictEqual(goal.owner.length, 80);
  setGoal(state, goal.id, "action", 42);
  assert.strictEqual(goal.action, "");
  setGoal(state, goal.id, "id", "delivery:pot");
  assert.strictEqual(goal.id, "flu-corp:pot");
});

test("the start month must be a real month", () => {
  const state = createState();
  setTrackerStart(state, "2027-13");
  assert.strictEqual(state.tracker.start, "");
  setTrackerStart(state, "2027-04");
  assert.strictEqual(state.tracker.start, "2027-04");
});

test("the tracker is remembered, and cleared with the other entries", () => {
  const storage = memoryStorage();
  const state = createState();
  addGoal(state, "delivery:pot");
  setGoal(state, "delivery:pot", "owner", "Sam");
  setGoal(state, "delivery:pot", "months", 6);
  setTrackerStart(state, "2027-03");
  saveState(state, storage);
  assert.deepStrictEqual(loadState(storage).tracker, state.tracker);
  clearState(storage);
  assert.deepStrictEqual(loadState(storage).tracker, { start: "", goals: [] });
});

test("old or damaged saved data gives an empty tracker", () => {
  const storage = memoryStorage();
  for (const tracker of [undefined, null, 7, { goals: "no" }, { goals: [null, 3, { id: "nope" }] }]) {
    storage.setItem(STORE, JSON.stringify({ services: {}, tracker }));
    assert.deepStrictEqual(loadState(storage).tracker, { start: "", goals: [] });
  }
});

// ---- Rows, suggestions and caps ----

test("goal rows carry monthly targets, with a running total for yearly goals", () => {
  const state = createState();
  setValue(state, "delivery", "cur", 6);
  setValue(state, "delivery", "pot", 12);
  setValue(state, "flu-corp", "cur", 50);
  setValue(state, "flu-corp", "pot", 70);
  addGoal(state, "delivery:pot");
  addGoal(state, "flu-corp:pot");
  setGoal(state, "delivery:pot", "months", 6);

  const [delivery, flu] = goalRows(state, "2027-03");
  assert.deepStrictEqual(delivery.cells.slice(0, 3).map((c) => c.target), [7, 8, 9]);
  assert.strictEqual(delivery.cells[0].total, null);
  assert.deepStrictEqual(flu.cells.slice(0, 5).map((c) => c.target), [10, 25, 25, 10, null]);
  assert.deepStrictEqual(flu.cells.slice(0, 5).map((c) => c.total), [10, 35, 60, 70, null]);
});

test("a goal whose target is not above now has no row", () => {
  const state = createState();
  addGoal(state, "delivery:pot");
  setValue(state, "delivery", "pot", 0);
  assert.deepStrictEqual(goalRows(state, "2027-02"), []);
});

test("suggestions take each top opportunity's largest gap and skip the rest", () => {
  const state = exampleState();
  const ranked = ["adalimumab", "medschecks", "delivery", "flu-corp", "acop"].map((id) => ({ id }));
  assert.deepStrictEqual(suggestGoals(state, ranked), [
    "medschecks:dmcPot", "delivery:pot", "flu-corp:pot",
  ]);
  addGoal(state, "delivery:pot");
  assert.deepStrictEqual(suggestGoals(state, ranked), ["medschecks:dmcPot", "flu-corp:pot"]);
});

test("a target above a funding cap is noted", () => {
  const state = exampleState();
  assert.strictEqual(capNote(state, "daa-eligible:pot"), "");
  setValue(state, "daa-eligible", "pot", 120);
  assert.match(capNote(state, "daa-eligible:pot"), /90 a week/);
  setValue(state, "medschecks", "mcPot", 15);
  assert.match(capNote(state, "medschecks:mcPot"), /20 a month/);
});

// ---- Printed sheet ----

function sheetState() {
  const state = exampleState();
  setValue(state, "delivery", "pot", 20);
  addGoal(state, "delivery:pot");
  addGoal(state, "flu-corp:pot");
  setGoal(state, "delivery:pot", "owner", "<b>Sam</b>");
  return state;
}

test("the sheet shows the goals, months and footer, and no money", () => {
  const html = sheetHTML(sheetState(), "2027-02");
  assert.match(html, /Home deliveries/);
  assert.match(html, /Flu, corporate program/);
  assert.match(html, /Feb 27/);
  assert.match(html, /Jan 28/);
  assert.match(html, /Actual/);
  assert.match(html, /Generated by PharmIQ - Opportunity Analysis Calculator/);
  assert.ok(!html.includes("$"));
});

test("the sheet escapes what the user typed and leaves blanks to write on", () => {
  const html = sheetHTML(sheetState(), "2027-02");
  assert.ok(html.includes("&lt;b&gt;Sam&lt;/b&gt;"));
  assert.ok(!html.includes("<b>Sam</b>"));
  assert.ok(!html.includes("e.g."));
  assert.match(html, /sheet-blank/);
});

test("start months run for two years with no repeats", () => {
  const keys = startChoices("2027-01-02", "2027-02").map((m) => m.key);
  assert.strictEqual(keys.length, 24);
  assert.strictEqual(new Set(keys).size, 24);
  assert.deepStrictEqual([keys[0], keys[23]], ["2027-01", "2028-12"]);
});

test("a saved start month outside that range stays on the list", () => {
  assert.strictEqual(startChoices("2027-01-02", "2026-11")[0].key, "2026-11");
});
