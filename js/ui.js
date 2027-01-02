// UI Functions
// All DOM work: builds the inputs once, then refreshes the results on change.

import { SERVICES, PARTS, serviceById } from "./services.js";
import { RATES, SOURCES, CHECKED, rateOn } from "./rates.js";
import { evaluateAll, formatCurrency, today } from "./calculations.js";
import { forecast, rankOpportunities, compareBenchmarks, targets, totalsAnnouncement } from "./planning.js";
import { BENCHMARK_LABEL } from "./benchmarks.js";
import { FEE_GUIDES, GUIDE_SOURCES, GUIDES_CHECKED } from "./guides.js";
import { setValue, setSetting, saveState, clearState } from "./state.js";
import { clampNotice, readPreference } from "./validation.js";

/** Simple HTML escaping for text placed in markup and attributes. */
function escapeHTML(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

const byId = (id) => document.getElementById(id);
const setText = (id, text) => {
  const el = byId(id);
  if (el) el.textContent = text;
};

const longDate = (date) =>
  new Date(`${date}T00:00:00Z`).toLocaleDateString("en-AU", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });

function sourceLink(sourceKey) {
  const source = SOURCES[sourceKey];
  if (!source.url) return escapeHTML(source.label);
  return `<a class="source-link" href="${escapeHTML(source.url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(source.label)}</a>`;
}

/** The amount in force today, as text. */
function amountText(rateId) {
  const period = rateOn(rateId, today());
  if (!period) return "not payable today";
  if (period.status === "unconfirmed") return "not confirmed";
  if (Array.isArray(period.amount)) return "see payment matrix";
  const amount = formatCurrency(period.amount);
  return period.status === "estimate" ? `${amount} (estimate)` : amount;
}

function rateSummary(service) {
  if (!service.rates.length) return "Your own fee";
  const amounts =
    service.rates.length > 4
      ? "Rates in the table below"
      : service.rates.map((id) => `${escapeHTML(RATES[id].label)}: <strong>${amountText(id)}</strong>`).join("; ");
  const sources = [...new Set(service.rates.map((id) => RATES[id].source))];
  return `${amounts} · ${sources.map(sourceLink).join(", ")} · checked ${longDate(CHECKED)}`;
}

const guideRange = ({ low, high }) => (low === high ? `${low}` : `${low}–${high}`);

/** The market guide line for a service, or nothing if no price was found. */
function guideText(service) {
  const guide = FEE_GUIDES[service.id];
  if (!guide) return "";
  const range = guide.low === guide.high ? `about $${guide.low}` : `$${guide.low}–$${guide.high}`;
  const links = guide.sources
    .map((key) => {
      const { label, url } = GUIDE_SOURCES[key];
      return `<a class="source-link" href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(label)}</a>`;
    })
    .join(", ");
  const note = guide.note ? ` ${escapeHTML(guide.note)}` : "";
  return `<p class="service-meta">Market guide: ${range} per ${escapeHTML(guide.per)} (${links}; checked ${longDate(GUIDES_CHECKED)}).${note} It is not counted: research and enter your own fee, as prices differ between pharmacies and areas.</p>`;
}

function field(service, input, value) {
  const id = `${service.id}-${input.key}`;
  const data = `id="${id}" data-service="${service.id}" data-key="${input.key}"`;
  if (input.type === "checkbox") {
    return `<label class="field field--check" for="${id}"><input type="checkbox" ${data} ${value ? "checked" : ""}> ${escapeHTML(input.label)}</label>`;
  }
  const guide = input.key.startsWith("fee") ? FEE_GUIDES[service.id] : null;
  const hint = guide ? `placeholder="e.g. ${guideRange(guide)}"` : "";
  const control =
    input.type === "select"
      ? `<select class="input" ${data}>${input.options
          .map(([option, label]) => `<option value="${option}" ${option === value ? "selected" : ""}>${escapeHTML(label)}</option>`)
          .join("")}</select>`
      : `<input type="number" inputmode="decimal" class="calc-input" min="0" ${input.max ? `max="${input.max}"` : ""} ${data} ${hint} value="${value || ""}">`;
  return `<div class="field"><label for="${id}">${escapeHTML(input.label)}</label>${control}</div>`;
}

function serviceBlock(service, values) {
  return `
    <article class="service-row" id="svc-${service.id}">
      <div class="service-head">
        <h3>${escapeHTML(service.name)}</h3>
        <dl class="service-values">
          <div><dt>Current a year</dt><dd id="current-val-${service.id}" class="tabular-nums"></dd></div>
          <div><dt>Extra a year</dt><dd id="additional-val-${service.id}" class="tabular-nums font-bold"></dd></div>
        </dl>
      </div>
      <p class="service-meta">${rateSummary(service)}</p>
      <div class="service-inputs">${service.inputs.map((i) => field(service, i, values[i.key])).join("")}</div>
      ${guideText(service)}
      ${service.note ? `<p class="service-meta">${escapeHTML(service.note)}</p>` : ""}
      <p class="service-flag" id="flag-${service.id}" hidden></p>
    </article>`;
}

export function renderServices(state) {
  for (const part of Object.keys(PARTS)) {
    const container = byId(`${part}-rows`);
    if (!container) continue;
    container.innerHTML = SERVICES.filter((s) => s.part === part)
      .map((s) => serviceBlock(s, state.services[s.id]))
      .join("");
  }
}

function renderServiceResults(result) {
  for (const item of result.items) {
    setText(`current-val-${item.id}`, formatCurrency(item.current));
    setText(`additional-val-${item.id}`, formatCurrency(item.additional));

    const messages = item.excluded.map((id) =>
      rateOn(id, today())?.status === "estimate"
        ? `${RATES[id].label} is left out until you choose to include your estimate.`
        : `${RATES[id].label} is not confirmed, so it is not counted.`,
    );
    if (item.separate && item.separate.payment > 0) {
      const { payment, salary, net } = item.separate;
      messages.push(
        `Payment up to ${formatCurrency(payment)}, less salary ${formatCurrency(salary)}, leaves ${formatCurrency(net)}.`,
      );
    }
    const flag = byId(`flag-${item.id}`);
    if (flag) {
      flag.textContent = messages.join(" ");
      flag.hidden = !messages.length;
    }
  }
}

function renderGoal(state, result) {
  const progressBar = byId("goal-progress");
  const summary = byId("goal-summary");
  if (!progressBar || !summary) return;

  const t = targets(state.goal, result.totalCurrent);
  const percent = Math.round(t.progress * 100);
  progressBar.value = percent;
  progressBar.textContent = `${percent}%`;

  if (!state.goal) {
    summary.textContent = "Enter a yearly goal to see monthly and weekly targets.";
    return;
  }
  let reach;
  if (!t.gap) {
    reach = "Your current entries already meet this goal.";
  } else if (result.totalAdditional >= t.gap) {
    reach = `The opportunities listed here would cover the ${formatCurrency(t.gap)} gap if you reach your target volumes.`;
  } else {
    reach = `${formatCurrency(t.gap)} to go. The opportunities listed here cover ${formatCurrency(result.totalAdditional)} of it.`;
  }
  summary.textContent = `${percent}% of your goal. That is ${formatCurrency(t.monthly)} a month, or ${formatCurrency(t.weekly)} a week. ${reach}`;
}

function renderNextActions(result) {
  const list = byId("next-actions");
  if (!list) return;
  const top = rankOpportunities(result).slice(0, 5);
  list.innerHTML = top.length
    ? top
        .map(
          (item) =>
            `<li><a class="source-link" href="#svc-${item.id}" data-open="${serviceById[item.id].part}">${escapeHTML(item.name)}</a><span class="tabular-nums">+${formatCurrency(item.additional)} a year</span></li>`,
        )
        .join("")
    : "<li>Set a target above your current volume to see your next best action.</li>";
}

function renderForecast(state) {
  const body = byId("forecast-rows");
  if (!body) return;
  const { months, total } = forecast(state);
  const peak = Math.max(...months.map((m) => m.value), 1);
  body.innerHTML = months
    .map(
      (m) => `<tr role="row">
        <td role="cell" data-label="Month">${m.label}</td>
        <td role="cell" data-label="Estimated value" class="tabular-nums">${formatCurrency(m.value)}</td>
        <td role="cell"><progress class="bar" max="${peak}" value="${m.value}" aria-hidden="true"></progress></td>
      </tr>${m.marker ? `<tr role="row"><td role="cell" colspan="3" class="marker-cell">${escapeHTML(m.marker)}</td></tr>` : ""}`,
    )
    .join("");
  setText("forecast-total", formatCurrency(total));
}

function renderBenchmarks(result) {
  const body = byId("benchmark-rows");
  if (!body) return;
  setText("benchmark-label", `${BENCHMARK_LABEL}. Program funding only, without patient fees.`);
  body.innerHTML = compareBenchmarks(result)
    .map(
      (b) => `<tr role="row">
        <td role="cell" data-label="Program">${b.name}</td>
        <td role="cell" data-label="Your store a month" class="tabular-nums font-bold">${formatCurrency(b.store)}</td>
        <td role="cell" data-label="November 2026" class="tabular-nums">${formatCurrency(b.month)} (${b.services} services)</td>
        <td role="cell" data-label="12-month average" class="tabular-nums">${formatCurrency(b.year)}</td>
      </tr>`,
    )
    .join("");
}

export function renderResults(state) {
  const result = evaluateAll(state);
  setText("total-current-value", formatCurrency(result.totalCurrent));
  setText("total-additional-value", formatCurrency(result.totalAdditional));
  setText("total-potential-value", formatCurrency(result.totalCurrent + result.totalAdditional));
  setText("running-current", formatCurrency(result.totalCurrent));
  setText("running-additional", formatCurrency(result.totalAdditional));
  setText("running-total", formatCurrency(result.totalCurrent + result.totalAdditional));
  renderServiceResults(result);
  renderGoal(state, result);
  renderNextActions(result);
  renderForecast(state);
  renderBenchmarks(result);
}

/** Announce the totals once typing pauses, and only if they changed. */
function totalsAnnouncer(state) {
  let spoken = totalsAnnouncement(evaluateAll(state));
  let timer;
  return () => {
    clearTimeout(timer);
    timer = setTimeout(() => {
      const next = totalsAnnouncement(evaluateAll(state));
      if (next === spoken) return;
      spoken = next;
      setText("totals-status", next);
    }, 1000);
  };
}

/** The number in use for a field, and what to say if it is not the one typed. */
function numberInUse(state, input, commit) {
  const { service, key, setting, preference } = input.dataset;
  const { value: raw, validity } = input;
  const { badInput } = validity;
  if (preference !== undefined) {
    // Reported while typing, even when empty: a note that first appeared on blur
    // would move the prompt buttons out from under the click.
    return readPreference(raw, Number(input.defaultValue), { whole: preference === "whole", badInput });
  }
  const value = service ? state.services[service][key] : state[setting];
  // An empty field may just be mid-edit, so it is only reported on commit.
  const message = raw === "" && !commit ? null : clampNotice(raw, value, { badInput });
  return { value, message };
}

/**
 * Say so when the number in use differs from the one in the field. While the
 * user types only the note appears; on commit the field is corrected too.
 */
function showClamp(state, input, commit) {
  const { service, setting, preference } = input.dataset;
  if (input.type !== "number" || !(service || setting || preference !== undefined)) return;
  const { value, message } = numberInUse(state, input, commit);
  const noteId = `${input.id}-note`;
  let note = byId(noteId);

  if (!message) {
    // A corrected field keeps its note until the user edits it again.
    if (commit) return;
    note?.remove();
    input.removeAttribute("aria-describedby");
    setText("field-status", "");
    return;
  }

  if (commit) input.value = value;
  if (!note) {
    note = document.createElement("p");
    note.id = noteId;
    note.className = "field-note";
    input.after(note);
    input.setAttribute("aria-describedby", noteId);
  }
  if (note.textContent === message) return;
  note.textContent = message;
  const serviceName = service ? `${serviceById[service].name}, ` : "";
  setText("field-status", `${serviceName}${input.labels[0]?.textContent}: ${message}`);
}

/** Update state as the user types, remember it, and refresh the results. */
export function setupEventListeners(state, storage) {
  const announceTotals = totalsAnnouncer(state);
  const onEdit = ({ target }) => {
    const { service, key, setting } = target.dataset;
    const value = target.type === "checkbox" ? target.checked : target.value;
    if (service) setValue(state, service, key, value);
    else if (setting) setSetting(state, setting, value);
    // Plan preferences are not saved; they only need their note.
    else return showClamp(state, target, false);
    saveState(state, storage);
    renderResults(state);
    showClamp(state, target, false);
    announceTotals();
  };
  // "input" covers number, select and checkbox edits; "change" would repeat the work.
  document.addEventListener("input", onEdit);
  // Enter fires "change"; "focusout" also catches unreadable input, which does not.
  const onCommit = ({ target }) => showClamp(state, target, true);
  document.addEventListener("change", onCommit);
  document.addEventListener("focusout", onCommit);

  byId("clear-data")?.addEventListener("click", () => {
    if (!window.confirm("Clear the entries saved in this browser?")) return;
    clearState(storage);
    window.location.reload();
  });

  // A "next best action" link opens its section before jumping to the service.
  byId("next-actions")?.addEventListener("click", (event) => {
    const part = event.target.closest("[data-open]")?.dataset.open;
    const toggle = document.querySelector(`[data-accordion-target="#${part}-body"]`);
    if (toggle?.getAttribute("aria-expanded") === "false") toggle.click();
  });
}

/** Get debug info for support */
function getDebugInfo(state) {
  return {
    version: "2.0",
    timestamp: new Date().toISOString(),
    // Owner and action are free text, so they stay out of support reports.
    // Goals are a whitelist: a new goal field (see addGoal and loadTracker in
    // state.js) is left out until it is added here.
    state: {
      ...state,
      tracker: {
        ...state.tracker,
        goals: state.tracker.goals.map(({ id, months, shape }) => ({ id, months, shape })),
      },
    },
    userAgent: navigator.userAgent,
  };
}

export function copyDebugInfo(state) {
  navigator.clipboard
    .writeText(JSON.stringify(getDebugInfo(state), null, 2))
    .then(() => alert("Debug info copied to clipboard!"))
    .catch((err) => {
      console.error("Failed to copy debug info:", err);
      alert("Failed to copy debug info. Check console for details.");
    });
}

const STATUS = { confirmed: "Confirmed", unconfirmed: "Not confirmed", estimate: "Your estimate" };

const applies = ({ from, to }) => {
  if (from && to) return `${longDate(from)} to ${longDate(to)}`;
  if (from) return `From ${longDate(from)}`;
  if (to) return `Until ${longDate(to)}`;
  return "Current";
};

/** The rate register, with a source and checked date for every amount. */
export function displayProvenance() {
  const provenanceEl = byId("definitions");
  if (!provenanceEl) return;

  const rows = Object.values(RATES)
    .flatMap((rate) =>
      rate.periods.map((period) => {
        let amount;
        if (Array.isArray(period.amount)) amount = "By prescription volume and category";
        else if (period.amount === null) amount = "Not published";
        else amount = formatCurrency(period.amount);
        return `<tr role="row">
          <td role="cell" data-label="Rate">${escapeHTML(rate.label)}</td>
          <td role="cell" data-label="Amount" class="tabular-nums">${amount}</td>
          <td role="cell" data-label="Applies">${applies(period)}</td>
          <td role="cell" data-label="Status">${STATUS[period.status]}</td>
          <td role="cell" data-label="Source">${sourceLink(rate.source)}</td>
        </tr>`;
      }),
    )
    .join("");

  provenanceEl.innerHTML = `
    <details>
      <summary class="text-xl font-bold font-heading text-brand-navy">Rates and sources</summary>
      <p class="service-meta">Checked ${longDate(CHECKED)}. Amounts are ex GST where the source says so.</p>
      <table class="data-table" role="table">
        <thead role="rowgroup"><tr role="row">${["Rate", "Amount", "Applies", "Status", "Source"].map((h) => `<th role="columnheader">${h}</th>`).join("")}</tr></thead>
        <tbody role="rowgroup">${rows}</tbody>
      </table>
      <button type="button" id="copy-debug" class="btn btn--ghost">Copy Debug Information</button>
    </details>`;
}
