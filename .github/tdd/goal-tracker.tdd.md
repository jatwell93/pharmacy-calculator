# Goal tracker: TDD evidence

**Source plan**: `.claude/plans/goal-tracker.plan.md` (local, not committed)
**Date**: 2 January 2027

## Journeys

1. As a pharmacy owner, I want to choose up to five numbers to work on, so the goals are mine and not only the biggest revenue items.
2. As a pharmacy owner, I want a target for each month, so I can see whether we are on track.
3. As a pharmacy owner, I want one printed page with blank actual boxes, so the team fills it in.

## RED and GREEN

| Step | Command | Result |
|---|---|---|
| Baseline | `npm test` | 43 pass |
| RED: tracker rules | `node --test test/tracker.test.js` | fail, `js/tracker.js` not found |
| GREEN: tracker | `npm test` | 70 pass |
| RED: start month list | `npm test` | fail, `startChoices` not exported |
| GREEN: start month list | `npm test` | 72 pass |

## What the tests guarantee

All in `test/tracker.test.js`, unit level.

- Which numbers can be picked, and which are yearly.
- 6 to 12 over 6 months gives 7 to 12 and then holds; fractions round up; a target is never passed.
- Season splits add up to the yearly target from every start month.
- At most five known goals, no duplicates; saved values are validated; damaged data gives an empty tracker.
- The sheet has the goals, months and footer, shows no dollar values and escapes typed text.
- The start month list runs 24 months with no repeats.

## Browser check

Headless Edge, driven over the DevTools protocol against the built site, with five goals:

- The tracker prints on one A4 landscape page with 80-character owner and action text.
- Card and calculator fields stay in step in both directions.
- Choosing from "Add a goal" adds nothing until "Add goal" is pressed.
- Goals survive a reload. No horizontal scroll at 375px. No page errors.

## Coverage

`node --test --experimental-test-coverage`: 92% of lines overall, `tracker.js` 99%, `state.js` 100%.
`tracker-ui.js` is 37% in unit tests: its event handling and card rendering are covered only by the browser check, which is not committed.

## Not checked

- Firefox and Safari printing.
- A real printer.
- A screen reader.
