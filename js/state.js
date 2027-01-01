// The store's entries: one flat object of input values per service.

import { SERVICES, serviceById } from "./services.js";
import { validateNumericInput } from "./validation.js";

const STORAGE_KEY = "pharmiq:store:v1";

const defaults = (service) =>
  Object.fromEntries(service.inputs.map((input) => [input.key, input.def]));

export function createState() {
  return {
    services: Object.fromEntries(SERVICES.map((s) => [s.id, defaults(s)])),
    goal: 0,
    rampMonths: 6,
  };
}

/** Store one input value, ignoring unknown inputs and clamping numbers. */
export function setValue(state, serviceId, key, value) {
  if (!Object.hasOwn(serviceById, serviceId)) return;
  const input = serviceById[serviceId].inputs.find((i) => i.key === key);
  if (!input) return;

  let next;
  if (input.type === "checkbox") {
    next = value === true;
  } else if (input.type === "select") {
    if (!input.options.some(([option]) => option === value)) return;
    next = value;
  } else {
    next = validateNumericInput(value, { max: input.max });
  }
  state.services[serviceId][key] = next;
}

export function setSetting(state, key, value) {
  if (key === "goal") state.goal = validateNumericInput(value, { max: 100000000 });
  if (key === "rampMonths") state.rampMonths = validateNumericInput(value, { min: 1, max: 12 }) || 1;
}

/** Saving is best effort: storage can be full or blocked by the browser. */
export function saveState(state, storage) {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // The calculator still works, the entries just are not remembered.
  }
}

/** Defaults overlaid with any saved entries that are still valid. */
export function loadState(storage) {
  const state = createState();
  let saved;
  try {
    saved = JSON.parse(storage.getItem(STORAGE_KEY));
  } catch {
    return state;
  }
  if (!saved || typeof saved !== "object") return state;

  for (const [serviceId, values] of Object.entries(saved.services ?? {})) {
    for (const [key, value] of Object.entries(values ?? {})) {
      setValue(state, serviceId, key, value);
    }
  }
  if (saved.goal !== undefined) setSetting(state, "goal", saved.goal);
  if (saved.rampMonths !== undefined) setSetting(state, "rampMonths", saved.rampMonths);
  return state;
}

export function clearState(storage) {
  try {
    storage.removeItem(STORAGE_KEY);
  } catch {
    // Nothing was stored if storage is blocked.
  }
}

export const state = createState();
