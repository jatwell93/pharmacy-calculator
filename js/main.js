// Main Application Entry Point
// This file initializes the application and sets up global functions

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
function initializePartsAccordion() {
  document.querySelectorAll("[data-accordion-target]").forEach((button) => {
    button.addEventListener("click", (e) => {
      e.preventDefault();
      const target = document.querySelector(button.getAttribute("data-accordion-target"));
      if (!target) return;

      const isExpanded = button.getAttribute("aria-expanded") === "true";
      target.classList.toggle("hidden", isExpanded);
      button.setAttribute("aria-expanded", String(!isExpanded));

      const icon = button.querySelector("[data-accordion-icon]");
      if (icon) icon.style.transform = isExpanded ? "rotate(0deg)" : "rotate(180deg)";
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
  setupInputValidation();
  initializePartsAccordion();

  document.getElementById("copy-debug")?.addEventListener("click", () => copyDebugInfo(state));
}

// Initialize when DOM is ready
document.addEventListener("DOMContentLoaded", initializeApp);

// Expose functions to global scope for inline event handlers
window.previewPlan = previewPlan;
window.closePreview = closePreview;
window.copyPrompt = copyPrompt;
