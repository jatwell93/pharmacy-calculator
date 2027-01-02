// Phases 1-3: input binding, calculation fixes, rate register and 2026-27 funding.
import { test } from "node:test";
import assert from "node:assert";
import { RATES, SOURCES, rateOn } from "../js/rates.js";
import { SERVICES } from "../js/services.js";
import { createState, setValue } from "../js/state.js";
import {
  evaluateService,
  evaluateAll,
  generatePayload,
  collectCurrentAnalysisData,
} from "../js/calculations.js";

const DATE = "2027-01-01";

/** Evaluate one service with its defaults overridden by `values`. */
function run(id, values = {}, date = DATE) {
  const state = createState();
  for (const [key, value] of Object.entries(values)) {
    setValue(state, id, key, value);
  }
  return evaluateService(id, state.services[id], date);
}

const near = (actual, expected) =>
  assert.ok(
    Math.abs(actual - expected) < 0.005,
    `expected ${expected}, got ${actual}`,
  );

// ---- Phase 1: fix the base ----

test("typed input reaches the calculation", () => {
  const state = createState();
  setValue(state, "idaa", "cur", "10");
  setValue(state, "idaa", "pot", "10");
  near(evaluateService("idaa", state.services.idaa, DATE).current, 11.6 * 10 * 52);
});

test("invalid and unknown input is ignored or clamped", () => {
  const state = createState();
  setValue(state, "idaa", "cur", "-5");
  assert.strictEqual(state.services.idaa.cur, 0);
  setValue(state, "idaa", "cur", "abc");
  assert.strictEqual(state.services.idaa.cur, 0);
  setValue(state, "idaa", "bogus", 3);
  assert.ok(!("bogus" in state.services.idaa));
  setValue(state, "nope", "cur", 3);
  assert.ok(!("nope" in state.services));
  setValue(state, "hmr", "share", 250);
  assert.strictEqual(state.services.hmr.share, 100);
});

test("HMR shows the gap up to potential, net of the third-party share", () => {
  const r = run("hmr", { cur: 2, pot: 10, share: 50 });
  near(r.current, 222.77 * 2 * 12 * 0.5);
  near(r.additional, 222.77 * 8 * 12 * 0.5);
});

test("Staged Supply shows a gap for extra patients", () => {
  const r = run("staged-supply", { p1: 3, potPatients: 4, potPickups: 2 });
  near(r.current, (8.12 + 2 * 4.12) * 52);
  near(r.additional, 3 * (8.12 + 4.12) * 52);
});

test("QUM shows a gap for extra beds", () => {
  const r = run("qum", { beds: 40, potBeds: 100 });
  near(r.current, (125 + 12.5 * 40) * 4);
  near(r.additional, 12.5 * 60 * 4);
});

test("a lower potential never produces a negative gap", () => {
  assert.strictEqual(run("idaa", { cur: 20, pot: 2 }).additional, 0);
});

test("payload metadata carries a checksum and uses typed values", () => {
  const state = createState();
  setValue(state, "idaa", "pot", 40);
  const rows = collectCurrentAnalysisData(state, DATE);
  assert.ok(rows.some((row) => row.id === "idaa"));
  const payload = generatePayload({}, rows);
  assert.match(payload.metadata.checksum, /^[0-9a-f]{8}$/);
});

// ---- Phase 2: rate register ----

test("rates change on the right day", () => {
  assert.strictEqual(rateOn("nipvip", "2026-06-30").amount, 19.32);
  assert.strictEqual(rateOn("nipvip", "2026-07-01").amount, 20.55);
  assert.strictEqual(rateOn("covid", "2026-06-30").amount, 28.35);
  assert.strictEqual(rateOn("covid", "2026-07-01").amount, 20.55);
  assert.strictEqual(rateOn("covid", "2026-09-30").amount, 20.55);
  // No current document shows the superseded amounts.
  assert.strictEqual(rateOn("covid", "2026-06-30").status, "unconfirmed");
  assert.strictEqual(rateOn("nipvip", "2026-06-30").status, "unconfirmed");
  assert.strictEqual(rateOn("covid", "2026-10-01"), null);
  assert.strictEqual(rateOn("nipvip-u5-1", "2026-12-31"), null);
  assert.strictEqual(rateOn("nipvip-u5-1", "2027-01-01").amount, 20.55);
  assert.strictEqual(rateOn("acop-1", "2026-06-30"), null);
  assert.strictEqual(rateOn("acop-1", "2026-07-01").amount, 28991.69);
});

test("every rate has an amount or is unconfirmed, a source, and a checked date", () => {
  for (const [id, rate] of Object.entries(RATES)) {
    assert.ok(rate.periods.length, id);
    for (const p of rate.periods) {
      assert.ok(["confirmed", "unconfirmed", "estimate"].includes(p.status), id);
      assert.match(rate.checked, /^\d{4}-\d{2}-\d{2}$/, id);
      if (p.status === "confirmed") {
        assert.ok(p.amount !== null, `${id} amount`);
        assert.match(SOURCES[rate.source].url ?? "", /^https:\/\//, id);
      }
    }
  }
});

test("no rate cites the program index, which shows no amounts", () => {
  for (const [id, rate] of Object.entries(RATES)) {
    assert.ok(!/ppaonline\.com\.au\/programs\/?$/.test(SOURCES[rate.source].url ?? ""), id);
  }
});

test("every rate a service lists exists", () => {
  for (const service of SERVICES) {
    for (const id of service.rates) assert.ok(RATES[id], `${service.id}: ${id}`);
  }
});

test("unconfirmed rates stay out of totals", () => {
  const r = run("app-enrol", { cur: 100, pot: 200 });
  assert.strictEqual(r.current, 0);
  assert.strictEqual(r.additional, 0);
  assert.deepStrictEqual(r.excluded, ["app-enrol"]);
});

// ---- Phase 3: funding update ----

test("NIPVIP uses the new rate and pays under-5s per patient per day", () => {
  const values = { cur: 10, pot: 10, u1Cur: 1, u2Cur: 1, u3Cur: 1 };
  near(run("nipvip", values).current, 10 * 20.55 + 20.55 + 41.1 + 45.05);
  near(run("nipvip", values, "2026-12-31").current, 10 * 20.55);
});

test("COVID-19 is no longer a separate program", () => {
  assert.ok(!SERVICES.some((s) => s.id === "covid"));
});

test("Take Home Naloxone margin needs a cost price", () => {
  const noCost = run("thn", { product: "nyxoid-1", cur: 2, pot: 4, cost: 0 });
  assert.strictEqual(noCost.current, 0);
  assert.strictEqual(noCost.additional, 0);
  const r = run("thn", { product: "prenoxad-2", cur: 2, pot: 4, cost: 100 });
  near(r.current, 28.1 * 2 * 12);
  near(r.additional, 28.1 * 2 * 12);
});

test("caps limit funded volume", () => {
  near(
    run("daa-eligible", { cur: 100, pot: 120, feeCur: 0, feePot: 0 }).current,
    6.17 * 90 * 52,
  );
  near(run("hmr", { cur: 40, pot: 50 }).current, 222.77 * 30 * 12);
  const checks = run("medschecks", { mcCur: 30, dmcCur: 10, mcPot: 30, dmcPot: 10 });
  near(checks.current, (66.53 * 15 + 99.79 * 5) * 12);
  assert.strictEqual(checks.additional, 0);
});

test("DAA fees still count above the funding cap", () => {
  const r = run("daa-eligible", { cur: 100, pot: 100, feeCur: 5, feePot: 5 });
  near(r.current, (6.17 * 90 + 5 * 100) * 52);
});

test("Victorian health-condition consultations pay $20 with no patient fee", () => {
  const r = run("vic-uti-ocp", { utiCur: 3, ocpCur: 2, utiPot: 3, ocpPot: 2 });
  near(r.current, 20 * 5 * 12);
  const keys = SERVICES.find((s) => s.id === "vic-uti-ocp").inputs.map((i) => i.key);
  assert.ok(!keys.some((k) => /fee/i.test(k)));
});

test("trial consultations are not counted twice", () => {
  const r = run("vic-uti-ocp", {
    utiCur: 3, ocpCur: 2, utiPot: 3, ocpPot: 2, trialCur: 4, trialPot: 4,
  }, "2027-02-01");
  near(r.current, 20 * 1 * 12);
  assert.deepStrictEqual(r.excluded, ["womens-trial"]);
  assert.strictEqual(run("vic-uti-ocp", { utiCur: 1, ocpCur: 0, trialCur: 9 }).current, 0);
});

test("travel consultations add the $20 payment to the patient fee", () => {
  near(run("vic-travel", { cur: 2, pot: 2, feeCur: 35, feePot: 35 }).current, 55 * 2 * 12);
});

test("ACOP is reported separately with salary cost", () => {
  const r = run("acop", { beds: 120, salary: 70000 });
  assert.strictEqual(r.current, 0);
  assert.strictEqual(r.additional, 0);
  near(r.separate.payment, 86975.07);
  near(r.separate.net, 16975.07);
  near(run("acop", { beds: 301 }).separate.payment, 203260.42);
  assert.strictEqual(run("acop", { beds: 0 }).separate.payment, 0);
});

test("rural allowance follows the 2026-27 matrix", () => {
  near(run("rpma", { mmm: "3", scripts: 22100, receiving: "yes" }).current, 30950);
  near(run("rpma", { mmm: "7", scripts: 22101, receiving: "no" }).additional, 87900);
  assert.strictEqual(run("rpma", { mmm: "4", scripts: 99451 }).additional, 0);
  assert.strictEqual(run("rpma", { mmm: "0", scripts: 1000 }).additional, 0);
});

test("biologics use sheet payments; margin counts only once confirmed", () => {
  const base = { originator: 2, biosimilar: 5, program: 1, margin: 681.2 };
  near(run("adalimumab", base).additional, 4 * 60);
  near(run("etanercept", base).additional, 4 * 10);
  near(run("adalimumab", { ...base, useMargin: true }).additional, 4 * 60 + 2 * 681.2);
  assert.deepStrictEqual(run("adalimumab", base).excluded, ["margin-adalimumab"]);
});

test("sponsor programs sit in their own part", () => {
  const sponsor = SERVICES.filter((s) => s.part === "sponsor");
  assert.ok(sponsor.length >= 8);
  near(run("sp-leqvio-injection", { cur: 1, pot: 3 }).additional, 23 * 2 * 12);
});

test("every sponsor payment on the sheet is listed", () => {
  const listed = SERVICES.filter((s) => s.part === "sponsor")
    .map((s) => rateOn(s.rates[0], DATE).amount)
    .sort((a, b) => a - b);
  const sheet = [
    40, 10, // SteQeyma or Yuflyma, Omlyclo
    5, 10, // Prolia, Corora
    10, 7, 7, // Brintellix, Nurofen Plus, Nurofen Cold and Flu
    20, 35, 50, // genetic screening, three sizes
    15, 7, 30, 23, // Leqvio: PBS first, PBS later, private, injection
    10, 17.5, 25, // Medmate, vaccination, Symbicort
    15, 15, // CML, MS
    10, 20, // Xolair
    25, 25, // LiraCare, NovoGro
    50, 10, // CSU
    10, 10, // COVID-19 telehealth, respiratory
  ].sort((a, b) => a - b);
  assert.deepStrictEqual(listed, sheet);
});

test("totals are the sum of the items", () => {
  const all = evaluateAll(createState(), DATE);
  near(all.totalCurrent, all.items.reduce((s, i) => s + i.current, 0));
  near(all.totalAdditional, all.items.reduce((s, i) => s + i.additional, 0));
});
