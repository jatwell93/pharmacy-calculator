// Market guides for patient fees: what some providers advertised on the date
// checked. They are shown as hints only and never enter a calculation.

export const GUIDES_CHECKED = "2027-01-02";

const source = (label, url) => ({ label, url });

export const GUIDE_SOURCES = {
  dandenong: source("Greater Dandenong Council", "https://www.greaterdandenong.vic.gov.au/immunisation/immunisations-purchase"),
  chemistWarehouse: source("Chemist Warehouse", "https://rsvp.chemistwarehouse.com.au/services/flu"),
  terryWhite: source("TerryWhite Chemmart", "https://terrywhitechemmart.com.au/health-services/flu-vaccinations"),
  blaxland: source("Blaxland Pharmacy", "https://www.blaxlandpharmacy.com.au/pages/vaccinations"),
  stanmore: source("Stanmore Station Pharmacy", "https://www.stanmorestationpharmacy.com.au/more-vaccinations"),
  mooneeBeach: source("Moonee Beach Pharmacy", "https://www.mooneebeachpharmacy.com.au/vaccinations"),
  lifeConnect: source("Lifeconnect Pharmacy", "https://www.lifeconnectpharmacy.com/vaccine-price-list"),
  earlwood: source("Earlwood Pharmacy", "https://earlwoodpharmacy.com.au/price-list-1"),
  mediscreen: source("Mediscreen", "https://www.mediscreen.com.au/pricing"),
  healthylife: source("Healthylife Pharmacy", "https://www.healthylife.com.au/products/boostrix-ipv-pfs-syringe"),
  bendigo: source("Bendigo Community Health", "https://bebendigo.com.au/wp-content/uploads/2025/11/2026-BCHS-Workplace-Flu-Vax-Program.pdf"),
  knox: source("Knox Council", "https://www.knox.vic.gov.au/flu-vaccinations-workplace"),
  crawfords: source("Crawfords Pharmacy", "https://www.crawfordspharmacy.com.au/services.html"),
  manlyWest: source("Manly West Pharmacy", "https://manlywestpharmacy.com.au/webster-packing-and-school-packs/"),
  qoctor: source("Qoctor", "https://www.qoctor.com.au/pharmacy-medical-certificate/"),
};

const guide = (low, high, per, sources, note) => ({ low, high, per, sources, note });
const dose = (low, high, sources, note) => guide(low, high, "dose", sources, note);
const daa = guide(5, 5, "patient a week", ["crawfords", "manlyWest"]);

export const FEE_GUIDES = {
  "daa-eligible": daa,
  "daa-private": daa,
  "flu-comm": dose(21, 30, ["chemistWarehouse", "terryWhite", "blaxland"]),
  "flu-corp": dose(22, 39, ["bendigo", "knox", "dandenong"], "Council and community health prices. Visit fees may be extra."),
  mmr: dose(50, 60, ["stanmore", "dandenong"]),
  dtpa: dose(55, 75, ["dandenong", "earlwood", "stanmore"]),
  "dtpa-polio": dose(60, 95, ["healthylife", "mooneeBeach"], "The lower figure may be for the vaccine only."),
  polio: dose(60, 75, ["mooneeBeach"]),
  cholera: dose(135, 135, ["lifeConnect"], "One listing only, for the primary dose."),
  haemophilus: dose(55, 55, ["dandenong"], "One council listing only."),
  meningococcal: dose(85, 170, ["stanmore", "mooneeBeach", "lifeConnect"], "ACWY is usually at the lower end, B at the upper end."),
  pneumococcal: dose(150, 180, ["lifeConnect", "dandenong"]),
  hepa: dose(85, 96, ["stanmore", "lifeConnect", "earlwood"]),
  shingles: dose(300, 340, ["stanmore", "earlwood", "dandenong"]),
  hepb: dose(45, 60, ["lifeConnect", "stanmore", "earlwood"]),
  hpv: dose(235, 310, ["lifeConnect", "stanmore", "mediscreen"]),
  varicella: dose(85, 85, ["stanmore", "dandenong"]),
  rsv: dose(325, 370, ["dandenong", "mooneeBeach", "mediscreen"]),
  "absence-cert": guide(20, 45, "certificate", ["qoctor"]),
};
