// Calculation Functions
// Pure functions: no DOM access, so they can be tested directly.

import { SERVICES, serviceById } from "./services.js";
import { rateOn } from "./rates.js";
import { state as storeState } from "./state.js";

const audFormatter = new Intl.NumberFormat("en-AU", {
  style: "currency",
  currency: "AUD",
});

/**
 * Format a number as Australian currency
 * @param {number} value - The numeric value to format
 * @returns {string} Formatted currency string
 */
export const formatCurrency = (value) => {
  if (typeof value !== "number" || !isFinite(value)) {
    return "$0.00";
  }

  // Handle extremely large numbers (prevent overflow display)
  if (Math.abs(value) > 999999999) {
    return "$999,999,999.99+";
  }

  return audFormatter.format(value);
};

/** Today in the user's own time zone, as "YYYY-MM-DD". */
export const today = () => new Date().toLocaleDateString("en-CA");

/**
 * Value one service for the rates in force on `date`. Anything that relies on an
 * unconfirmed rate or estimate is left out and listed in `excluded`.
 */
export function evaluateService(id, values, date = today()) {
  const excluded = new Set();
  const rate = (rateId) => {
    const period = rateOn(rateId, date);
    if (!period) return 0;
    if (period.status !== "confirmed") {
      excluded.add(rateId);
      return 0;
    }
    return period.amount;
  };
  const result = serviceById[id].calc(values, rate, (rateId) => excluded.add(rateId));
  return {
    ...result,
    additional: Math.max(0, result.additional),
    excluded: [...excluded],
  };
}

export function evaluateAll(state, date = today()) {
  const items = SERVICES.map((service) => ({
    id: service.id,
    name: service.name,
    part: service.part,
    ...evaluateService(service.id, state.services[service.id], date),
  }));
  return {
    items,
    totalCurrent: items.reduce((sum, item) => sum + item.current, 0),
    totalAdditional: items.reduce((sum, item) => sum + item.additional, 0),
  };
}

/** The services with room to grow, as rows for the copyable prompt. */
export function collectCurrentAnalysisData(state = storeState, date = today()) {
  return evaluateAll(state, date)
    .items.filter((item) => item.additional > 0)
    .map((item) => ({
      id: item.id,
      name: item.name,
      currentValue: Math.round(item.current),
      potentialValue: Math.round(item.current + item.additional),
      additionalValue: Math.round(item.additional),
      growthPercentage:
        item.current > 0 ? Math.round((item.additional / item.current) * 100) : 100,
    }));
}

function fnv1a32(text) {
  let hash = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 0x01000193);
  }
  return (hash >>> 0).toString(16).padStart(8, "0");
}

/**
 * Generate compressed structured payload for the copyable prompt
 */
export function generatePayload(userPreferences = {}, rawDataOverride = null) {
  const rawData = rawDataOverride || collectCurrentAnalysisData();
  if (!rawData.length) return null;

  let totalCurrentMonthly = 0;

  const processedData = rawData.map((service) => {
    const annualDelta = service.additionalValue;
    const monthlyDelta = annualDelta / 12;

    totalCurrentMonthly += service.currentValue / 12;

    return {
      id: service.id,
      name: service.name,
      currentValue: service.currentValue,
      potentialValue: service.potentialValue,
      monthlyRevenueImpact: monthlyDelta,
      annualRevenueImpact: Math.round(monthlyDelta * 12),
      assumptions: `Based on standard pharmacy implementation for ${service.name}`,
    };
  });

  const rankedByImpact = [...processedData].sort((a, b) => b.monthlyRevenueImpact - a.monthlyRevenueImpact);
  const top6Ids = new Set(rankedByImpact.slice(0, 6).map((d) => d.id));
  processedData.forEach((item) => { item.included = top6Ids.has(item.id); });

  const topDrivers = rankedByImpact.slice(0, Math.min(8, rankedByImpact.length));
  const includedMonthlyDelta = topDrivers.filter((d) => d.included).reduce((sum, d) => sum + d.monthlyRevenueImpact, 0);

  // "Other items" = everything not surfaced in topDrivers (ranked 9+).
  const topDriverIds = new Set(topDrivers.map((d) => d.id));
  const otherItems = processedData.filter((d) => !topDriverIds.has(d.id));
  const otherMonthlyImpact = otherItems.reduce((sum, d) => sum + d.monthlyRevenueImpact, 0);

  const payload = {
    metadata: {
      calculatorVersion: "2.0.0",
      generatedAt: new Date().toISOString(),
      currency: "AUD",
      timeUnit: "month",
      data_provenance: "Derived from centralized application state",
      financial_mode: "revenue_only",
    },
    summaryMetrics: {
      scope: "selected_initiatives",
      currentMonthlyRevenue: Math.round(totalCurrentMonthly),
      projectedMonthlyRevenue: Math.round(totalCurrentMonthly + includedMonthlyDelta),
      monthlyRevenueDelta: Math.round(includedMonthlyDelta),
      // Delta from selected drivers only.
      selectedMonthlyRevenueDelta: Math.round(includedMonthlyDelta),
      estimatedAnnualDelta: Math.round(includedMonthlyDelta * 12),
      itemCount: processedData.length,
      totalInvestment: userPreferences.maxInvestment || 0,
      computedFrom: topDrivers.filter((d) => d.included).map((d) => d.id),
    },
    topDrivers: topDrivers.map((driver) => ({
      id: driver.id,
      name: driver.name,
      currentValue: driver.currentValue,
      targetValue: driver.potentialValue,
      unit: "AUD/year",
      monthlyRevenueImpact: Math.round(driver.monthlyRevenueImpact),
      annualRevenueImpact: Math.round(driver.annualRevenueImpact),
      included: driver.included,
      assumptions: driver.assumptions,
    })),
    otherItemsSummary: {
      count: otherItems.length,
      combinedMonthlyImpact: Math.round(otherMonthlyImpact),
      combinedOneTimeCost: null,
      combinedRecurringAnnualCost: null,
    },
    overallFinancials: (() => {
      const investment = userPreferences.maxInvestment || 0;
      const monthlyLift = includedMonthlyDelta || 0;
      const annualLift = Math.round(monthlyLift * 12);

      let roiNumeric = investment > 0 ? (annualLift / investment) * 100 : null;
      let paybackMonths = investment > 0 && monthlyLift > 0 ? investment / monthlyLift : Infinity;

      return {
        roi: roiNumeric === null ? null : Number(roiNumeric.toFixed(1)),
        paybackMonths: paybackMonths === Infinity ? Infinity : Number(paybackMonths.toFixed(1)),
        roiArithmetic: investment > 0 ? `${annualLift} / ${investment} * 100 = ${roiNumeric.toFixed(1)}%` : "N/A",
        paybackArithmetic: investment > 0 && monthlyLift > 0 ? `${investment} / ${monthlyLift} = ${paybackMonths.toFixed(1)} months` : "N/A",
        monthlyRevenueLift: Math.round(monthlyLift),
        annualRevenueLift: annualLift,
        totalInvestment: investment,
      };
    })(),
    userPreferences: {
      maxInvestment: userPreferences.maxInvestment || 15000,
      timeHorizonMonths: userPreferences.timeHorizonMonths || 12,
      preferredDepth: userPreferences.preferredDepth || "detailed",
    },
    financial_breakdown: {
      overall: {
        one_time_total: userPreferences.maxInvestment || 0,
        monthly_revenue_lift_total: includedMonthlyDelta,
        annual_revenue_lift_total: includedMonthlyDelta * 12,
      }
    }
  };

  payload.metadata.checksum = fnv1a32(JSON.stringify(payload.topDrivers));
  return payload;
}
