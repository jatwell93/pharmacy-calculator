// Main Application Entry Point
// This file initializes the application and wires up the buttons

import { state, loadState } from "./state.js";
import {
  renderServices,
  renderResults,
  setupEventListeners,
  displayProvenance,
  copyDebugInfo,
} from "./ui.js";
import { copyPrompt, previewPlan, closePreview } from "./prompt.js";
import { appendDisclaimerTo } from "./disclaimer.js";
import { setupInputValidation } from "./validation.js";
import { setupTracker } from "./tracker-ui.js";
import { setupProgress } from "./progress.js";

/** Reading window.localStorage throws when the browser blocks storage. */
function browserStorage() {
  try {
    return window.localStorage;
  } catch {
    return { getItem: () => null, setItem() {}, removeItem() {} };
  }
}

/**
 * Initialize accordion functionality for parts
 */
function setExpanded(button, expanded) {
  const target = document.querySelector(button.getAttribute("data-accordion-target"));
  if (!target) return;

  target.classList.toggle("hidden", !expanded);
  button.setAttribute("aria-expanded", String(expanded));

  const icon = button.querySelector("[data-accordion-icon]");
  if (icon) icon.style.transform = expanded ? "rotate(180deg)" : "rotate(0deg)";
}

/** In a data-accordion="collapse" group (the FAQ) only one item is open at a time. */
function initializePartsAccordion() {
  document.querySelectorAll("[data-accordion-target]").forEach((button) => {
    button.addEventListener("click", (e) => {
      e.preventDefault();
      const expand = button.getAttribute("aria-expanded") !== "true";
      const group = button.closest('[data-accordion="collapse"]');
      if (expand && group) {
        group.querySelectorAll('[aria-expanded="true"]').forEach((open) => setExpanded(open, false));
      }
      setExpanded(button, expand);
    });
  });
}

/** Print the closed disclosures too, then put them back as they were. */
function openDisclosuresForPrint() {
  window.addEventListener("beforeprint", () => {
    document.querySelectorAll("details:not([open])").forEach((details) => {
      details.open = true;
      details.dataset.printOpened = "";
    });
  });
  window.addEventListener("afterprint", () => {
    document.querySelectorAll("details[data-print-opened]").forEach((details) => {
      details.open = false;
      delete details.dataset.printOpened;
    });
  });
}

function initializeApp() {
  const storage = browserStorage();
  Object.assign(state, loadState(storage));

  renderServices(state);
  displayProvenance();
  appendDisclaimerTo("#disclaimer");

  for (const input of document.querySelectorAll("[data-setting]")) {
    input.value = state[input.dataset.setting] || "";
  }
  renderResults(state);
  setupEventListeners(state, storage);
  // After the calculator's listeners: the tracker reads the state they update.
  setupTracker(state, storage);
  setupInputValidation();
  initializePartsAccordion();
  setupProgress(state, storage);
  openDisclosuresForPrint();

  document.getElementById("copy-debug")?.addEventListener("click", () => copyDebugInfo(state));

  const actions = { preview: previewPlan, copy: copyPrompt, close: closePreview };
  document.querySelectorAll("[data-action]").forEach((button) => {
    button.addEventListener("click", () => actions[button.dataset.action]());
  });
}

// Initialize when DOM is ready
document.addEventListener("DOMContentLoaded", initializeApp);
