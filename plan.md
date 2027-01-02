# Plan: 2026–27 funding update for the pharmacy calculator

**Status:** built 1 January 2027 on `feat/funding-update-2026-27`. See [the evidence report](.github/tdd/funding-update-2026-27.tdd.md). COVID-19 was $20.55 (not $28.35) from 1 July 2026.
**Researched:** 1 January 2027
**Size:** large. Phases 1–3 can ship on their own before 4–6.

## Goal

Let a pharmacy forecast, find missed opportunities and set targets for its store. The app should be motivating and informative, with current links to the documents behind each figure.

## Decisions

| Topic | Decision |
|---|---|
| States | National programs plus Victoria. Other states later. |
| Stores | One store at a time. Entries are remembered in the browser. |
| Biologics | Use PharmaPrograms for program payments. Margins stay editable and labelled as the user's own estimate (no source found). |
| Aged care and rural | Add both the Aged Care On-site Pharmacist (ACOP) measure and the rural allowances. |

## Sources

| Source | Used for |
|---|---|
| [PPA programs](https://www.ppaonline.com.au/programs) | Program rates, caps, eligibility |
| [PPA 1 July 2026 payment changes](https://ppaonline.com.au/wp-content/uploads/2026/06/1-July-2026-TCs-and-payment-changes.pdf) | Indexed rates (only ACOP, COVID-19, NIPVIP and Take Home Naloxone changed) |
| [NIPVIP expansion](https://www.ppaonline.com.au/nipvip-program-expansion) | Under-5 vaccinations |
| [COVID-19 transition to NIP](https://www.ppaonline.com.au/covid-19-transition-to-the-national-immunisation-program-nip) | End of the COVID-19 program |
| [8CPA, Department of Health](https://www.health.gov.au/topics/primary-care/what-we-do/8cpa?language=en) | Agreement and addendum (blocks some fetch tools; plain `curl` works) |
| [Victorian Community Pharmacist Program](https://www.health.vic.gov.au/primary-care/community-pharmacist-program-resources-for-pharmacists) | Consultation payments |
| [Women's health trial](https://www.health.gov.au/ministers/the-hon-mark-butler-mp/media/womens-health-trial-to-expand-access-to-cheaper-medicines), [Guild page](https://www.guild.org.au/resources/health-services/womens-health) | National trial |
| [PharmaPrograms](https://pharmaprograms.com.au/programs/), `tmp/pharmaprograms.pdf` (version 1 July 2026) | Sponsor-funded program payments |
| `tmp/eighth-community-pharmacy-agreement-...-dataset_1.xlsx` | Benchmarks (`Sheet1` is the November 2026 summary) |
| `tmp/first-pharmaceutical-wholesaler-agreement-1pwa.docx` | Wholesaler mark-up changes |
| `tmp/strategic-agreement-on-pharmacist-professional-practice.docx` | Scope of practice context |

## Rates and rules to change

| Item | In the app now | Current position |
|---|---|---|
| NIPVIP, age 5 and over | $19.32 | $20.55 per vaccine from 1 July 2026 |
| NIPVIP, under 5 | not included | From 1 January 2027, per patient per day: $20.55 for one vaccine, $41.10 for two, $45.05 for three or more. State rules on age still apply. |
| COVID-19 vaccination | $28.35, separate program | Program ended 1 October 2026. Claim under NIPVIP, with its eligibility rules. |
| Take Home Naloxone | $18.25 "profit" | New section 90 fees from 1 July 2026 (table below). Fees include the product, so margin needs the pharmacy's cost price. |
| Victorian consultations | patient pays $0–$35 | $20 government payment per consultation. No patient charge for health-condition services. Travel and other vaccination consultations may charge the patient. |
| National women's health trial | not included | 12 months from early 2027 (Department says January, Guild says February). UTI and contraception. **Fee not confirmed by an official source.** |
| QSPP accreditation | not mentioned | Required from 1 July 2027 for DAA, Staged Supply and MedsCheck |
| Caps | not enforced | DAA 90 a week (base), MedsCheck and Diabetes MedsCheck 20 a month combined, HMR 30 a month, Staged Supply 15 patients a month |

**Take Home Naloxone fees, ex GST**

| Product | 1 pack | 2 packs |
|---|---|---|
| Nyxoid | $65.78 | $122.32 |
| Prenoxad | $68.67 | $128.10 |
| Naloxone ampoules (Juno, DBL, SXP) | $31.28 | $53.32 |

**ACOP maximum annual payment from 1 July 2026, ex GST**

| Facility beds | FTE | Amount |
|---|---|---|
| 1–50 | 0.2 | $28,991.69 |
| 51–100 | 0.4 | $57,983.38 |
| 101–150 | 0.6 | $86,975.07 |
| 151–200 | 0.8 | $115,966.76 |
| 201–250 | 1.0 | $145,277.04 |
| 251–300 | 1.2 | $174,268.73 |
| 301+ | 1.4 | $203,260.42 |

ACOP pays for a pharmacist's time, so show it separately from margin and include a salary cost input.

**Compared with PPA and unchanged:** DAA $6.17, IDAA $11.60, Staged Supply $8.12 + $4.12, MedsCheck $66.53, Diabetes MedsCheck $99.79, HMR $222.77 / $111.39 / $55.70, RMMR $112.65 / $56.33 / $28.16, QUM $125 + $12.50 per bed, ODT $5.66 per day and $22.15 per injection.

**Still to verify:** rural allowance amounts and eligibility. Patient fees now start blank. Private vaccine, DAA, absence certificate, injection and travel consultation fees show a market guide (`js/guides.js`, checked 2 January 2027); no guide was found for the other service fees.

## Biologics and sponsor programs

The PharmaPrograms sheet lists **professional service payments, not dispensing margins**.

| Program | Enrolment or first dispense | 2nd and 3rd dispense |
|---|---|---|
| Hadlima or Amgevita (adalimumab) | $40 | $20 |
| SteQeyma or Yuflyma (Celltrion) | $40 | $20 |
| Enbrel (etanercept) | $10 | — |
| Omlyclo | $10 | — |

- The app currently uses $370 (adalimumab) and $240 (etanercept) per patient. This sheet does not support either figure. Replace them.
- Confirm whether the $20 covers both follow-up dispenses or each one.
- The margins of $681.20 and $790.27 have no source. Keep them as editable estimates, excluded from totals until the user confirms them.
- Proposed addition: a "sponsor programs" section covering the rest of the sheet (for example Leqvio, Brintellix, Symbicort, genetic screening and vaccination enrolment). Show that these are company-funded, need enrolment, and can change at any time.

## Benchmarks (November 2026)

| Service | Active providers | Services paid | Value | Average per provider per month | Average payment |
|---|---|---|---|---|---|
| DAA | 5,315 | 1,680,070 | $10,407,747 | 316 | $6.19 |
| IDAA | 3,012 | 268,519 | $3,125,655 | 89 | $11.64 |
| MedsCheck | 4,072 | 41,779 | $2,779,557 | 10.3 | $66.53 |
| Diabetes MedsCheck | 4,072 | 23,100 | $2,305,149 | 5.7 | $99.79 |
| Staged Supply | 3,452 | 21,335 | $931,010 | 6.2 | $43.64 |

These are averages across pharmacies that claimed, not all pharmacies. Label them that way in the app. One month is a snapshot, so also offer the 12-month figures from the other sheets.

## Problems in the current code

- HMR, Staged Supply and Quality Use of Medicines always return $0 additional opportunity (`js/serviceData.js`, `js/calculations.js`).
- "Last updated: October 2024" is hard-coded in `js/ui.js`.
- `npm test` fails on test 4 (`metadata.checksum missing`).

## Phases

### 1. Fix the base
- Files: `js/serviceData.js`, `js/calculations.js`, `js/ui.js`, `test/calculations.test.js`
- Fix test 4. Add a potential input where needed so HMR, Staged Supply and QUM show a real gap.
- Write the failing test before each fix.
- Done when: `npm test` passes and all three show a non-zero gap when potential exceeds current.

### 2. Rate register
- Each rate gets: amount, effective from, effective to, source link, last checked, status (confirmed, unconfirmed or user estimate).
- Calculations pick the rate by date. Unconfirmed rates stay out of totals.
- Done when: tests cover the day before and after 1 July 2026, 1 October 2026 and 1 January 2027.

### 3. Update funding
- Apply the tables above, then caps and eligibility notes.
- Add NIPVIP under-5, Victorian consultations, the national trial, ACOP, rural allowances and sponsor programs.
- Stop the Victorian program and the national trial counting the same patient twice.
- Done when: every rate has a source link and a checked date.

### 4. Forecast
- Month-by-month projection for 2027 with a ramp from current to target volume.
- Mark 1 July 2027: QSPP deadline and possible indexation (do not assume new rates).
- Done when: monthly figures add up to the annual total in tests.

### 5. Opportunities and targets
- Rank gaps by dollar value, applying caps.
- Compare the store with the national averages.
- Turn an annual goal into monthly and weekly targets.
- Remember the store's entries in the browser, with a clear-data button. No patient information is stored.

### 6. Display
- Progress towards target, a "next best action" list, source links beside each service, and an updated copyable AI prompt.
- Follow `DESIGN.md` and `brand-identity/`. Keep it encouraging without promising income.

### 7. Check
- `npm test`, `npm run build`, browser run on desktop and mobile, and a review of each figure against its source.

## Risks

| Risk | Level | What we do about it |
|---|---|---|
| A wrong figure | High | Source and status on every rate; unconfirmed ones excluded from totals |
| State differences | High | Label state services as Victoria only |
| Double counting (state program and trial) | Medium | One shared patient count |
| Rates going stale | Medium | Show the checked date in the app |
| Sponsor programs change or end | Medium | Keep them in their own section with the sheet version shown |

## Open items

1. Official consultation fee and start date for the women's health trial.
2. Whether the $20 biologic follow-up payment is per dispense or for both.
3. A source for biologic dispensing margins, if one turns up.
