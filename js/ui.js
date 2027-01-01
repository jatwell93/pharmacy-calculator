// UI Functions
// This file contains all DOM manipulation and table generation logic

/* global mermaid */

import { servicesData } from "./serviceData.js";
import { calculateAll } from "./calculations.js";
import { icon } from "./icons.js";
import { downloadPlanHTML, downloadPlanPDF, downloadPlanCSV } from "./downloadPlan.js";

/**
 * Simple HTML escaping to prevent XSS
 * @param {string} str - String to escape
 * @returns {string} Escaped string
 */
function escapeHTML(str) {
  if (str === null || str === undefined) return "";
  if (typeof str !== "string") return String(str);
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/**
 * Generate all service tables dynamically
 */
export function generateTables() {
  const partNames = {
    part1: "Government-Funded Programs",
    part2: "Vaccinations",
    part3: "Pharmacy Programs & Services",
    part4: "Biologics Dispensary Opportunity",
  };

  Object.keys(servicesData).forEach((partKey) => {
    const tbody = document.getElementById(`${partKey}-rows`);
    if (!tbody) return;

    // Add category header
    const headerTr = document.createElement("tr");
    headerTr.innerHTML = `<td colspan="${tbody.closest("table").querySelectorAll("thead th").length}" class="category-cell px-6 py-4 bg-surface-3 font-bold text-brand-navy border-b border-hairline font-heading uppercase text-sm tracking-wider">${partNames[partKey]}</td>`;
    tbody.appendChild(headerTr);

    servicesData[partKey].forEach((service) => {
      if (service.customLayout && service.id === "staged-supply") {
        // Custom layout for staged-supply
        // Header row
        const headerRow = document.createElement("tr");
        const assumptionsHtml = service.assumptions
          ? '<span title="' + service.assumptions.replace(/"/g, "&quot;") + '" class="text-ink-meta cursor-help" aria-label="Assumptions: ' + service.assumptions.replace(/"/g, "'") + '">(i)</span>'
          : "";
        headerRow.innerHTML = `
          <td class="px-4 py-3 font-semibold text-brand-navy" data-label="Service"><span class="service-name">${service.name}</span>${assumptionsHtml}</td>
          <td class="px-4 py-3 funded-cell font-medium" data-label="Funded Rate">${service.fundedRateDesc}</td>
          <td class="px-4 py-3 text-center text-xs font-bold text-ink-meta uppercase tracking-wider font-heading" data-label="Pickups/Week">Pickups<br>per Week</td>
          <td class="px-4 py-3 text-center"></td>
          <td class="px-4 py-3 text-center"></td>
          <td id="current-val-${service.id}" class="px-4 py-3 text-right result-cell tabular-nums text-brand-navy" data-label="Current Value"></td>
          <td id="additional-val-${service.id}" class="px-4 py-3 text-right result-cell tabular-nums text-brand-navy font-bold" data-label="Additional Value"></td>
        `;
        tbody.appendChild(headerRow);

        // Patient rows (A to O, 15 patients)
        for (let i = 1; i <= 15; i++) {
          const letter = String.fromCharCode(64 + i); // A to O
          const patientRow = document.createElement("tr");
          patientRow.innerHTML = `
            <td class="px-4 py-3 text-center row-label" data-label="Patient">Patient ${letter}</td>
            <td class="px-4 py-3 text-center"></td>
            <td class="px-4 py-3 text-center" data-label="Pickups/Week">
              <label for="staged-supply-patient-${letter.toLowerCase()}" class="sr-only">Patient ${letter} — weekly pickups</label>
              <input type="number" class="calc-input" id="staged-supply-patient-${letter.toLowerCase()}" min="0" max="7" placeholder="0–7" aria-label="Patient ${letter}: weekly pickups (0 to 7)" />
            </td>
            <td colspan="4"></td>
          `;
          tbody.appendChild(patientRow);
        }

        return; // Skip standard processing
      } else if (service.customLayout && service.id === "hmr") {
        // Custom layout for HMR with third-party %
        // Header row
        const headerRow = document.createElement("tr");
        headerRow.className = "column-labels-row";
        headerRow.innerHTML = `
          <td class="px-4 py-3 font-semibold text-brand-navy">Home Medication Reviews</td>
          <td class="px-4 py-3 text-center text-xs font-bold text-ink-meta uppercase tracking-wider font-heading">Funded<br>Rate</td>
          <td class="px-4 py-3 text-center text-xs font-bold text-ink-meta uppercase tracking-wider font-heading">Services<br>per Month</td>
          <td class="px-4 py-3 text-center text-xs font-bold text-ink-meta uppercase tracking-wider font-heading">% Paid to<br>3rd Party</td>
          <td class="px-4 py-3 text-center"></td>
          <td class="px-4 py-3 text-right text-xs font-bold text-ink-meta uppercase tracking-wider font-heading">Current<br>Value</td>
          <td class="px-4 py-3 text-right text-xs font-bold text-ink-meta uppercase tracking-wider font-heading">Additional<br>Value</td>
        `;
        tbody.appendChild(headerRow);

        // Input row
        const hmrAssumptionsHtml = service.assumptions
          ? '<span title="' + service.assumptions.replace(/"/g, "&quot;") + '" class="text-ink-meta cursor-help" aria-label="Assumptions: ' + service.assumptions.replace(/"/g, "'") + '">(i)</span>'
          : "";
        const inputRow = document.createElement("tr");
        inputRow.innerHTML = `
          <td class="px-4 py-3 font-semibold text-brand-navy" data-label="Service"><span class="service-name">${service.name}</span>${hmrAssumptionsHtml}</td>
          <td class="px-4 py-3 funded-cell font-medium" data-label="Funded Rate">${service.fundedRateDesc}</td>
          <td class="px-4 py-3 text-center" data-label="Services/Month">
            <label for="${service.id}-current" class="sr-only">Home Medication Reviews — services per month</label>
            <input type="number" class="calc-input" id="${service.id}-current" min="0" placeholder="0" aria-label="Home Medication Reviews: services per month" />
          </td>
          <td class="px-4 py-3 text-center" data-label="% to 3rd Party">
            <label for="${service.id}-3rd-party-pct" class="sr-only">Percentage paid to third party</label>
            <input type="number" class="calc-input" id="${service.id}-3rd-party-pct" min="0" max="100" placeholder="0" value="0" aria-label="Home Medication Reviews: percentage of payment paid to third party (0 to 100)" /> <span class="text-ink-meta font-bold">%</span>
          </td>
          <td class="px-4 py-3 text-center"></td>
          <td id="current-val-${service.id}" class="px-4 py-3 text-right result-cell tabular-nums text-brand-navy" data-label="Current Value"></td>
          <td id="additional-val-${service.id}" class="px-4 py-3 text-right result-cell tabular-nums text-brand-navy font-bold" data-label="Additional Value"></td>
        `;
        tbody.appendChild(inputRow);

        return; // Skip standard processing
      } else if (service.customLayout && service.id === "rmmr") {
        // Custom layout for RMMR with conditional display
        // Eligibility row
        const eligibilityRow = document.createElement("tr");
        const rmmrAssumptionsHtml = service.assumptions
          ? '<span title="' + service.assumptions.replace(/"/g, "&quot;") + '" class="text-muted cursor-help" aria-label="Assumptions: ' + service.assumptions.replace(/"/g, "'") + '">(i)</span>'
          : "";
        eligibilityRow.innerHTML = `
          <td class="px-4 py-3 font-semibold text-brand-navy"><span class="service-name">${service.name}</span>${rmmrAssumptionsHtml}</td>
          <td colspan="6" class="px-4 py-3">
            <div class="flex flex-col sm:flex-row sm:items-center gap-3 bg-surface-alt p-4 rounded-md border border-light">
              <label class="text-brand-navy text-sm font-medium" for="rmmr-eligible">Do you claim RMMR services through an Australian Government-funded aged care facility?</label>
              <select class="w-full sm:w-auto px-4 py-2 border border-light rounded-md text-sm bg-white focus:ring-2 focus:ring-brand-teal focus:outline-none transition-all font-bold" id="rmmr-eligible" onchange="toggleRMMRFields()">
                <option value="No">Not yet</option>
                <option value="Yes">Yes, we do</option>
              </select>
            </div>
          </td>
        `;
        tbody.appendChild(eligibilityRow);

        // Details section (hidden by default)
        const detailsDiv = document.createElement("div");
        detailsDiv.id = "rmmr-details";
        detailsDiv.className = "hidden w-full p-6 bg-surface-2 rounded-lg border border-hairline mt-2";
        detailsDiv.innerHTML = `
          <div class="grid grid-cols-3 gap-4 font-bold text-brand-navy mb-6 font-heading uppercase text-xs tracking-widest">
            <div class="col-span-3">Residential Medication Management Review (RMMR) Details</div>
          </div>
          <div class="space-y-6">
            <div class="grid grid-cols-3 gap-6 items-center">
              <label class="text-ink-muted text-sm font-medium" for="rmmr-beds">
                Eligible aged care beds
                <p class="text-xs text-ink-meta font-normal mt-1">Enter 0 if not applicable.</p>
              </label>
              <div>
                <input type="number" class="calc-input w-full" id="rmmr-beds" min="0" placeholder="e.g. 120" aria-label="Number of eligible aged care beds serviced for RMMR" />
              </div>
              <div></div>
            </div>
            <div class="grid grid-cols-3 gap-6 items-start">
              <label class="text-ink-muted text-sm font-medium" for="current-${service.id}">
                Annual RMMR volume
                <span id="rmmr-benchmark" class="hidden block text-brand-teal text-xs italic mt-2 font-semibold">
                  Benchmark: 79 RMMRs per 100 beds per year.
                </span>
              </label>
              <div>
                <div class="flex items-center gap-2 mb-2">
                  <span class="text-xs text-ink-meta font-semibold uppercase">Current</span>
                </div>
                <input type="number" class="calc-input w-full" id="current-${service.id}" value="${service.currentVol}" aria-label="Current annual RMMR volume" />
              </div>
              <div>
                <div class="flex items-center gap-2 mb-2">
                  <span class="text-xs text-ink-meta font-semibold uppercase">Potential</span>
                </div>
                <input type="number" class="calc-input w-full" id="potential-${service.id}" value="${service.potentialVol}" aria-label="Potential annual RMMR volume" />
              </div>
            </div>
            <div class="grid grid-cols-3 gap-6 items-center">
              <div data-label="Current Value" id="current-val-${service.id}" class="text-right result-cell tabular-nums text-brand-navy text-xl"></div>
              <div data-label="Additional Value" id="additional-val-${service.id}" class="text-right result-cell tabular-nums text-brand-navy text-xl font-bold"></div>
              <div></div>
            </div>
          </div>
        `;
        const detailsRow = document.createElement("tr");
        const detailsCell = document.createElement("td");
        detailsCell.colSpan = 7;
        detailsCell.appendChild(detailsDiv);
        detailsRow.appendChild(detailsCell);
        tbody.appendChild(detailsRow);

        return; // Skip standard processing
      } else if (service.customLayout && service.id === "qum") {
        // Custom layout for QUM with conditional display
        // Eligibility row
        const eligibilityRow = document.createElement("tr");
        eligibilityRow.innerHTML = `
          <td class="px-4 py-3 font-semibold text-brand-navy"><span class="service-name">${service.name}</span></td>
          <td colspan="6" class="px-4 py-3">
            <div class="flex flex-col sm:flex-row sm:items-center gap-3 bg-surface-2 p-4 rounded-md border border-hairline">
              <label class="text-brand-navy text-sm font-medium" for="qum-eligible">Do you claim QUM services through an Australian Government-funded aged care facility?</label>
              <select class="w-full sm:w-auto px-4 py-2 border border-hairline rounded-md text-sm bg-white focus:ring-2 focus:ring-brand-teal focus:outline-none transition-all font-bold" id="qum-eligible" onchange="toggleQUMFields()">
                <option value="No">Not yet</option>
                <option value="Yes">Yes, we do</option>
              </select>
            </div>
          </td>
        `;
        tbody.appendChild(eligibilityRow);

        // Details section (hidden by default)
        const detailsDiv = document.createElement("div");
        detailsDiv.id = "qum-details";
        detailsDiv.className = "hidden w-full p-6 bg-surface-2 rounded-lg border border-hairline mt-2";
        detailsDiv.innerHTML = `
          <div class="grid grid-cols-3 gap-4 font-bold text-brand-navy mb-6 font-heading uppercase text-xs tracking-widest">
            <div class="col-span-3">Quality Use of Medicines (QUM) Details</div>
          </div>
          <div class="space-y-6">
            <div class="grid grid-cols-3 gap-6 items-center">
              <label class="text-ink-muted text-sm font-medium" for="qum-beds">
                Eligible aged care beds
              </label>
              <div>
                <input type="number" class="calc-input w-full" id="qum-beds" min="0" placeholder="e.g. 80" aria-label="Number of eligible aged care beds serviced for QUM" />
              </div>
              <div></div>
            </div>
            <div class="grid grid-cols-3 gap-6 items-center">
              <div data-label="Current Value" id="current-val-${service.id}" class="text-right result-cell tabular-nums text-brand-navy text-xl"></div>
              <div data-label="Additional Value" id="additional-val-${service.id}" class="text-right result-cell tabular-nums text-brand-navy text-xl font-bold"></div>
              <div></div>
            </div>
          </div>
        `;
        const detailsRow = document.createElement("tr");
        const detailsCell = document.createElement("td");
        detailsCell.colSpan = 7;
        detailsCell.appendChild(detailsDiv);
        detailsRow.appendChild(detailsCell);
        tbody.appendChild(detailsRow);

        return; // Skip standard processing
      } else if (service.customLayout && service.id === "adalimumab") {
        // Custom layout for Adalimumab
        const headerRow = document.createElement("tr");
        headerRow.innerHTML = `
          <td class="px-4 py-3 font-semibold text-brand-navy"><span class="service-name">${service.name}</span></td>
          <td class="px-4 py-3" colspan="6">
            <div class="w-full bg-surface-2 p-6 rounded-lg border border-hairline">
              <div class="grid grid-cols-3 gap-6 font-bold text-brand-navy mb-6 font-heading uppercase text-xs tracking-widest text-center">
                <div class="p-2 border-b border-hairline">Reference Biologic<br><span class="text-xs font-normal text-ink-meta">(originator brand)</span></div>
                <div class="p-2 border-b border-hairline">Biosimilar<br>Patients</div>
                <div class="p-2 border-b border-hairline">Program Enrolled<br><span class="text-xs font-normal text-ink-meta">(via PharmaPrograms)</span></div>
              </div>
              <div class="mb-6 text-sm text-ink-meta text-center">
                Enter the number of patients you currently dispense biologics for.
              </div>
              <div class="grid grid-cols-3 gap-6 items-center">
                <div class="text-center">
                  <label for="${service.id}-originator" class="sr-only">Reference biologic patients for ${service.name}</label>
                  <input type="number" class="calc-input w-full" id="${service.id}-originator" min="0" placeholder="0" aria-label="${service.name}: reference biologic patients (originator brand)" />
                </div>
                <div class="text-center">
                  <label for="${service.id}-biosimilar" class="sr-only">Biosimilar patients for ${service.name}</label>
                  <input type="number" class="calc-input w-full" id="${service.id}-biosimilar" min="0" placeholder="0" aria-label="${service.name}: biosimilar patients" />
                </div>
                <div class="text-center">
                  <label for="${service.id}-program" class="sr-only">Pharmacy program enrolled patients for ${service.name}</label>
                  <input type="number" class="calc-input w-full" id="${service.id}-program" min="0" placeholder="0" aria-label="${service.name}: pharmacy program enrolled patients (via PharmaPrograms)" />
                </div>
              </div>
            </div>
          </td>
        `;
        tbody.appendChild(headerRow);

        // Result row
        const resultRow = document.createElement("tr");
        resultRow.innerHTML = `
          <td></td>
          <td id="current-val-${service.id}" class="px-4 py-3 text-right result-cell tabular-nums text-brand-navy font-semibold" data-label="Current Value"></td>
          <td id="additional-val-${service.id}" class="px-4 py-3 text-right result-cell tabular-nums text-brand-navy font-bold" data-label="Additional Value"></td>
          <td colspan="4"></td>
        `;
        tbody.appendChild(resultRow);

        return; // Skip standard processing
      } else if (service.customLayout && service.id === "etanercept") {
        // Custom layout for Etanercept (similar to adalimumab)
        const headerRow = document.createElement("tr");
        headerRow.innerHTML = `
          <td class="px-4 py-3 font-semibold text-brand-navy"><span class="service-name">${service.name}</span></td>
          <td class="px-4 py-3" colspan="6">
            <div class="w-full bg-surface-2 p-6 rounded-lg border border-hairline">
              <div class="grid grid-cols-3 gap-6 font-bold text-brand-navy mb-6 font-heading uppercase text-xs tracking-widest text-center">
                <div class="p-2 border-b border-hairline">Reference Biologic<br><span class="text-xs font-normal text-ink-meta">(originator brand)</span></div>
                <div class="p-2 border-b border-hairline">Biosimilar<br>Patients</div>
                <div class="p-2 border-b border-hairline">Program Enrolled<br><span class="text-xs font-normal text-ink-meta">(via PharmaPrograms)</span></div>
              </div>
              <div class="mb-6 text-sm text-ink-meta text-center">
                Enter the number of patients you currently dispense biologics for.
              </div>
              <div class="grid grid-cols-3 gap-6 items-center">
                <div class="text-center">
                  <label for="${service.id}-originator" class="sr-only">Reference biologic patients for ${service.name}</label>
                  <input type="number" class="calc-input w-full" id="${service.id}-originator" min="0" placeholder="0" aria-label="${service.name}: reference biologic patients (originator brand)" />
                </div>
                <div class="text-center">
                  <label for="${service.id}-biosimilar" class="sr-only">Biosimilar patients for ${service.name}</label>
                  <input type="number" class="calc-input w-full" id="${service.id}-biosimilar" min="0" placeholder="0" aria-label="${service.name}: biosimilar patients" />
                </div>
                <div class="text-center">
                  <label for="${service.id}-program" class="sr-only">Pharmacy program enrolled patients for ${service.name}</label>
                  <input type="number" class="calc-input w-full" id="${service.id}-program" min="0" placeholder="0" aria-label="${service.name}: pharmacy program enrolled patients (via PharmaPrograms)" />
                </div>
              </div>
            </div>
          </td>
        `;
        tbody.appendChild(headerRow);

        // Result row
        const resultRow = document.createElement("tr");
        resultRow.innerHTML = `
          <td></td>
          <td id="current-val-${service.id}" class="px-4 py-3 text-right result-cell tabular-nums text-brand-navy font-semibold" data-label="Current Value"></td>
          <td id="additional-val-${service.id}" class="px-4 py-3 text-right result-cell tabular-nums text-brand-navy font-bold" data-label="Additional Value"></td>
          <td colspan="4"></td>
        `;
        tbody.appendChild(resultRow);

        return; // Skip standard processing
      }
      const tr = document.createElement("tr");
      tr.className = "hover:bg-surface-2 transition-all";

      if (service.isCombined) {
        // Layout for combined services (e.g., MedsChecks)
        const combinedAssumptionsHtml = service.assumptions
          ? '<span title="' + service.assumptions.replace(/"/g, "&quot;") + '" class="text-ink-meta cursor-help" aria-label="Assumptions: ' + service.assumptions.replace(/"/g, "'") + '">(i)</span>'
          : "";
        tr.innerHTML = `
            <td class="px-4 py-3 font-semibold text-brand-navy" data-label="Service"><span class="service-name">${service.name}</span>${combinedAssumptionsHtml}</td>
            <td class="px-4 py-3" colspan="2" data-label="Funded Rate">
                        ${service.fields.map((f) => `<div class="text-sm text-ink-muted my-2">${f.name}: <span class="font-bold text-brand-navy">${f.fundedRateDesc}</span></div>`).join("")}
                    </td>
                    <td class="px-4 py-3 text-center" data-label="Current">
                        ${service.fields.map((f) => `<div class="my-2"><label for="current-${service.id}-${f.id}" class="sr-only">${f.name} — current volume</label><input type="number" id="current-${service.id}-${f.id}" value="${f.currentVol}" class="calc-input" aria-label="${f.name}: current volume (${service.unit})"><span class="text-xs text-ink-meta ml-1 font-bold">${service.unit}</span></div>`).join("")}
                    </td>
                    <td class="px-4 py-3 text-center" data-label="Potential">
                        ${service.fields.map((f) => `<div class="my-2"><label for="potential-${service.id}-${f.id}" class="sr-only">${f.name} — potential volume</label><input type="number" id="potential-${service.id}-${f.id}" value="${f.potentialVol}" class="calc-input" aria-label="${f.name}: potential volume (${service.unit})"><span class="text-xs text-ink-meta ml-1 font-bold">${service.unit}</span></div>`).join("")}
                    </td>
                    <td id="current-val-${service.id}" class="px-4 py-3 text-right result-cell tabular-nums align-top pt-5 text-brand-navy" data-label="Current Value"></td>
                    <td id="additional-val-${service.id}" class="px-4 py-3 text-right result-cell tabular-nums align-top pt-5 text-brand-navy font-bold" data-label="Additional Value"></td>
                `;
      } else {
        // Standard layout for regular services
        const stdAssumptionsHtml = service.assumptions
          ? '<span title="' + service.assumptions.replace(/"/g, "&quot;") + '" class="text-ink-meta cursor-help" aria-label="Assumptions: ' + service.assumptions.replace(/"/g, "'") + '">(i)</span>'
          : "";
        tr.innerHTML = `
            <td class="px-4 py-3 font-semibold text-brand-navy" data-label="Service"><span class="service-name">${service.name}</span>${stdAssumptionsHtml}</td>
            <td class="px-4 py-3 funded-cell font-medium" data-label="Funded Rate">${service.fundedRateDesc}</td>
                    <td class="px-4 py-3 text-center" data-label="Patient Fee (Current/Potential)">
                        <div class="flex items-center justify-center gap-2">
                            <label for="pfc-${service.id}" class="sr-only">${service.name} — current patient fee ($)</label>
                            <input type="number" id="pfc-${service.id}" value="${service.patientFeeCurrent}" class="calc-input" ${service.patientFeeCurrent === 0 && service.patientFeePotential === 0 ? "disabled" : ""} aria-label="${service.name}: current patient fee ($)" placeholder="0"> <span class="text-ink-meta" aria-hidden="true">/</span>
                            <label for="pfp-${service.id}" class="sr-only">${service.name} — potential patient fee ($)</label>
                            <input type="number" id="pfp-${service.id}" value="${service.patientFeePotential}" class="calc-input" ${service.patientFeeCurrent === 0 && service.patientFeePotential === 0 ? "disabled" : ""} aria-label="${service.name}: potential patient fee ($)" placeholder="0">
                        </div>
                    </td>
                    <td class="px-4 py-3 text-center" data-label="Current Volume">
                        <label for="current-${service.id}" class="sr-only">${service.name} — current volume (${service.unit})</label>
                        <input type="number" id="current-${service.id}" value="${service.currentVol}" class="calc-input" aria-label="${service.name}: current volume (${service.unit})">
                        <span class="text-xs text-ink-meta ml-1 font-bold">${service.unit}</span>
                    </td>
                    <td class="px-4 py-3 text-center" data-label="Potential Volume">
                        <label for="potential-${service.id}" class="sr-only">${service.name} — potential volume (${service.unit})</label>
                        <input type="number" id="potential-${service.id}" value="${service.potentialVol}" class="calc-input" aria-label="${service.name}: potential volume (${service.unit})">
                        <span class="text-xs text-ink-meta ml-1 font-bold">${service.unit}</span>
                    </td>
                    <td id="current-val-${service.id}" class="px-4 py-3 text-right result-cell tabular-nums text-brand-navy" data-label="Current Value (Yearly)"></td>
                    <td id="additional-val-${service.id}" class="px-4 py-3 text-right result-cell tabular-nums text-brand-navy font-bold" data-label="Additional Value (Yearly)"></td>
                `;
      }
      tbody.appendChild(tr);
    });
  });
}

/**
 * Setup event listeners for all calculator inputs
 */
export function setupEventListeners() {
  document.querySelectorAll(".calc-input").forEach((input) => {
    input.addEventListener("input", calculateAll);
  });
}

function getImplementationDifficulty(serviceType) {
  if (!serviceType) return "Moderate";
  const easy = ["vaccinations", "app enrollments", "consultations"];
  const moderate = ["hmrs", "daas", "staged supply"];
  const complex = ["rmmrs", "biosimilars"];

  const type = serviceType.toLowerCase();
  if (easy.some((s) => type.includes(s))) return "Easy";
  if (moderate.some((s) => type.includes(s))) return "Moderate";
  if (complex.some((s) => type.includes(s))) return "Complex";
  return "Moderate"; // Default
}

/**
 * Display the AI-generated plan in the UI
 * @param {Object} plan - The AI-generated plan object
 */
export function displayPlan(plan) {
  // Store plan globally for download functionality
  window.currentPlan = plan;

  const planResult = document.getElementById("plan-result");
  if (!planResult) return;

  // Build initiatives HTML
  let initiativesHTML = "";
  plan.plan.forEach((initiative) => {
    initiativesHTML += `
      <div class="bg-white border border-hairline rounded-md p-6">
        <div class="flex justify-between items-start mb-4">
          <h4 class="font-bold text-xl text-brand-navy font-heading">${escapeHTML(initiative.title)}</h4>
          <span class="px-3 py-1 bg-surface-3 text-brand-navy text-xs font-bold rounded-full uppercase tracking-widest">Priority ${escapeHTML(initiative.priority)}</span>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <div class="min-w-0">
            <p class="text-xs text-ink-meta uppercase font-bold tracking-wider mb-1">Owner</p>
            <p class="font-semibold text-brand-navy text-sm">${escapeHTML(initiative.owner_role)}</p>
          </div>
          <div class="min-w-0">
            <p class="text-xs text-ink-meta uppercase font-bold tracking-wider mb-1">Timeline</p>
            <p class="font-semibold text-brand-navy text-sm">Week ${escapeHTML(initiative.start_week)} - ${escapeHTML(initiative.start_week + (initiative.duration_weeks || 0))}</p>
          </div>
          <div class="min-w-0">
            <p class="text-xs text-ink-meta uppercase font-bold tracking-wider mb-1">ROI</p>
            <p class="font-semibold text-brand-navy text-sm">${escapeHTML(initiative.ROI)}</p>
          </div>
        </div>
        <div class="mb-6">
          <p class="text-xs text-ink-meta uppercase font-bold tracking-wider mb-2">Monthly Revenue Lift</p>
          <p class="text-2xl font-bold text-brand-navy font-heading tabular-nums">$${(initiative.expected_monthly_revenue_lift || 0).toLocaleString()}</p>
        </div>
        <div class="mb-6">
          <p class="text-xs text-ink-meta uppercase font-bold tracking-wider mb-3">Tasks</p>
          <ul class="space-y-2">
            ${initiative.tasks.map(task => `
              <li class="flex items-start gap-2 text-sm text-ink-muted">
                <span class="text-brand-navy mt-0.5">${icon("check", "w-4 h-4")}</span>
                <span><strong class="text-brand-navy">${escapeHTML(task.title)}</strong> <span class="text-ink-meta">(${escapeHTML(task.owner)}, ${escapeHTML(task.est_hours)}h)</span></span>
              </li>
            `).join('')}
          </ul>
        </div>
        <div class="pt-4 border-t border-hairline flex flex-wrap gap-4 text-xs text-ink-meta">
          <p><span class="font-bold text-ink-meta uppercase tracking-tighter mr-1">Difficulty:</span> ${getImplementationDifficulty(initiative.service_type || initiative.title)}</p>
          <p><span class="font-bold text-ink-meta uppercase tracking-tighter mr-1">Mitigations:</span> ${(initiative.top_2_mitigations || initiative.mitigations || []).join(", ")}</p>
        </div>
      </div>
    `;
  });

  // Build validation HTML
  let validationHTML = `<p class='text-brand-navy font-medium flex items-center gap-2'>${icon("check")} No validation issues found.</p>`;
  if (plan.validation && plan.validation.length > 0) {
    let issuesHTML = "";
    plan.validation.forEach((item) => {
      issuesHTML += `<li class="flex items-start gap-2">
        <span class="text-brand-amber font-bold">!</span>
        <span>${item}</span>
      </li>`;
    });
    validationHTML = `
      <p class="font-bold text-amber-700 mb-3 uppercase text-xs tracking-widest">Inconsistencies detected:</p>
      <ul class="space-y-2 text-sm text-ink-muted">
        ${issuesHTML}
      </ul>
    `;
  }

  // Create the plan HTML
  planResult.innerHTML = `
    <div>
      <div class="flex items-center gap-4 mb-8">
        <div class="text-brand-navy">
          <svg xmlns="http://www.w3.org/2000/svg" class="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
          </svg>
        </div>
        <h2 class="text-3xl font-bold text-brand-navy font-heading tracking-tight">AI-Generated Pharmacy Action Plan</h2>
      </div>

      <!-- Executive Summary -->
      <div class="mb-10 p-6 bg-white rounded-md border border-hairline">
        <h3 class="font-bold text-brand-navy mb-4 font-heading flex items-center gap-2 uppercase text-xs tracking-widest">${icon("clipboard-list")} Executive Summary</h3>
        <p class="text-brand-navy leading-relaxed font-medium">${escapeHTML(plan.executive_summary).replace(/\n/g, "<br>")}</p>
      </div>

      <!-- Initiatives -->
      <div class="mb-12">
        <h3 class="font-bold text-brand-navy mb-6 font-heading uppercase text-xs tracking-widest flex items-center gap-2">
          ${icon("target")} Implementation Initiatives
        </h3>
        <div class="space-y-6">
          ${initiativesHTML}
        </div>
      </div>

      <!-- Financial Breakdown -->
      <div class="mb-10 p-6 bg-white rounded-md border border-hairline">
        <h3 class="font-bold text-brand-navy mb-6 font-heading uppercase text-xs tracking-widest flex items-center gap-2">
          ${icon("circle-dollar-sign")} Financial Breakdown
        </h3>
        <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
          <div class="space-y-4">
            ${
              plan.overallFinancials
                ? `
              <div class="min-w-0">
                <p class="text-ink-meta text-xs font-bold uppercase tracking-widest mb-1">Payback Period</p>
                <p class="text-2xl font-bold font-heading">${plan.overallFinancials.paybackArithmetic || "N/A"}</p>
              </div>
              <div class="min-w-0">
                <p class="text-ink-meta text-xs font-bold uppercase tracking-widest mb-1">Total ROI</p>
                <p class="text-2xl font-bold font-heading">${plan.overallFinancials.roiArithmetic || "N/A"}</p>
              </div>
            `
                : `
              <div class="min-w-0">
                <p class="text-ink-meta text-xs font-bold uppercase tracking-widest mb-1">Payback Period</p>
                <p class="text-2xl font-bold font-heading">${plan.financial_breakdown && plan.financial_breakdown.payback_period_months ? plan.financial_breakdown.payback_period_months.toFixed(1) + ' months' : "N/A"}</p>
              </div>
            `
            }
          </div>
          <div class="space-y-4">
            <div class="min-w-0">
              <p class="text-ink-meta text-xs font-bold uppercase tracking-widest mb-1">Total Monthly Revenue Lift</p>
              <p class="text-3xl font-bold font-heading tabular-nums">$${(typeof (plan.overallFinancials?.monthlyRevenueLift) === "number" ? plan.overallFinancials.monthlyRevenueLift : (plan.financial_breakdown?.overall?.monthly_revenue_lift_total) || 0).toLocaleString()}</p>
            </div>
            <div class="min-w-0">
              <p class="text-ink-meta text-xs font-bold uppercase tracking-widest mb-1">Total Investment</p>
              <p class="text-2xl font-bold font-heading tabular-nums">$${(typeof (plan.overallFinancials?.totalInvestment) === "number" ? plan.overallFinancials.totalInvestment : (plan.financial_breakdown?.overall?.one_time_total) || 0).toLocaleString()}</p>
            </div>
          </div>
        </div>
        <div class="mt-8 pt-6 border-t border-hairline">
          <pre class="text-xs font-mono text-ink-meta whitespace-pre-wrap">${escapeHTML(plan.overallFinancials?.roiArithmetic || (plan.financial_breakdown?.arithmetic) || "Details not available")}</pre>
        </div>
      </div>

      <!-- Validation & Notes -->
      <div class="p-6 bg-white rounded-md border border-hairline">
        <h3 class="font-bold text-brand-navy mb-4 font-heading uppercase text-xs tracking-widest flex items-center gap-2">
          ${icon("triangle-alert")} Validation & Notes
        </h3>
        <div class="text-sm text-ink-muted">
          ${validationHTML}
          ${plan.notes ? `<div class="mt-4 pt-4 border-t border-hairline italic text-ink-meta">${escapeHTML(plan.notes)}</div>` : ""}
        </div>
      </div>
    </div>
  `;

  // Initialize Mermaid charts
  setTimeout(() => {
    if (typeof mermaid !== "undefined") {
      try {
        mermaid.initialize({
          startOnLoad: true,
          theme: "default",
        });

        // Try to render all mermaid charts
        const mermaidElements = document.querySelectorAll(".mermaid");
        mermaidElements.forEach((element, index) => {
          try {
            mermaid.init(undefined, element);
            console.log(`Mermaid chart ${index + 1} rendered successfully`);
          } catch (mermaidError) {
            console.error(`Mermaid chart ${index + 1} failed:`, mermaidError);
            // Show the raw text as fallback
            element.innerHTML = `<div class="alert alert-warning">
              <p class="font-semibold">Chart rendering failed</p>
              <pre class="text-sm mt-2 whitespace-pre-wrap">${element.textContent}</pre>
            </div>`;
          }
        });
      } catch (initError) {
        console.error("Mermaid initialization failed:", initError);
      }
    } else {
      console.error("Mermaid library not loaded");
    }
  }, 500);

  // Add debug info section
  const debugInfoHtml = `
    <div class="mt-6 p-4 bg-white rounded-md border border-hairline">
      <h3 class="font-semibold mb-2 text-brand-navy">Debug Information</h3>
      <p class="text-sm text-ink-muted mb-2">Checksum: <span class="font-mono">${escapeHTML(plan.metadata && plan.metadata.checksum ? plan.metadata.checksum : "N/A")}</span></p>
      <p class="text-sm text-ink-muted mb-2">Use this info when reporting issues for faster support.</p>
      <button onclick="copyDebugInfo()" class="btn btn--ghost">Copy Debug Info</button>
    </div>
  `;
  planResult.innerHTML += debugInfoHtml;

  planResult.classList.remove("hidden");

  // Show the download button
  document.getElementById("download-plan-btn").classList.remove("hidden");
}

/**
 * Show loading state for AI plan generation
 */
export function showLoading() {
  const loadingEl = document.getElementById("plan-loading");
  const resultEl = document.getElementById("plan-result");

  // Disable all generation buttons
  const buttonsToDisable = [
    "generate-quick-plan-btn",
    "generate-full-plan-btn",
    "preview-plan-btn",
    "copy-payload-btn",
  ];

  buttonsToDisable.forEach((id) => {
    const btn = document.getElementById(id);
    if (btn) btn.disabled = true;
  });

  loadingEl.classList.remove("hidden");
  resultEl.classList.add("hidden");
}

/**
 * Hide loading state for AI plan generation
 */
export function hideLoading() {
  const loadingEl = document.getElementById("plan-loading");

  // Enable all generation buttons
  const buttonsToEnable = [
    "generate-quick-plan-btn",
    "generate-full-plan-btn",
    "preview-plan-btn",
    "copy-payload-btn",
  ];

  buttonsToEnable.forEach((id) => {
    const btn = document.getElementById(id);
    if (btn) btn.disabled = false;
  });

  loadingEl.classList.add("hidden");
}

/**
 * Download plan functionality with multiple format options
 */
export function downloadPlan() {
  const planResult = document.getElementById("plan-result");
  if (!planResult || planResult.classList.contains("hidden")) {
    alert("No plan to download. Please generate a plan first.");
    return;
  }

  // Extract plan data from the displayed result
  const plan = window.currentPlan;
  if (!plan) {
    alert("Plan data not found. Please generate a plan first.");
    return;
  }

  // Create a modal with download options
  const modal = document.createElement("div");
  modal.setAttribute("role", "dialog");
  modal.setAttribute("aria-modal", "true");
  modal.setAttribute("aria-label", "Download Action Plan");
  modal.className =
    "fixed inset-0 bg-scrim flex items-center justify-center z-50";
  modal.innerHTML = `
    <div class="bg-white rounded-lg p-8 max-w-md w-full mx-4 shadow-lg border border-hairline">
      <h2 class="text-2xl font-bold text-brand-navy mb-4 font-heading tracking-tight text-center">Download Action Plan</h2>
      <p class="text-ink-meta text-sm mb-8 text-center">Select your preferred professional format for distribution or archiving.</p>
      
      <div class="space-y-4">
        <button
          class="btn btn--primary w-full !justify-between group"
          onclick="downloadPlanAsHTML()"
        >
          <span class="flex items-center gap-2">${icon("file-text")} Download as HTML</span>
          <span class="opacity-60 group-hover:translate-x-1 transition-all">${icon("arrow-right")}</span>
        </button>
        
        <button
          class="btn btn--ghost w-full !justify-between group"
          onclick="downloadPlanAsPDF()"
        >
          <span class="flex items-center gap-2">${icon("file")} Download as PDF</span>
          <span class="opacity-60 group-hover:translate-x-1 transition-all">${icon("arrow-right")}</span>
        </button>
        
        <button
          class="btn btn--ghost w-full !justify-between group"
          onclick="downloadPlanAsCSV()"
        >
          <span class="flex items-center gap-2">${icon("table")} Calculator Data (CSV)</span>
          <span class="opacity-60 group-hover:translate-x-1 transition-all">${icon("arrow-right")}</span>
        </button>
        
        <button
          class="btn btn--ghost w-full mt-4"
          onclick="window.closePlanDownloadModal()"
        >
          Cancel
        </button>
      </div>
      
      <p class="text-xs text-ink-meta mt-8 text-center uppercase tracking-widest font-bold">
        PharmIQ | Infrastructure for Choice
      </p>
    </div>
  `;

  document.body.appendChild(modal);
  window.currentDownloadModal = modal;

  // Expose download functions to window
  window.downloadPlanAsHTML = () => {
    downloadPlanHTML(plan);
    window.closePlanDownloadModal();
  };

  window.downloadPlanAsPDF = () => {
    downloadPlanPDF(plan);
    window.closePlanDownloadModal();
  };

  window.downloadPlanAsCSV = () => {
    downloadPlanCSV(plan);
    window.closePlanDownloadModal();
  };

  window.closePlanDownloadModal = () => {
    const m = window.currentDownloadModal;
    if (m && m.parentNode) {
      m.parentNode.removeChild(m);
    }
  };
}

/**
 * Get debug info for support
 */
export function getDebugInfo() {
  const inputs = {};
  document.querySelectorAll(".calc-input").forEach((el) => {
    inputs[el.id] = el.value;
  });
  const maxInvestment = document.getElementById("max-investment")?.value || "";
  return {
    version: "1.0",
    timestamp: new Date().toISOString(),
    inputValues: inputs,
    userPreferences: {
      maxInvestment,
      timeHorizon: document.getElementById("time-horizon")?.value || "",
      detailLevel: document.getElementById("detail-level")?.value || "",
    },
    userAgent: navigator.userAgent,
  };
}

/**
 * Copy debug info to clipboard
 */
export function copyDebugInfo() {
  const debugInfo = getDebugInfo();
  navigator.clipboard
    .writeText(JSON.stringify(debugInfo, null, 2))
    .then(() => {
      alert("Debug info copied to clipboard!");
    })
    .catch((err) => {
      console.error("Failed to copy debug info:", err);
      alert("Failed to copy debug info. Check console for details.");
    });
}

/**
 * Display calculation provenance and rate definitions
 */
export function displayProvenance() {
  const provenanceEl = document.getElementById("definitions");
  if (!provenanceEl) return;

  let html =
    '<h2 class="text-xl font-bold mb-4 font-heading text-brand-navy">Definitions & Rate Sources</h2>';
  html +=
    '<p class="text-xs text-ink-meta mb-6 uppercase tracking-widest font-bold">Last updated: October 2024 (based on 8CPA guidelines)</p>';

  // Collect unique rates from services
  const rates = {};
  Object.values(servicesData).forEach((part) => {
    part.forEach((service) => {
      if (service.fundedRateDesc && service.fundedRateDesc !== "N/A") {
        if (!rates[service.fundedRateDesc]) {
          rates[service.fundedRateDesc] = [];
        }
        rates[service.fundedRateDesc].push(service.name);
      }
      if (service.fields) {
        service.fields.forEach((f) => {
          if (f.fundedRateDesc && f.fundedRateDesc !== "N/A") {
            if (!rates[f.fundedRateDesc]) {
              rates[f.fundedRateDesc] = [];
            }
            rates[f.fundedRateDesc].push(`${service.name} (${f.name})`);
          }
        });
      }
    });
  });

  html += '<ul class="space-y-3 text-sm text-ink-muted mb-8">';
  Object.entries(rates).forEach(([rate, services]) => {
    html += `<li class="flex items-start gap-2"><span class="text-brand-teal font-bold">•</span><span><strong class="text-brand-navy">${escapeHTML(services.join(", "))}:</strong> ${escapeHTML(rate)}</span></li>`;
  });
  html += "</ul>";
  html +=
    '<button onclick="copyDebugInfo()" class="btn btn--ghost">Copy Debug Information</button>';

  provenanceEl.innerHTML = html;
}
