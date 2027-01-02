// Service definitions. Each service declares its inputs and a pure calc:
//   calc(values, rate, exclude) -> { current, additional, separate?, funded? }
// rate(id) is the confirmed amount for the date, or 0. Amounts are yearly.
// An input with `from` is a target that ramps up from that current value.

export const CAPS = {
  daaPerWeek: 90,
  medschecksPerMonth: 20,
  hmrPerMonth: 30,
  stagedPatients: 15,
};

export const PARTS = {
  part1: "Government-funded programs",
  part2: "Vaccinations",
  part3: "Pharmacy programs and services",
  part4: "Biologics",
  sponsor: "Sponsor programs (company-funded)",
  support: "Aged care and rural support",
};

const num = (key, label, def = 0, extra = {}) => ({ key, label, type: "number", def, ...extra });
const select = (key, label, options, def) => ({ key, label, type: "select", options, def });
const pair = (curKey, potKey, label, cur = 0, pot = 0) => [
  num(curKey, `${label}: now`, cur),
  num(potKey, `${label}: target`, pot, { from: curKey }),
];

export const QSPP_DATE = "2027-07-01";
export const QSPP_FROM = new Intl.DateTimeFormat("en-AU", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
}).format(new Date(`${QSPP_DATE}T00:00:00Z`));
const QSPP = `QSPP accreditation is required from ${QSPP_FROM}.`;
const VIC_NOTE = "Victoria only. Pharmacies must not charge the patient.";

/** A count of services or patients, with an optional funded rate and patient fee. */
function std({ id, name, part, rate, unit, perYear = 1, cur = 0, pot = 0, fee, cap, note, bench }) {
  const inputs = pair("cur", "pot", unit, cur, pot);
  if (fee) {
    inputs.push(
      num("feeCur", "Patient fee now ($)", fee[0]),
      num("feePot", "Patient fee target ($)", fee[1]),
    );
  }
  return {
    id,
    name,
    part,
    note,
    inputs,
    rates: rate ? [rate] : [],
    calc(v, r) {
      const amount = rate ? r(rate) : 0;
      const funded = (volume) => amount * Math.min(volume, cap ?? volume) * perYear;
      const total = (volume, patientFee) => funded(volume) + (patientFee ?? 0) * volume * perYear;
      const current = total(v.cur, v.feeCur);
      return {
        current,
        additional: total(v.pot, v.feePot) - current,
        funded: bench ? { [bench]: funded(v.cur) } : undefined,
      };
    },
  };
}

const vaccine = (id, name, fees, cur, pot) =>
  std({ id, name, part: "part2", unit: "Vaccines a year", cur, pot, fee: fees });

const privateService = (id, name, fees, cur, pot) =>
  std({ id, name, part: "part3", unit: "Services a month", perYear: 12, cur, pot, fee: fees });

const sponsor = (id, name, unit, rate) =>
  std({
    id,
    name,
    part: "sponsor",
    rate,
    unit,
    perYear: 12,
    note: "Company-funded. Needs enrolment and can change or end at any time.",
  });

const patientKeys = Array.from({ length: CAPS.stagedPatients }, (_, i) => `p${i + 1}`);

const stagedSupply = {
  id: "staged-supply",
  name: "Staged Supply",
  part: "part1",
  note: `Up to ${CAPS.stagedPatients} patients a month. Enter weekly pickups for each current patient. ${QSPP}`,
  inputs: [
    ...patientKeys.map((key, i) => num(key, `Patient ${String.fromCharCode(65 + i)}: pickups a week`, 0, { max: 7 })),
    num("potPatients", "Patients: target", 0, { max: CAPS.stagedPatients }),
    num("potPickups", "Pickups a week for each new patient", 3, { max: 7 }),
  ],
  rates: ["staged-first", "staged-extra"],
  calc(v, r) {
    const weekly = (pickups) =>
      pickups > 0 ? r("staged-first") + (pickups - 1) * r("staged-extra") : 0;
    const active = patientKeys.map((k) => v[k]).filter((p) => p > 0);
    const current = active.reduce((sum, p) => sum + weekly(p), 0) * 52;
    const extra = Math.max(0, Math.min(v.potPatients, CAPS.stagedPatients) - active.length);
    return {
      current,
      additional: extra * weekly(v.potPickups) * 52,
      funded: { staged: current },
    };
  },
  ramp(v, f) {
    const count = patientKeys.filter((k) => v[k] > 0).length;
    return { ...v, potPatients: count + Math.max(0, v.potPatients - count) * f };
  },
};

const medschecks = {
  id: "medschecks",
  name: "MedsChecks and Diabetes MedsChecks",
  part: "part1",
  note: `Capped at ${CAPS.medschecksPerMonth} a month for both combined. ${QSPP}`,
  inputs: [
    ...pair("mcCur", "mcPot", "MedsChecks a month", 5, 10),
    ...pair("dmcCur", "dmcPot", "Diabetes MedsChecks a month", 1, 10),
  ],
  rates: ["medscheck", "diabetes-medscheck"],
  calc(v, r) {
    const yearly = (mc, dmc) => {
      const scale = Math.min(1, CAPS.medschecksPerMonth / (mc + dmc || 1));
      return {
        medscheck: r("medscheck") * mc * scale * 12,
        diabetes: r("diabetes-medscheck") * dmc * scale * 12,
      };
    };
    const now = yearly(v.mcCur, v.dmcCur);
    const target = yearly(v.mcPot, v.dmcPot);
    const current = now.medscheck + now.diabetes;
    return { current, additional: target.medscheck + target.diabetes - current, funded: now };
  },
};

const hmr = {
  id: "hmr",
  name: "Home Medicines Reviews",
  part: "part1",
  note: `Capped at ${CAPS.hmrPerMonth} a month. Enter the share paid to a third-party reviewer, if any.`,
  inputs: [
    ...pair("cur", "pot", "Reviews a month", 1, 30),
    num("share", "% paid to third party", 0, { max: 100 }),
  ],
  rates: ["hmr"],
  calc(v, r) {
    const yearly = (n) => r("hmr") * Math.min(n, CAPS.hmrPerMonth) * 12 * (1 - v.share / 100);
    return { current: yearly(v.cur), additional: yearly(v.pot) - yearly(v.cur) };
  },
};

const qum = {
  id: "qum",
  name: "Quality Use of Medicines",
  part: "part1",
  note: "Only for Australian Government-funded aged care facilities you service.",
  inputs: pair("beds", "potBeds", "Eligible beds"),
  rates: ["qum-base", "qum-bed"],
  calc(v, r) {
    const yearly = (beds) => (beds > 0 ? (r("qum-base") + r("qum-bed") * beds) * 4 : 0);
    return { current: yearly(v.beds), additional: yearly(v.potBeds) - yearly(v.beds) };
  },
};

const odt = (id, name, rate, perYear, unit, cur, pot) =>
  std({ id, name, part: "part1", rate, unit, perYear, cur, pot });

const THN_PRODUCTS = [
  ["nyxoid-1", "Nyxoid, 1 pack"],
  ["nyxoid-2", "Nyxoid, 2 packs"],
  ["prenoxad-1", "Prenoxad, 1 pack"],
  ["prenoxad-2", "Prenoxad, 2 packs"],
  ["ampoule-1", "Ampoules, 1 pack"],
  ["ampoule-2", "Ampoules, 2 packs"],
];

const thn = {
  id: "thn",
  name: "Take Home Naloxone",
  part: "part1",
  note: "The fee includes the product. Enter your cost price (ex GST) to see margin.",
  inputs: [
    select("product", "Product", THN_PRODUCTS, "nyxoid-1"),
    num("cost", "Your cost price ($)"),
    ...pair("cur", "pot", "Supplies a month", 0, 4),
  ],
  rates: THN_PRODUCTS.map(([key]) => `thn-${key}`),
  calc(v, r) {
    const margin = v.cost > 0 ? r(`thn-${v.product}`) - v.cost : 0;
    return { current: margin * v.cur * 12, additional: margin * (v.pot - v.cur) * 12 };
  },
};

const nipvip = {
  id: "nipvip",
  name: "NIPVIP vaccinations",
  part: "part2",
  note: "COVID-19 vaccines are now claimed here, under NIPVIP eligibility rules. Under-5 payments are per patient per day, and state age rules apply.",
  inputs: [
    ...pair("cur", "pot", "Age 5 and over, vaccines a year", 50, 300),
    ...pair("u1Cur", "u1Pot", "Under 5, one vaccine (visits a year)"),
    ...pair("u2Cur", "u2Pot", "Under 5, two vaccines (visits a year)"),
    ...pair("u3Cur", "u3Pot", "Under 5, three or more (visits a year)"),
  ],
  rates: ["nipvip", "nipvip-u5-1", "nipvip-u5-2", "nipvip-u5-3"],
  calc(v, r) {
    const current =
      r("nipvip") * v.cur +
      r("nipvip-u5-1") * v.u1Cur +
      r("nipvip-u5-2") * v.u2Cur +
      r("nipvip-u5-3") * v.u3Cur;
    const target =
      r("nipvip") * v.pot +
      r("nipvip-u5-1") * v.u1Pot +
      r("nipvip-u5-2") * v.u2Pot +
      r("nipvip-u5-3") * v.u3Pot;
    return { current, additional: target - current };
  },
};

const vicUtiOcp = {
  id: "vic-uti-ocp",
  name: "UTI and contraception consultations (VIC)",
  part: "part3",
  note: `${VIC_NOTE} Consultations you claim under the national women's health trial are taken out of the Victorian count. The trial fee is not yet confirmed, so it is not added.`,
  inputs: [
    ...pair("utiCur", "utiPot", "UTI a month", 1, 4),
    ...pair("ocpCur", "ocpPot", "Contraception a month", 1, 4),
    ...pair("trialCur", "trialPot", "Of these, claimed under the national trial"),
  ],
  rates: ["vic-consult", "womens-trial"],
  calc(v, r) {
    if (v.trialCur > 0 || v.trialPot > 0) r("womens-trial");
    const yearly = (consults, trial) => Math.max(0, consults - trial) * r("vic-consult") * 12;
    const current = yearly(v.utiCur + v.ocpCur, v.trialCur);
    return { current, additional: yearly(v.utiPot + v.ocpPot, v.trialPot) - current };
  },
};

const vicConsult = (id, name, cur, pot) =>
  std({ id, name, part: "part3", rate: "vic-consult", unit: "Consultations a month", perYear: 12, cur, pot, note: VIC_NOTE });

const acop = {
  id: "acop",
  name: "Aged care on-site pharmacist (ACOP)",
  part: "support",
  note: "Pays for a pharmacist's time, so it is shown on its own and left out of the totals. Maximum annual payment, ex GST.",
  inputs: [num("beds", "Beds in the facility"), num("salary", "Pharmacist salary cost a year ($)")],
  rates: ["acop-1", "acop-2", "acop-3", "acop-4", "acop-5", "acop-6", "acop-7"],
  calc(v, r) {
    const band = Math.min(7, Math.ceil(v.beds / 50));
    const payment = band > 0 ? r(`acop-${band}`) : 0;
    return {
      current: 0,
      additional: 0,
      separate: { payment, salary: v.salary, net: payment - v.salary },
    };
  },
};

const rpma = {
  id: "rpma",
  name: "Regional Pharmacy Maintenance Allowance",
  part: "support",
  note: "Modified Monash Model 3 to 7, up to 99,450 PBS and RPBS prescriptions a year. Other eligibility rules apply. Ex GST.",
  inputs: [
    select(
      "mmm",
      "Modified Monash category",
      [["0", "1 or 2 (not eligible)"], ["3", "3"], ["4", "4"], ["5", "5"], ["6", "6"], ["7", "7"]],
      "0",
    ),
    num("scripts", "PBS and RPBS prescriptions a year"),
    select("receiving", "Receiving it now?", [["no", "No"], ["yes", "Yes"]], "no"),
  ],
  rates: ["rpma"],
  calc(v, r) {
    const matrix = r("rpma");
    const column = Number(v.mmm) - 2;
    const band = matrix && v.scripts > 0 ? matrix.find(([upper]) => v.scripts <= upper) : null;
    const amount = band && column >= 1 ? band[column] : 0;
    return v.receiving === "yes"
      ? { current: amount, additional: 0 }
      : { current: 0, additional: amount };
  },
};

/** Biologic patients: program payments from the sheet, margin only if the user confirms it. */
function biologic(id, name, brands, paymentRates, marginRate, defaultMargin) {
  return {
    id,
    name,
    part: "part4",
    note: `Program payments apply to ${brands}, once per patient enrolled. The dispensing margin has no source: it is your own estimate.`,
    inputs: [
      num("originator", "Reference brand patients"),
      num("biosimilar", "Biosimilar patients"),
      num("program", "Enrolled in a program"),
      num("margin", "Your margin estimate per patient ($)", defaultMargin),
      { key: "useMargin", label: "Include my margin estimate", type: "checkbox", def: false },
    ],
    rates: [...paymentRates, marginRate],
    calc(v, r, exclude) {
      const payment = paymentRates.reduce((sum, rateId) => sum + r(rateId), 0);
      const unenrolled = Math.max(0, v.biosimilar - v.program);
      if (!v.useMargin && v.originator > 0) exclude(marginRate);
      const margin = v.useMargin ? v.originator * v.margin : 0;
      return { current: 0, additional: unenrolled * payment + margin };
    },
    ramp(v, f) {
      return {
        ...v,
        originator: v.originator * f,
        program: v.biosimilar - Math.max(0, v.biosimilar - v.program) * f,
      };
    },
  };
}

export const SERVICES = [
  std({
    id: "daa-eligible", name: "DAA - eligible", part: "part1", rate: "daa", unit: "Patients each week",
    perYear: 52, cur: 80, pot: 90, fee: [5, 7.7], cap: CAPS.daaPerWeek, bench: "daa",
    note: `Funding is capped at ${CAPS.daaPerWeek} a week (base). One visit per patient per week. ${QSPP}`,
  }),
  std({
    id: "daa-private", name: "DAA - private", part: "part1", unit: "Patients each week",
    perYear: 52, cur: 10, pot: 20, fee: [5, 7.7],
  }),
  std({ id: "idaa", name: "IDAA", part: "part1", rate: "idaa", unit: "Patients each week", perYear: 52, cur: 2, pot: 20, bench: "idaa" }),
  stagedSupply,
  medschecks,
  hmr,
  std({ id: "hmr-f1", name: "HMR first follow-up", part: "part1", rate: "hmr-f1", unit: "Reviews a month", perYear: 12, pot: 15 }),
  std({ id: "hmr-f2", name: "HMR second follow-up", part: "part1", rate: "hmr-f2", unit: "Reviews a month", perYear: 12, pot: 7 }),
  std({ id: "rmmr", name: "RMMRs", part: "part1", rate: "rmmr", unit: "Reviews a year", note: "Only for Australian Government-funded aged care facilities." }),
  std({ id: "rmmr-f1", name: "RMMR first follow-up", part: "part1", rate: "rmmr-f1", unit: "Reviews a year" }),
  std({ id: "rmmr-f2", name: "RMMR second follow-up", part: "part1", rate: "rmmr-f2", unit: "Reviews a year" }),
  qum,
  // Oral dosing is 7 daily doses a week.
  odt("odt-oral", "Opioid dependence supply (oral)", "odt-day", 7 * 52, "Patients dosed daily", 5, 10),
  odt("odt-weekly", "Opioid dependence injection (weekly)", "odt-injection", 52, "Patients", 0, 1),
  odt("odt-monthly", "Opioid dependence injection (monthly)", "odt-injection", 12, "Patients", 0, 1),
  thn,

  nipvip,
  vaccine("flu-comm", "Flu, community patients", [29, 29], 500, 700),
  vaccine("flu-corp", "Flu, corporate program", [20, 20], 50, 70),
  vaccine("mmr", "MMR", [20, 20], 0, 10),
  vaccine("dtpa", "dTpa", [55, 55], 0, 50),
  vaccine("dtpa-polio", "dTpa and poliovirus", [0, 55], 0, 10),
  vaccine("polio", "Poliomyelitis", [0, 40], 0, 10),
  vaccine("cholera", "Cholera", [0, 90], 0, 5),
  vaccine("haemophilus", "Haemophilus influenzae type B", [0, 45], 0, 10),
  vaccine("meningococcal", "Meningococcal", [20, 20], 0, 10),
  vaccine("pneumococcal", "Pneumococcal", [20, 20], 0, 50),
  vaccine("hepa", "Hepatitis A", [0, 70], 0, 10),
  vaccine("shingles", "Shingles", [20, 220], 0, 20),
  vaccine("hepb", "Hepatitis B", [20, 20], 0, 20),
  vaccine("hpv", "HPV", [20, 20], 0, 100),
  vaccine("varicella", "Varicella", [0, 65], 0, 10),
  vaccine("rsv", "RSV", [0, 300], 0, 20),

  std({ id: "app-enrol", name: "App enrolments", part: "part3", rate: "app-enrol", unit: "Active patients", cur: 100, pot: 150, note: "No source found for this payment, so it is not counted." }),
  vicUtiOcp,
  vicConsult("vic-skin", "Skin condition consultations (VIC)", 0, 10),
  vicConsult("vic-other", "Other health-condition consultations, e.g. pain or reflux (VIC)", 0, 0),
  std({
    id: "vic-travel", name: "Travel and other vaccination consultations (VIC)", part: "part3", rate: "vic-consult",
    unit: "Consultations a month", perYear: 12, cur: 1, pot: 4, fee: [35, 35],
    note: "Victoria only. $20 for giving an approved vaccine; you may also charge a fee. Enter vaccine prices under Vaccinations.",
  }),
  privateService("injection", "Administering medicines by injection", [25, 25], 1, 4),
  privateService("absence-cert", "Absence from work certificates", [35, 35], 2, 10),
  privateService("weight", "Weight management programs", [0, 50], 0, 5),
  privateService("sleep", "Sleep studies", [0, 100], 0, 2),
  privateService("woundcare", "Wound care", [25, 25], 0, 4),
  privateService("delivery", "Home deliveries", [0, 10], 0, 20),

  biologic("adalimumab", "Adalimumab", "Hadlima or Amgevita", ["pp-adalimumab-first", "pp-adalimumab-follow"], "margin-adalimumab", 681.2),
  biologic("etanercept", "Etanercept", "Enbrel", ["pp-enbrel"], "margin-etanercept", 790.27),

  sponsor("sp-celltrion", "SteQeyma or Yuflyma enrolment", "Patients a month", "pp-celltrion-first"),
  sponsor("sp-omlyclo", "Omlyclo enrolment", "Patients a month", "pp-omlyclo"),
  sponsor("sp-leqvio-injection", "Leqvio first injection", "Injections a month", "pp-leqvio-injection"),
  sponsor("sp-leqvio-qum", "Leqvio first dispensing support", "Patients a month", "pp-leqvio-qum"),
  sponsor("sp-brintellix", "Brintellix dispensing", "Dispenses a month", "pp-brintellix"),
  sponsor("sp-genetic", "Genetic screening referral", "Referrals a month", "pp-genetic"),
  sponsor("sp-vaccination", "Vaccination program enrolment", "Patients a month", "pp-vaccination"),
  sponsor("sp-symbicort", "Symbicort or Rilast patient SMS", "Sends a month", "pp-symbicort"),
  sponsor("sp-respiratory", "Respiratory program enrolment", "Patients a month", "pp-respiratory"),
  sponsor("sp-novogro", "NovoGro enrolment", "Patients a month", "pp-novogro"),
  sponsor("sp-prolia", "Prolia enrolment", "Patients a month", "pp-prolia"),
  sponsor("sp-corora", "Corora enrolment", "Patients a month", "pp-corora"),
  sponsor("sp-nurofen-plus", "Nurofen Plus dispensing", "Dispenses a month", "pp-nurofen-plus"),
  sponsor("sp-nurofen-cf", "Nurofen Cold and Flu dispensing", "Dispenses a month", "pp-nurofen-cf"),
  sponsor("sp-genetic-620", "Genetic screening referral, 620+ conditions", "Referrals a month", "pp-genetic-620"),
  sponsor("sp-genetic-1240", "Genetic screening referral, 1240+ conditions", "Referrals a month", "pp-genetic-1240"),
  sponsor("sp-leqvio-repeat", "Leqvio later dispensing support", "Dispenses a month", "pp-leqvio-repeat"),
  sponsor("sp-leqvio-private", "Leqvio private dispensing support", "Dispenses a month", "pp-leqvio-private"),
  sponsor("sp-medmate", "Medmate telehealth referral", "Referrals a month", "pp-medmate"),
  sponsor("sp-cml", "CML patient screening", "Patients a month", "pp-cml"),
  sponsor("sp-ms", "MS patient screening", "Patients a month", "pp-ms"),
  sponsor("sp-xolair-screen", "Xolair patient screening", "Patients a month", "pp-xolair-screen"),
  sponsor("sp-xolair-qum", "Xolair screening and QUM support", "Patients a month", "pp-xolair-qum"),
  sponsor("sp-liracare", "LiraCare liraglutide dispensing", "Dispenses a month", "pp-liracare"),
  sponsor("sp-csu-readiness", "CSU readiness and training", "Patients a month", "pp-csu-readiness"),
  sponsor("sp-csu-screen", "CSU patient screening", "Patients a month", "pp-csu-screen"),
  sponsor("sp-covid-telehealth", "COVID-19 telehealth referral", "Referrals a month", "pp-covid-telehealth"),

  acop,
  rpma,
];

export const serviceById = Object.fromEntries(SERVICES.map((s) => [s.id, s]));
