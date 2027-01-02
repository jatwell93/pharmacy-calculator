// A made-up store with known volumes and fees, for tests that need non-zero entries.
import { createState } from "../js/state.js";

const VALUES = {
  "daa-eligible": {"cur":80,"pot":90,"feeCur":5,"feePot":7.7},
  "daa-private": {"cur":10,"pot":20,"feeCur":5,"feePot":7.7},
  "idaa": {"cur":2,"pot":20},
  "staged-supply": {"potPickups":3},
  "medschecks": {"mcCur":5,"mcPot":10,"dmcCur":1,"dmcPot":10},
  "hmr": {"cur":1,"pot":30},
  "hmr-f1": {"pot":15},
  "hmr-f2": {"pot":7},
  "odt-oral": {"cur":5,"pot":10},
  "odt-weekly": {"pot":1},
  "odt-monthly": {"pot":1},
  "thn": {"pot":4},
  "nipvip": {"cur":50,"pot":300},
  "flu-comm": {"cur":500,"pot":700,"feeCur":29,"feePot":29},
  "flu-corp": {"cur":50,"pot":70,"feeCur":20,"feePot":20},
  "mmr": {"pot":10,"feeCur":20,"feePot":20},
  "dtpa": {"pot":50,"feeCur":55,"feePot":55},
  "dtpa-polio": {"pot":10,"feePot":55},
  "polio": {"pot":10,"feePot":40},
  "cholera": {"pot":5,"feePot":90},
  "haemophilus": {"pot":10,"feePot":45},
  "meningococcal": {"pot":10,"feeCur":20,"feePot":20},
  "pneumococcal": {"pot":50,"feeCur":20,"feePot":20},
  "hepa": {"pot":10,"feePot":70},
  "shingles": {"pot":20,"feeCur":20,"feePot":220},
  "hepb": {"pot":20,"feeCur":20,"feePot":20},
  "hpv": {"pot":100,"feeCur":20,"feePot":20},
  "varicella": {"pot":10,"feePot":65},
  "rsv": {"pot":20,"feePot":300},
  "app-enrol": {"cur":100,"pot":150},
  "vic-uti-ocp": {"utiCur":1,"utiPot":4,"ocpCur":1,"ocpPot":4},
  "vic-skin": {"pot":10},
  "vic-travel": {"cur":1,"pot":4,"feeCur":35,"feePot":35},
  "injection": {"cur":1,"pot":4,"feeCur":25,"feePot":25},
  "absence-cert": {"cur":2,"pot":10,"feeCur":35,"feePot":35},
  "weight": {"pot":5,"feePot":50},
  "sleep": {"pot":2,"feePot":100},
  "woundcare": {"pot":4,"feeCur":25,"feePot":25},
  "delivery": {"pot":20,"feePot":10},
  "adalimumab": {"margin":681.2},
  "etanercept": {"margin":790.27},
};

export function exampleState() {
  const state = createState();
  for (const [id, values] of Object.entries(VALUES)) Object.assign(state.services[id], values);
  return state;
}
