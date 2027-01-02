// A blank start, and which parts the user has marked as done.
import { test } from "node:test";
import assert from "node:assert";
import { SERVICES, PARTS } from "../js/services.js";
import { createState, setPartDone, saveState, loadState } from "../js/state.js";
import { evaluateAll } from "../js/calculations.js";
import { nextPart, progressText } from "../js/progress.js";

const memoryStorage = () => {
  const items = new Map();
  return { getItem: (k) => items.get(k) ?? null, setItem: (k, v) => items.set(k, v) };
};

test("no service starts with a pre-filled number", () => {
  const filled = SERVICES.flatMap((s) =>
    s.inputs.filter((i) => i.type === "number" && i.def !== 0).map((i) => `${s.id}.${i.key}`),
  );
  assert.deepStrictEqual(filled, []);
});

test("a new store has no value yet", () => {
  const { totalCurrent, totalAdditional } = evaluateAll(createState(), "2027-01-01");
  assert.strictEqual(totalCurrent, 0);
  assert.strictEqual(totalAdditional, 0);
});

test("staged supply assumes 3 pickups a week when that box is blank", () => {
  const blank = createState();
  blank.services["staged-supply"].potPatients = 2;
  const three = createState();
  Object.assign(three.services["staged-supply"], { potPatients: 2, potPickups: 3 });

  const additional = (state) => evaluateAll(state, "2027-01-01").totalAdditional;
  assert.ok(additional(blank) > 0);
  assert.strictEqual(additional(blank), additional(three));
});

test("parts can be marked done and undone, ignoring unknown parts and repeats", () => {
  const state = createState();
  setPartDone(state, "part1", true);
  setPartDone(state, "part1", true);
  setPartDone(state, "nonsense", true);
  assert.deepStrictEqual(state.done, ["part1"]);
  setPartDone(state, "part1", false);
  assert.deepStrictEqual(state.done, []);
});

test("done parts are remembered, and bad saved values are dropped", () => {
  const storage = memoryStorage();
  const state = createState();
  setPartDone(state, "sponsor", true);
  saveState(state, storage);
  assert.deepStrictEqual(loadState(storage).done, ["sponsor"]);

  storage.setItem("pharmiq:store:v1", JSON.stringify({ done: "part1" }));
  assert.deepStrictEqual(loadState(storage).done, []);
});

test("the next part is the next one not done, wrapping to any skipped", () => {
  assert.strictEqual(nextPart(["part1"], "part1"), "part2");
  assert.strictEqual(nextPart(["part1", "part2"], "part1"), "part3");
  assert.strictEqual(nextPart(["support"], "support"), "part1");
  assert.strictEqual(nextPart(Object.keys(PARTS), "support"), null);
});

test("progress reads as a count of parts", () => {
  assert.strictEqual(progressText([]), "0 of 6 parts done");
  assert.strictEqual(progressText(["part1", "part2"]), "2 of 6 parts done");
});
