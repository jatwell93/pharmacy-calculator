// Phases 4-5: forecast, opportunities, benchmarks, targets and remembered entries.
import { test } from "node:test";
import assert from "node:assert";
import { createState, setValue, setSetting, saveState, loadState, clearState } from "../js/state.js";
import { evaluateAll } from "../js/calculations.js";
import { forecast, rankOpportunities, compareBenchmarks, targets } from "../js/planning.js";
import { exampleState } from "./example-store.js";

const near = (actual, expected, tolerance = 0.005) =>
  assert.ok(Math.abs(actual - expected) < tolerance, `expected ${expected}, got ${actual}`);

/** A store where every count is zero, so one service can be tested alone. */
function emptyState() {
  const state = createState();
  for (const values of Object.values(state.services)) {
    for (const key of Object.keys(values)) {
      if (typeof values[key] === "number") values[key] = 0;
    }
  }
  return state;
}

function memoryStorage() {
  const data = new Map();
  return {
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: (key) => data.delete(key),
  };
}

// ---- Phase 4: forecast ----

test("forecast covers each month of 2027 and adds up", () => {
  const result = forecast(createState());
  assert.strictEqual(result.months.length, 12);
  assert.strictEqual(result.months[0].date, "2027-01-01");
  assert.strictEqual(result.months[11].date, "2027-12-01");
  near(result.total, result.months.reduce((sum, m) => sum + m.value, 0));
});

test("forecast ramps from current to target volume", () => {
  const state = emptyState();
  setValue(state, "idaa", "cur", 10);
  setValue(state, "idaa", "pot", 22);
  setSetting(state, "rampMonths", 6);
  const { months } = forecast(state);
  const monthly = (patients) => (11.6 * patients * 52) / 12;
  near(months[0].value, monthly(12), 0.01);
  near(months[5].value, monthly(22), 0.01);
  near(months[11].value, monthly(22), 0.01);
});

test("forecast applies caps to the ramped volume, not to the value", () => {
  const state = emptyState();
  setValue(state, "hmr", "cur", 20);
  setValue(state, "hmr", "pot", 60);
  setSetting(state, "rampMonths", 4);
  near(forecast(state).months[0].value, 222.77 * 30, 0.01);
});

test("forecast marks July 2027 without assuming new rates", () => {
  const { months } = forecast(createState());
  assert.match(months[6].marker, /QSPP/);
  assert.match(months[6].marker, /indexation/i);
  assert.strictEqual(months.filter((m) => m.marker).length, 1);
});

// ---- Phase 5: opportunities and targets ----

test("opportunities are ranked by capped dollar value", () => {
  const ranked = rankOpportunities(evaluateAll(exampleState(), "2027-01-01"));
  assert.ok(ranked.length > 3);
  assert.ok(ranked.every((item) => item.additional > 0));
  for (let i = 1; i < ranked.length; i++) {
    assert.ok(ranked[i - 1].additional >= ranked[i].additional);
  }
});

test("benchmarks compare monthly program funding with claiming pharmacies", () => {
  const state = emptyState();
  setValue(state, "daa-eligible", "cur", 60);
  setValue(state, "daa-eligible", "feeCur", 100);
  const rows = compareBenchmarks(evaluateAll(state, "2027-01-01"));
  assert.deepStrictEqual(rows.map((r) => r.key), ["daa", "idaa", "medscheck", "diabetes", "staged"]);
  const daa = rows[0];
  near(daa.store, (6.17 * 60 * 52) / 12, 0.01); // patient fees are not program funding
  near(daa.month, 10407747.27 / 5315, 0.01);
  near(daa.year, 1941.2, 0.01);
});

test("an annual goal becomes monthly and weekly targets", () => {
  const t = targets(120000, 90000);
  near(t.monthly, 10000);
  near(t.weekly, 120000 / 52);
  near(t.gap, 30000);
  near(t.progress, 0.75);
  assert.strictEqual(targets(0, 90000).progress, 0);
  assert.strictEqual(targets(1000, 90000).gap, 0);
  assert.strictEqual(targets(1000, 90000).progress, 1);
});

test("entries are remembered and can be cleared", () => {
  const storage = memoryStorage();
  const state = createState();
  setValue(state, "idaa", "cur", 7);
  setValue(state, "adalimumab", "useMargin", true);
  setValue(state, "rpma", "mmm", "4");
  setSetting(state, "goal", 250000);
  saveState(state, storage);

  const loaded = loadState(storage);
  assert.strictEqual(loaded.services.idaa.cur, 7);
  assert.strictEqual(loaded.services.adalimumab.useMargin, true);
  assert.strictEqual(loaded.services.rpma.mmm, "4");
  assert.strictEqual(loaded.goal, 250000);

  clearState(storage);
  assert.strictEqual(loadState(storage).services.idaa.cur, 0);
});

test("damaged or blocked storage falls back to defaults", () => {
  const storage = memoryStorage();
  storage.setItem("pharmiq:store:v1", "{not json");
  assert.strictEqual(loadState(storage).services.idaa.cur, 0);
  storage.setItem("pharmiq:store:v1", JSON.stringify({ services: { idaa: { cur: -4, extra: 1 } } }));
  assert.strictEqual(loadState(storage).services.idaa.cur, 0);

  storage.setItem("pharmiq:store:v1", '{"services":{"constructor":{"cur":1},"__proto__":{"cur":1}}}');
  assert.strictEqual(loadState(storage).services.idaa.cur, 0);

  const blocked = {
    getItem: () => { throw new Error("blocked"); },
    setItem: () => { throw new Error("full"); },
    removeItem: () => { throw new Error("blocked"); },
  };
  assert.doesNotThrow(() => saveState(createState(), blocked));
  assert.doesNotThrow(() => clearState(blocked));
  assert.strictEqual(loadState(blocked).services.idaa.cur, 0);
});
