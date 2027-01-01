// UI Functions
// This file contains all DOM manipulation and table generation logic


import { servicesData } from "./serviceData.js";
import { calculateAll } from "./calculations.js";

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
