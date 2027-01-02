// Market fee guides: shown to the user, never counted.
import { test } from "node:test";
import assert from "node:assert";
import { FEE_GUIDES, GUIDE_SOURCES } from "../js/guides.js";
import { SERVICES, serviceById } from "../js/services.js";

test("every guide belongs to a service with patient fee inputs", () => {
  for (const id of Object.keys(FEE_GUIDES)) {
    assert.ok(serviceById[id]?.inputs.some((i) => i.key === "feeCur"), id);
  }
});

test("every private vaccine has a guide", () => {
  for (const service of SERVICES.filter((s) => s.part === "part2" && s.id !== "nipvip")) {
    assert.ok(FEE_GUIDES[service.id], service.id);
  }
});

test("every guide has a rising range and known sources", () => {
  for (const [id, { low, high, sources }] of Object.entries(FEE_GUIDES)) {
    assert.ok(low > 0 && high >= low, id);
    assert.ok(sources.length > 0, id);
    for (const key of sources) assert.match(GUIDE_SOURCES[key]?.url ?? "", /^https:\/\//, `${id}: ${key}`);
  }
});

test("guides never become entries: fees still start at 0", () => {
  for (const id of Object.keys(FEE_GUIDES)) {
    for (const input of serviceById[id].inputs) assert.strictEqual(input.def, 0, `${id}.${input.key}`);
  }
});
