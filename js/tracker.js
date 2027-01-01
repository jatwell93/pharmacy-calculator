// Goal tracker: which numbers can be tracked and what each month's target is.
// Pure functions: no DOM access. state.js imports this, so this must not import
// anything that imports state.js.

import { SERVICES, CAPS } from "./services.js";

export const MAX_GOALS = 5;
export const TEXT_LIMIT = 80;

/** Calendar-month weights, January first. Round, generic shapes. */
export const SHAPES = {
  flu: { label: "Flu season (March to June)", weights: [0, 0, 15, 35, 35, 15, 0, 0, 0, 0, 0, 0] },
  autumn: { label: "All year, autumn peak", weights: [1, 1, 2, 5, 5, 2, 1, 1, 1, 1, 1, 1] },
  even: { label: "Even across the year", weights: Array(12).fill(1) },
};

// Beds are not monthly activity, and trial claims are a part of other numbers.
const EXCLUDED_SERVICES = ["qum"];
const EXCLUDED_MEASURES = ["vic-uti-ocp:trialPot"];

// Names for the services that hold more than one number.
const NAMES = {
  "medschecks:mcPot": ["MedsChecks", "MedsChecks a month"],
  "medschecks:dmcPot": ["Diabetes MedsChecks", "Diabetes MedsChecks a month"],
  "vic-uti-ocp:utiPot": ["UTI consultations (VIC)", "Consultations a month"],
  "vic-uti-ocp:ocpPot": ["Contraception consultations (VIC)", "Consultations a month"],
  "nipvip:pot": ["NIPVIP, age 5 and over", "Vaccines a year"],
  "nipvip:u1Pot": ["NIPVIP, under 5, one vaccine", "Visits a year"],
  "nipvip:u2Pot": ["NIPVIP, under 5, two vaccines", "Visits a year"],
  "nipvip:u3Pot": ["NIPVIP, under 5, three or more", "Visits a year"],
};

const defaultShape = (serviceId) => {
  if (serviceId === "flu-comm" || serviceId === "flu-corp") return "flu";
  return serviceId === "nipvip" ? "autumn" : "even";
};

function measure(service, currentKey, targetKey, label) {
  const id = `${service.id}:${targetKey}`;
  const [name, unit] = NAMES[id] ?? [service.name, label];
  const yearly = /a year/i.test(unit);
  return {
    id,
    serviceId: service.id,
    part: service.part,
    name,
    unit,
    currentKey,
    targetKey,
    yearly,
    shape: yearly ? defaultShape(service.id) : "",
  };
}

function serviceMeasures(service) {
  if (EXCLUDED_SERVICES.includes(service.id)) return [];
  // Staged Supply counts its current patients from the patient rows.
  if (service.id === "staged-supply") return [measure(service, null, "potPatients", "Patients")];
  return service.inputs
    .filter((input) => input.from)
    .map((input) => {
      const now = service.inputs.find((i) => i.key === input.from);
      return measure(service, input.from, input.key, now.label.replace(/: now$/, ""));
    })
    .filter((m) => !EXCLUDED_MEASURES.includes(m.id));
}

export const MEASURES = SERVICES.flatMap(serviceMeasures);

export const measureById = Object.fromEntries(MEASURES.map((m) => [m.id, m]));

export function measureValues(state, id) {
  const { serviceId, currentKey, targetKey } = measureById[id];
  const values = state.services[serviceId];
  const now = currentKey
    ? values[currentKey]
    : Object.keys(values).filter((key) => /^p\d+$/.test(key) && values[key] > 0).length;
  return { now, target: values[targetKey] };
}

/** Straight line from now to target over `timeframe` months, then hold. */
export function rampTargets(now, target, timeframe) {
  return Array.from({ length: 12 }, (_, i) => {
    const step = now + ((target - now) * Math.min(i + 1, timeframe)) / timeframe;
    // The small subtraction stops 7.000000001 rounding up to 8.
    return Math.min(target, Math.ceil(step - 1e-9));
  });
}

const monthLabel = new Intl.DateTimeFormat("en-AU", { month: "short", year: "2-digit", timeZone: "UTC" });

const monthKey = (year, monthIndex) =>
  new Date(Date.UTC(year, monthIndex, 1)).toISOString().slice(0, 7);

/** The month after a "YYYY-MM-DD" date, as "YYYY-MM". */
export function nextMonth(date) {
  const [year, month] = date.split("-").map(Number);
  return monthKey(year, month);
}

export function sheetMonths(start) {
  const [year, first] = start.split("-").map(Number);
  return Array.from({ length: 12 }, (_, i) => {
    const key = monthKey(year, first - 1 + i);
    return {
      key,
      month: Number(key.slice(5)),
      label: monthLabel.format(new Date(`${key}-01T00:00:00Z`)),
    };
  });
}

/**
 * Share a yearly total across the sheet's months by a season shape. Largest
 * remainder rounding, so the months add up to the total exactly. Months outside
 * the season are null.
 */
export function seasonTargets(total, shape, start) {
  const { weights } = SHAPES[shape];
  const whole = Math.ceil(total);
  const weightSum = weights.reduce((a, b) => a + b, 0);
  const shares = weights.map((weight, index) => {
    const exact = (whole * weight) / weightSum;
    const floor = Math.floor(exact + 1e-9);
    return { index, weight, floor, rest: Math.max(0, exact - floor) };
  });
  const left = whole - shares.reduce((sum, s) => sum + s.floor, 0);
  const close = (a, b) => (Math.abs(a - b) < 1e-9 ? 0 : a - b);
  [...shares]
    .sort((a, b) => close(b.rest, a.rest) || b.weight - a.weight || a.index - b.index)
    .slice(0, left)
    .forEach((s) => (s.floor += 1));

  return sheetMonths(start).map(({ month }) => {
    const share = shares[month - 1];
    return share.weight ? share.floor : null;
  });
}

/** The tracked goals that still have something to aim for, with their months. */
export function goalRows(state, start) {
  return state.tracker.goals.flatMap((goal) => {
    const found = measureById[goal.id];
    const { now, target } = measureValues(state, goal.id);
    if (target <= now) return [];

    let running = 0;
    const cells = found.yearly
      ? seasonTargets(target, goal.shape, start).map((value) => ({
          target: value,
          total: value === null ? null : (running += value),
        }))
      : rampTargets(now, target, goal.months).map((value) => ({ target: value, total: null }));
    return [{ goal, measure: found, now, target, cells }];
  });
}

/** For each top opportunity, its number with the most room to grow. */
export function suggestGoals(state, ranked) {
  const tracked = new Set(state.tracker.goals.map((g) => g.id));
  const gap = (id) => {
    const { now, target } = measureValues(state, id);
    return target - now;
  };
  return ranked
    .map(({ id: serviceId }) =>
      MEASURES.filter((m) => m.serviceId === serviceId && gap(m.id) > 0)
        .sort((a, b) => gap(b.id) - gap(a.id))[0]?.id,
    )
    .filter((id) => id && !tracked.has(id))
    .slice(0, MAX_GOALS - tracked.size);
}

/** A warning when a target is past what the program pays for. */
export function capNote(state, id) {
  const { serviceId } = measureById[id];
  const values = state.services[serviceId];
  const over = (amount, cap, per) =>
    amount > cap ? `Funding is capped at ${cap} ${per}. Volume above that is not funded.` : "";
  if (serviceId === "daa-eligible") return over(values.pot, CAPS.daaPerWeek, "a week");
  if (serviceId === "hmr") return over(values.pot, CAPS.hmrPerMonth, "a month");
  if (serviceId === "medschecks") {
    return over(values.mcPot + values.dmcPot, CAPS.medschecksPerMonth, "a month for both MedsChecks combined");
  }
  return "";
}
