// Rate register: every funded amount, when it applies and where it came from.
// Dates are "YYYY-MM-DD" strings, so they compare correctly as text.
// status: "confirmed" counts in totals, "unconfirmed" never does, and
// "estimate" only once the user says so.

export const CHECKED = "2027-01-01";

const PPA = "https://www.ppaonline.com.au";

export const SOURCES = {
  daa: { label: "PPA dose administration aids", url: `${PPA}/programs/medication-adherence-programs-2/dose-administration-aids` },
  idaa: { label: "PPA Indigenous dose administration aids", url: `${PPA}/programs/medication-adherence-programs-2/indigenous-dose-administration-aids` },
  staged: { label: "PPA Staged Supply", url: `${PPA}/programs/medication-adherence-programs-2/staged-supply` },
  odt: { label: "PPA opioid dependence treatment", url: `${PPA}/programs/medication-adherence-programs-2/odt` },
  medscheck: { label: "PPA MedsCheck", url: `${PPA}/programs/medication-management-programs/medscheck-and-diabetes-medscheck` },
  hmr: { label: "PPA Home Medicines Review", url: `${PPA}/programs/medication-management-programs/home-medicines-review` },
  rmmr: {
    label: "PPA RMMR and QUM",
    url: `${PPA}/programs/medication-management-programs/residential-medication-management-review-and-quality-use-of-medicines`,
  },
  ppaChanges: {
    label: "PPA 1 July 2026 payment changes",
    url: "https://ppaonline.com.au/wp-content/uploads/2026/06/1-July-2026-TCs-and-payment-changes.pdf",
  },
  nipvipExpansion: { label: "PPA NIPVIP expansion", url: `${PPA}/nipvip-program-expansion` },
  covid: {
    label: "PPA COVID-19 transition to NIP",
    url: `${PPA}/covid-19-transition-to-the-national-immunisation-program-nip`,
  },
  vic: {
    label: "Victorian Community Pharmacist Program",
    url: "https://www.health.vic.gov.au/primary-care/community-pharmacist-program-resources-for-pharmacists",
  },
  trial: {
    label: "Women's health trial announcement",
    url: "https://www.health.gov.au/ministers/the-hon-mark-butler-mp/media/womens-health-trial-to-expand-access-to-cheaper-medicines",
  },
  pharmaPrograms: {
    label: "PharmaPrograms sheet, 1 July 2026",
    url: "https://pharmaprograms.com.au/programs/",
  },
  rpma: {
    label: "RPMA payment matrix 2026-27",
    url: `${PPA}/wp-content/uploads/2026/06/RPMA-Payment-Matrix-2026-27.pdf`,
  },
  none: { label: "No source found", url: null },
};

const confirmed = (amount, from = null, to = null) => ({ amount, from, to, status: "confirmed" });
// A past amount carried from an earlier version, with no current document.
const superseded = (amount, to) => ({ amount, from: null, to, status: "unconfirmed" });
const rate = (label, source, ...periods) => ({ label, source, checked: CHECKED, periods });
const flat = (label, source, amount) => rate(label, source, confirmed(amount));

// Pharmacy volume bands (upper limit) and payments for MMM 3, 4, 5, 6 and 7.
const RPMA_MATRIX = [
  [22100, 30950, 42675, 54400, 77850, 101300],
  [44200, 27600, 37650, 47700, 67800, 87900],
  [55250, 24250, 32625, 41000, 57750, 74500],
  [66300, 20900, 27600, 34300, 47700, 61100],
  [77350, 17550, 22575, 27600, 37650, 47700],
  [88400, 14200, 17550, 20900, 27600, 34300],
  [99450, 10850, 12525, 14200, 17550, 20900],
];

const thn = (label, fee) => rate(label, "ppaChanges", confirmed(fee, "2026-07-01"));

// Aged care on-site pharmacist: maximum annual payment for each 50-bed band.
const ACOP = [28991.69, 57983.38, 86975.07, 115966.76, 145277.04, 174268.73, 203260.42];
const acop = Object.fromEntries(
  ACOP.map((amount, i) => [
    `acop-${i + 1}`,
    rate(`ACOP band ${i + 1} (per year)`, "ppaChanges", confirmed(amount, "2026-07-01")),
  ]),
);

export const RATES = {
  daa: flat("Dose administration aid (per patient per week)", "daa", 6.17),
  idaa: flat("Indigenous dose administration aid (per week)", "idaa", 11.6),
  "staged-first": flat("Staged supply, first pickup in a week", "staged", 8.12),
  "staged-extra": flat("Staged supply, each extra pickup", "staged", 4.12),
  medscheck: flat("MedsCheck", "medscheck", 66.53),
  "diabetes-medscheck": flat("Diabetes MedsCheck", "medscheck", 99.79),
  hmr: flat("Home Medicines Review", "hmr", 222.77),
  "hmr-f1": flat("HMR first follow-up", "hmr", 111.39),
  "hmr-f2": flat("HMR second follow-up", "hmr", 55.7),
  rmmr: flat("Residential Medication Management Review", "rmmr", 112.65),
  "rmmr-f1": flat("RMMR first follow-up", "rmmr", 56.33),
  "rmmr-f2": flat("RMMR second follow-up", "rmmr", 28.16),
  "qum-base": flat("Quality Use of Medicines base (per quarter)", "rmmr", 125),
  "qum-bed": flat("Quality Use of Medicines per bed (per quarter)", "rmmr", 12.5),
  "odt-day": flat("Opioid dependence treatment dosing (per day)", "odt", 5.66),
  "odt-injection": flat("Opioid dependence treatment injection", "odt", 22.15),
  covid: rate(
    "COVID-19 vaccination",
    "ppaChanges",
    superseded(28.35, "2026-06-30"),
    confirmed(20.55, "2026-07-01", "2026-09-30"),
  ),
  nipvip: rate(
    "NIPVIP vaccine, age 5 and over",
    "ppaChanges",
    superseded(19.32, "2026-06-30"),
    confirmed(20.55, "2026-07-01"),
  ),
  "nipvip-u5-1": rate("NIPVIP under 5, one vaccine", "nipvipExpansion", confirmed(20.55, "2027-01-01")),
  "nipvip-u5-2": rate("NIPVIP under 5, two vaccines", "nipvipExpansion", confirmed(41.1, "2027-01-01")),
  "nipvip-u5-3": rate("NIPVIP under 5, three or more", "nipvipExpansion", confirmed(45.05, "2027-01-01")),
  "thn-nyxoid-1": thn("Naloxone: Nyxoid, 1 pack", 65.78),
  "thn-nyxoid-2": thn("Naloxone: Nyxoid, 2 packs", 122.32),
  "thn-prenoxad-1": thn("Naloxone: Prenoxad, 1 pack", 68.67),
  "thn-prenoxad-2": thn("Naloxone: Prenoxad, 2 packs", 128.1),
  "thn-ampoule-1": thn("Naloxone ampoules, 1 pack", 31.28),
  "thn-ampoule-2": thn("Naloxone ampoules, 2 packs", 53.32),
  "vic-consult": rate("Victorian consultation payment", "vic", confirmed(20)),
  "womens-trial": rate("National women's health trial consultation", "trial", {
    amount: null,
    from: "2027-01-01",
    to: null,
    status: "unconfirmed",
  }),
  "app-enrol": rate("App enrolment (per patient per year)", "none", {
    amount: 48,
    from: null,
    to: null,
    status: "unconfirmed",
  }),
  "margin-adalimumab": rate("Adalimumab dispensing margin", "none", {
    amount: 681.2,
    from: null,
    to: null,
    status: "estimate",
  }),
  "margin-etanercept": rate("Etanercept dispensing margin", "none", {
    amount: 790.27,
    from: null,
    to: null,
    status: "estimate",
  }),
  "pp-adalimumab-first": flat("Hadlima or Amgevita enrolment", "pharmaPrograms", 40),
  // The sheet does not say whether $20 is per follow-up dispense or for both,
  // so it is counted once per patient.
  "pp-adalimumab-follow": flat("Hadlima or Amgevita 2nd and 3rd dispense", "pharmaPrograms", 20),
  "pp-enbrel": flat("Enbrel enrolment", "pharmaPrograms", 10),
  "pp-celltrion-first": flat("SteQeyma or Yuflyma enrolment", "pharmaPrograms", 40),
  "pp-omlyclo": flat("Omlyclo enrolment", "pharmaPrograms", 10),
  "pp-leqvio-injection": flat("Leqvio first injection", "pharmaPrograms", 23),
  "pp-leqvio-qum": flat("Leqvio initial PBS dispensing support", "pharmaPrograms", 15),
  "pp-brintellix": flat("Brintellix dispensing", "pharmaPrograms", 10),
  "pp-genetic": flat("Genetic screening referral (3 conditions)", "pharmaPrograms", 20),
  "pp-vaccination": flat("Vaccination program enrolment", "pharmaPrograms", 17.5),
  "pp-symbicort": flat("Symbicort or Rilast patient SMS", "pharmaPrograms", 25),
  "pp-respiratory": flat("Respiratory program enrolment", "pharmaPrograms", 10),
  "pp-novogro": flat("NovoGro enrolment", "pharmaPrograms", 25),
  "pp-prolia": flat("Prolia enrolment", "pharmaPrograms", 5),
  "pp-corora": flat("Corora enrolment", "pharmaPrograms", 10),
  "pp-nurofen-plus": flat("Nurofen Plus dispensing", "pharmaPrograms", 7),
  "pp-nurofen-cf": flat("Nurofen Cold and Flu dispensing", "pharmaPrograms", 7),
  "pp-genetic-620": flat("Genetic screening referral (620+ conditions)", "pharmaPrograms", 35),
  "pp-genetic-1240": flat("Genetic screening referral (1240+ conditions)", "pharmaPrograms", 50),
  "pp-leqvio-repeat": flat("Leqvio later PBS dispensing support", "pharmaPrograms", 7),
  "pp-leqvio-private": flat("Leqvio private dispensing support", "pharmaPrograms", 30),
  "pp-medmate": flat("Medmate telehealth referral", "pharmaPrograms", 10),
  "pp-cml": flat("CML patient screening", "pharmaPrograms", 15),
  "pp-ms": flat("MS patient screening", "pharmaPrograms", 15),
  "pp-xolair-screen": flat("Xolair patient screening", "pharmaPrograms", 10),
  "pp-xolair-qum": flat("Xolair screening and QUM support", "pharmaPrograms", 20),
  "pp-liracare": flat("LiraCare liraglutide dispensing", "pharmaPrograms", 25),
  "pp-csu-readiness": flat("CSU readiness and training", "pharmaPrograms", 50),
  "pp-csu-screen": flat("CSU patient screening", "pharmaPrograms", 10),
  "pp-covid-telehealth": flat("COVID-19 telehealth referral", "pharmaPrograms", 10),
  rpma: rate("Regional Pharmacy Maintenance Allowance", "rpma", confirmed(RPMA_MATRIX, "2026-07-01")),
  ...acop,
};

/** The period of a rate that applies on `date`, or null if none does. */
export function rateOn(id, date) {
  return (
    RATES[id]?.periods.find(
      (p) => (!p.from || date >= p.from) && (!p.to || date <= p.to),
    ) ?? null
  );
}
