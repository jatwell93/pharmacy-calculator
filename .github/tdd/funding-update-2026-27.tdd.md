# TDD evidence: 2026–27 funding update

Source plan: [`plan.md`](../../plan.md). Branch: `feat/funding-update-2026-27`. Run on 1 January 2027.

## Journeys

- As an owner, I want my typed figures to drive the results, so that they describe my store.
- As an owner, I want every rate dated and sourced, so that I can check it.
- As an owner, I want a forecast, ranked actions and a goal, so that I know what to do next.
- As an owner, I want my entries remembered and clearable, so that I do not retype them.

## RED and GREEN

| Plan phase | RED | GREEN |
|---|---|---|
| 1–3 | `d1d1a86`: `js/rates.js` missing (compile-time) and `metadata.checksum missing` | 25/25 |
| 4–5 | `js/planning.js` missing (compile-time) | `bc33eba`: 34/34 |
| Review: sponsor sheet, tampered storage | `31d1e3a`: 2 failing | `14af8a9` |
| Review: source links, COVID-19 rate | 2 failing (run before the fix, committed with it) | `14af8a9`: 36/36 |

Phases 1–3 share one RED step, because the fixes and the funding update rewrite the same code.
Phase 6 (display) has no unit tests; it was checked in a browser.

## What the tests guarantee

| Guarantee | Test file |
|---|---|
| Typed values reach the calculation; bad or unknown input is ignored or clamped | `test/funding.test.js` |
| HMR, Staged Supply and QUM show a gap when the target is higher | `test/funding.test.js` |
| Rates change on 1 July 2026, 1 October 2026 and 1 January 2027 | `test/funding.test.js` |
| Unconfirmed rates and unaccepted estimates stay out of totals | `test/funding.test.js` |
| Caps, Victorian $20 payments, no trial double count, ACOP, rural matrix | `test/funding.test.js` |
| Every sponsor payment on the 1 July 2026 sheet is listed | `test/funding.test.js` |
| Forecast months add up, ramp by volume, apply caps and mark July 2027 | `test/planning.test.js` |
| Ranking, comparisons, targets, storage round trip and damaged storage | `test/planning.test.js` |
| Prompt payload arithmetic and checksum | `test/calculations.test.js` |

## Checks run

- `npm test`: 36 pass, 0 fail.
- `node --test --experimental-test-coverage`: 93.7% of lines. Calculation, planning, rate, service and state modules are 95–100%; `validation.js` is 49% (unused helpers and DOM listeners). `ui.js`, `main.js` and `prompt.js` are not loaded by the tests.
- `npm run build`: built.
- Headless Chrome at 1280px and 390px: input updates results, entries survive reload, clear works, no console errors, no sideways scrolling on mobile.
- ESLint (`js`, `test`, `build.js`): 7 errors, 3 in `test/calculations.test.js` and 4 in `build.js`, none in lines this work changed.

## Figures checked against sources

| Figures | Checked against |
|---|---|
| DAA, IDAA, Staged Supply, ODT, MedsCheck, HMR, RMMR, QUM | Each PPA program page |
| ACOP, naloxone, NIPVIP, COVID-19 $20.55 | PPA 1 July 2026 payment changes |
| NIPVIP under 5 | PPA expansion page |
| Victorian $20 payments | health.vic.gov.au |
| Rural allowance | RPMA payment matrix 2026–27 |
| Sponsor payments | `tmp/pharmaprograms.pdf`, 1 July 2026 |
| National averages | 8CPA dataset in `tmp/` |

## Judgement calls and gaps

- Not confirmed, so not counted: trial fee, app enrolment $48. Pre-July 2026 NIPVIP $19.32 and COVID-19 $28.35 are marked not confirmed.
- Biologic $20 follow-up is counted once per patient. Xolair and CSU rows were matched to programs by position on the sheet.
- MedsCheck cap is shared in proportion between the two types.
- Private fees and starting volumes are examples, not researched prices.
- HMR rural loading (travel reimbursement) and other rural schemes are not included.
- The forecast spreads one-off payments (biologic and sponsor enrolments) evenly like yearly income.
