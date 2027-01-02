// The store's entries: one flat object of input values per service.

import { SERVICES, PARTS, serviceById } from "./services.js";
import { validateNumericInput } from "./validation.js";
import { measureById, SHAPES, MAX_GOALS, TEXT_LIMIT } from "./tracker.js";

const STORAGE_KEY = "pharmiq:store:v1";

const defaults = (service) =>
  Object.fromEntries(service.inputs.map((input) => [input.key, input.def]));

export function createState() {
  return {
    services: Object.fromEntries(SERVICES.map((s) => [s.id, defaults(s)])),
    goal: 0,
    rampMonths: 6,
    // Ids of the parts the user has marked as done.
    done: [],
    // start "" means "next month"; goals are { id, months, shape, owner, action }.
    tracker: { start: "", goals: [] },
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

export function setPartDone(state, part, done) {
  if (!Object.hasOwn(PARTS, part)) return;
  const others = state.done.filter((p) => p !== part);
  state.done = done ? [...others, part] : others;
}

const findGoal = (state, id) => state.tracker.goals.find((g) => g.id === id);

/** Track one more measure. False if it is unknown, tracked already or one too many. */
export function addGoal(state, id) {
  const { goals } = state.tracker;
  if (!Object.hasOwn(measureById, id) || findGoal(state, id) || goals.length >= MAX_GOALS) return false;
  goals.push({ id, months: 12, shape: measureById[id].shape, owner: "", action: "" });
  return true;
}

export function removeGoal(state, id) {
  state.tracker.goals = state.tracker.goals.filter((g) => g.id !== id);
}

export function setGoal(state, id, key, value) {
  const goal = findGoal(state, id);
  if (!goal) return;
  if (key === "months") goal.months = Math.round(validateNumericInput(value, { min: 1, max: 12 })) || 1;
  if (key === "shape" && Object.hasOwn(SHAPES, value)) goal.shape = value;
  if ((key === "owner" || key === "action") && typeof value === "string") {
    goal[key] = value.slice(0, TEXT_LIMIT);
  }
}

export function setTrackerStart(state, value) {
  if (value === "" || /^\d{4}-(0[1-9]|1[0-2])$/.test(value)) state.tracker.start = value;
}

function loadTracker(state, saved) {
  if (typeof saved?.start === "string") setTrackerStart(state, saved.start);
  if (!Array.isArray(saved?.goals)) return;
  for (const goal of saved.goals) {
    if (!addGoal(state, goal?.id)) continue;
    for (const key of ["months", "shape", "owner", "action"]) {
      if (goal[key] !== undefined) setGoal(state, goal.id, key, goal[key]);
    }
  }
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
  if (Array.isArray(saved.done)) saved.done.forEach((part) => setPartDone(state, part, true));
  loadTracker(state, saved.tracker);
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
