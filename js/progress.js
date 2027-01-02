// Progress through the parts, and the running totals bar shown while filling them in.
// The user says when a part is done: a store may offer nothing in some parts.

import { PARTS } from "./services.js";
import { setPartDone, saveState } from "./state.js";

const IDS = Object.keys(PARTS);

/** The next part still to do after this one, going back to skipped ones. Null when all are done. */
export function nextPart(done, after) {
  const start = IDS.indexOf(after) + 1;
  return [...IDS.slice(start), ...IDS.slice(0, start)].find((id) => !done.includes(id)) ?? null;
}

export function progressText(done) {
  return `${done.length} of ${IDS.length} parts done`;
}

const byId = (id) => document.getElementById(id);
const toggleFor = (part) => document.querySelector(`[data-accordion-target="#${part}-body"]`);

function setOpen(part, open) {
  const toggle = toggleFor(part);
  if (toggle && (toggle.getAttribute("aria-expanded") === "true") !== open) toggle.click();
}

function render(state) {
  for (const part of IDS) {
    const done = state.done.includes(part);
    byId(`${part}-done-badge`).hidden = !done;
    byId(`${part}-done-button`).textContent = done ? "Mark as not done" : "Mark part as done";
  }
  byId("progress-count").textContent = progressText(state.done);
  byId("progress-meter").value = state.done.length;
}

/** The bar is only needed while the full totals are still further down the page. */
function showBar() {
  byId("running-totals").hidden =
    byId("projected-opportunity").getBoundingClientRect().top <= window.innerHeight;
}

function addControls(part) {
  const badge = document.createElement("span");
  badge.id = `${part}-done-badge`;
  badge.className = "done-badge";
  badge.textContent = "Done";
  const toggle = toggleFor(part);
  toggle.insertBefore(badge, toggle.querySelector("[data-accordion-icon]"));

  const button = document.createElement("button");
  button.type = "button";
  button.id = `${part}-done-button`;
  button.className = "btn btn--secondary my-4 print:hidden";
  byId(`${part}-body`).append(button);
  return button;
}

/** Call after the accordion is wired up, as marking a part done uses its toggles. */
export function setupProgress(state, storage) {
  for (const part of IDS) {
    addControls(part).addEventListener("click", () => {
      const done = !state.done.includes(part);
      setPartDone(state, part, done);
      saveState(state, storage);
      render(state);
      byId("progress-status").textContent = `${PARTS[part]} ${done ? "done" : "not done"}. ${progressText(state.done)}.`;
      if (!done) return;

      setOpen(part, false);
      const next = nextPart(state.done, part);
      if (next) setOpen(next, true);
      const target = next ? toggleFor(next) : byId("projected-opportunity");
      if (!next) target.setAttribute("tabindex", "-1");
      // The focused button has just been hidden, so move on with the user.
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: "start" });
      showBar();
    });
  }
  render(state);
  // A returning user picks up at the first part still to do.
  if (state.done.includes(IDS[0])) {
    setOpen(IDS[0], false);
    const resume = nextPart(state.done, IDS.at(-1));
    if (resume) setOpen(resume, true);
  }

  window.addEventListener("scroll", showBar, { passive: true });
  window.addEventListener("resize", showBar);
  // Opening or closing a part moves the totals without a scroll.
  new ResizeObserver(showBar).observe(byId("parts-accordion"));
  showBar();
}
