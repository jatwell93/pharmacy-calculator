// Forecast, opportunities, benchmarks and targets. Pure functions.

import { SERVICES, QSPP_DATE, QSPP_FROM } from "./services.js";
import { evaluateService, formatCurrency } from "./calculations.js";
import { BENCHMARKS } from "./benchmarks.js";

const JULY_2027 =
  `${QSPP_FROM}: QSPP accreditation required for DAA, Staged Supply and MedsCheck. Rates may change with indexation; current rates are carried forward.`;

const monthName = new Intl.DateTimeFormat("en-AU", { month: "long", timeZone: "UTC" });

/** Values with each target moved `f` (0 to 1) of the way from its current value. */
function ramped(service, values, f) {
  if (service.ramp) return service.ramp(values, f);
  const next = { ...values };
  for (const { key, from } of service.inputs) {
    if (from) next[key] = values[from] + (values[key] - values[from]) * f;
  }
  return next;
}

/** Month-by-month value as volumes move from current to target. */
export function forecast(state, { year = 2027 } = {}) {
  const months = Array.from({ length: 12 }, (_, i) => {
    const date = `${year}-${String(i + 1).padStart(2, "0")}-01`;
    const f = Math.min(1, (i + 1) / state.rampMonths);
    let value = 0;
    for (const service of SERVICES) {
      const values = state.services[service.id];
      const now = evaluateService(service.id, values, date);
      const then = evaluateService(service.id, ramped(service, values, f), date);
      value += (now.current + then.additional) / 12;
    }
    return {
      date,
      label: monthName.format(new Date(`${date}T00:00:00Z`)),
      value,
      marker: date === QSPP_DATE ? JULY_2027 : "",
    };
  });
  return { months, total: months.reduce((sum, m) => sum + m.value, 0) };
}

/** The totals as one sentence, for screen readers. */
export function totalsAnnouncement({ totalCurrent, totalAdditional }) {
  const total = formatCurrency(totalCurrent + totalAdditional);
  return `Estimated total value ${total} a year, including ${formatCurrency(totalAdditional)} additional.`;
}

/** Services with room to grow, biggest first. Caps are already applied. */
export function rankOpportunities(result) {
  return result.items
    .filter((item) => item.additional > 0)
    .sort((a, b) => b.additional - a.additional);
}

/** The store's monthly program funding beside the national averages. */
export function compareBenchmarks(result) {
  const funded = Object.assign({}, ...result.items.map((item) => item.funded));
  return BENCHMARKS.map((b) => ({ ...b, store: (funded[b.key] ?? 0) / 12 }));
}

/** An annual goal as smaller steps, and how far the current value gets. */
export function targets(goal, current) {
  return {
    monthly: goal / 12,
    weekly: goal / 52,
    gap: Math.max(0, goal - current),
    progress: goal > 0 ? Math.min(1, current / goal) : 0,
  };
}
