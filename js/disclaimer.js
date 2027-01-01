import { icon } from "./icons.js";
/**
 * Disclaimer Module for Pharmacy Calculator
 * Provides a standardized disclaimer component for UI rendering.
 */

/**
 * Renders the disclaimer text as an HTML string for injection into the DOM.
 * Suitable for display in footers, modals, or sidebars.
 * @returns {string} HTML string containing the disclaimer.
 */
function renderDisclaimer() {
  const disclaimerHTML = `
    <div class="disclaimer p-6 bg-white border border-hairline rounded-md text-ink-meta text-sm leading-relaxed">
      <div class="flex items-start gap-3 mb-4">
        <span class="text-ink-meta">${icon("triangle-alert")}</span>
        <p>
          <strong class="text-brand-navy font-bold">Professional Assurance Disclaimer:</strong> This calculator provides mathematical estimates only and does not constitute financial, professional, or regulatory advice. Projections use the rates listed under Rates and sources and the volumes you enter, and may not reflect your specific pharmacy performance.
        </p>
      </div>
      <p class="mb-4">
        Actual results vary based on local market conditions, patient demand, and clinical implementation quality. We strongly recommend consulting official 8CPA documentation and your professional business advisors before executing operational changes.
      </p>
      <div class="pt-4 border-t border-hairline">
        <p class="font-medium text-ink-muted italic">
          <span class="text-brand-navy not-italic font-bold">Data Privacy:</span> Your entries are saved in this browser only (when the browser allows saving), so you can come back to them. They are not sent to us. Use "Clear saved entries" to remove them, and do not enter patient details.
        </p>
      </div>
    </div>
  `;
  return disclaimerHTML;
}

/**
 * Appends the disclaimer to a specified DOM element.
 * @param {string} selector - CSS selector for the target element (e.g., '#footer').
 */
function appendDisclaimerTo(selector) {
  const targetElement = document.querySelector(selector);
  if (targetElement) {
    targetElement.insertAdjacentHTML("beforeend", renderDisclaimer());
  } else {
    console.warn(`Disclaimer: Target element '${selector}' not found.`);
  }
}

/**
 * React Component version (if using React).
 * Uncomment and adapt if your project uses React.
 */
/*
import React from 'react';

export const Disclaimer = () => (
  <div className="disclaimer" style={{ padding: '10px', border: '1px solid #ccc', backgroundColor: '#f9f9f9', fontSize: '0.9em', lineHeight: '1.4' }}>
    <strong>Important Disclaimer:</strong> This calculator provides estimates only and is not financial or professional advice. All projections are based on assumed revenue rates from CPA guidelines and may not reflect actual pharmacy performance. Actual results can vary due to market conditions, competition, patient demand, and implementation quality. Consult CPA guidelines, your business advisor, and legal professionals before implementing any changes. This tool is for informational purposes only and does not guarantee outcomes.
  </div>
);
*/

// Export for ES modules
export { renderDisclaimer, appendDisclaimerTo };
