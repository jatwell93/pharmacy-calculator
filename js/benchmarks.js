// National averages from the 8CPA community pharmacy programs dataset.
// Averages are across pharmacies that claimed, not all pharmacies.
// Values are program funding per claiming pharmacy per month, in dollars.
//   month: November 2026. services: services paid that month.
//   year:  average month from December 2025 to November 2026.

export const BENCHMARK_LABEL = "Average of pharmacies that claimed, not all pharmacies";

export const BENCHMARKS = [
  { key: "daa", name: "DAA", month: 10407747.27 / 5315, services: 316, year: 1941.2 },
  { key: "idaa", name: "IDAA", month: 3125654.8 / 3012, services: 89, year: 1047.55 },
  { key: "medscheck", name: "MedsCheck", month: 2779556.87 / 4072, services: 10.3, year: 693.15 },
  { key: "diabetes", name: "Diabetes MedsCheck", month: 2305149 / 4072, services: 5.7, year: 562.73 },
  { key: "staged", name: "Staged Supply", month: 931010.48 / 3452, services: 6.2, year: 259.41 },
];
