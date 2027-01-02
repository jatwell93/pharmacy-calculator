# PharmIQ Opportunity Analysis Calculator

An open source web calculator that helps Australian community pharmacies estimate the yearly value of the services they offer now, and the extra value they could reach. It covers national programs (including those under the Eighth Community Pharmacy Agreement, 8CPA), vaccinations, pharmacy services, biologics, sponsor programs, and aged care and rural support. State consultation services are Victoria only.

The figures are estimates, not financial, professional or regulatory advice.

## Features

| Part | Covers |
|---|---|
| 1. Government-funded programs | Dose administration aids (eligible, private and Indigenous), Staged Supply, MedsChecks and Diabetes MedsChecks, Home Medicines Reviews and Residential Medication Management Reviews with follow-ups, Quality Use of Medicines, opioid dependence treatment, Take Home Naloxone |
| 2. Vaccinations | NIPVIP (including under 5s and COVID-19), community and corporate flu, and other vaccines such as shingles, RSV, HPV, dTpa and pneumococcal |
| 3. Pharmacy programs and services | Victorian consultations (UTI, contraception, skin, travel and other), injections, absence certificates, weight management, sleep studies, wound care, home deliveries, app enrolments |
| 4. Biologics | Adalimumab and etanercept program payments, plus your own dispensing margin estimate |
| 5. Sponsor programs | Company-funded programs such as Leqvio support, genetic screening referrals and patient screening |
| 6. Aged care and rural support | Aged care on-site pharmacist (ACOP) and the Regional Pharmacy Maintenance Allowance |

Planning tools:

- A yearly goal with monthly and weekly targets
- A ranked list of next best actions
- A 2027 monthly forecast as volumes move from current to target
- A comparison with national program averages
- A printable goal tracker
- A copyable action plan prompt

Entries are saved in your browser only. There is no account, backend or API key. Do not enter patient details.

## How to Use

1. **Enter what you do now** in the "now" fields. Leave a field blank if it does not apply.
2. **Set targets** in the "target" fields, and patient fees where you charge them. Some fee fields show a market guide (what a few providers advertised on the date shown). It is never counted: research and set your own fee.
3. **Mark each part as done** as you go. A bar shows your progress and running totals.
4. **Read the yearly totals:** current, additional and total value.
5. **Plan:** set a goal, work through the next best actions, then print a tracker or copy the prompt.

### What is left out of the totals

- Funding above a cap: DAA 90 a week, MedsChecks and Diabetes MedsChecks 20 a month combined, Home Medicines Reviews 30 a month, Staged Supply 15 patients a month. Patient fees entered for eligible DAAs still count above the cap.
- Amounts without a confirmed rate, such as app enrolments and the national women's health trial.
- A biologic dispensing margin, unless you enter your own estimate and choose to include it.
- The ACOP payment, which pays for a pharmacist's time and is shown on its own.

### Goal tracker

Pick up to five numbers (for example home deliveries or corporate flu), then print a one-page A4 landscape tracker with a monthly target and a box for the actual figure. Weekly and monthly numbers climb in a straight line over 1 to 12 months. Yearly numbers are spread by season; the season weights are in `js/tracker.js`.

### Action plan

Choose **Copy Prompt for Claude or ChatGPT** and paste the result into your preferred AI assistant. The prompt contains your figures; the calculator itself sends them nowhere.

## Rates and Sources

Every rate is held in `js/rates.js` with its dates, status and source, and is listed on the page under **Rates and sources** with the date it was last checked. National averages in `js/benchmarks.js` come from the 8CPA community pharmacy programs dataset, to November 2026.

Dates to know:

| Date | Change |
|---|---|
| 1 January 2027 | [NIPVIP covers children under 5](https://www.ppaonline.com.au/nipvip-program-expansion) |
| 1 February 2027 | A 12-month [women's health trial](https://www.guild.org.au/resources/health-services/womens-health) starts. The calculator does not count its fee, which is not confirmed. |
| 1 July 2027 | [Current QSPP accreditation is required](https://www.ppaonline.com.au/qspp) for 8CPA programs |

Always confirm rates and eligibility with the official source.

## Get Started

### Local Development

You need Node.js 18.18 or later (Netlify builds with 22).

1. Clone the repository:
   ```bash
   git clone https://github.com/jatwell93/pharmacy-calculator.git
   cd pharmacy-calculator
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Start the local development server:
   ```bash
   npm run dev
   ```

4. Open `http://localhost:8888`. The server serves the built `dist/` folder, so restart it after editing.

### Deployment

Netlify runs `npm run build` and publishes `dist/`, as set in `netlify.toml`. No environment variables are needed.

A new file that the site needs must be added to `SITE_FILES` in `build.js`, unless it is inside `js/`, `css/` or `brand-identity/logo/`.

## Project Structure

A static site: no backend, database or API keys.

```
pharmacy-calculator/
├── index.html               # Page markup and FAQ
├── css/styles.css           # Custom styles
├── js/
│   ├── main.js              # Entry point and initialisation
│   ├── rates.js             # Dated rate register with sources
│   ├── services.js          # Service definitions, caps and calculations
│   ├── calculations.js      # Values services at a date; prompt data
│   ├── planning.js          # Forecast, opportunities, comparisons, targets
│   ├── benchmarks.js        # National averages
│   ├── state.js             # Entries, remembered in the browser
│   ├── validation.js        # Number limits and field notes
│   ├── ui.js                # DOM rendering
│   ├── progress.js          # Part progress and running totals
│   ├── tracker.js           # Goal tracker measures and monthly targets
│   ├── tracker-ui.js        # Goal picker and printed sheet
│   ├── prompt.js            # Copyable action plan prompt
│   ├── disclaimer.js        # Disclaimer and privacy note
│   └── icons.js             # Inline icons
├── brand-identity/          # Logos, fonts and design tokens
├── tailwind.config.js       # Tailwind theme and class sources
├── build.js                 # Copies the site files into dist/ and compiles Tailwind
├── dev/local-server.js      # Local static server
├── test/                    # Tests
└── netlify.toml             # Deployment and security headers
```

## Styling

Custom styles are in `css/styles.css` (brand tokens and shared components come from `brand-identity/design-tokens.css`):
- Base styles and typography
- Input field styling
- Table layouts
- Result display formatting

Utility classes come from **Tailwind CSS** 3.4, compiled into `dist/css/tailwind.css` by `npm run build`. The theme is in `tailwind.config.js`. Only class names written out in `index.html` or `js/` are generated.

## Customisation

### Changing a rate

Add a period to the rate in `js/rates.js` with its dates, source and status, and update `CHECKED`. Only `confirmed` rates count in totals. If a date or rule changes, also update the FAQ in `index.html` and the dates table above.

### Adding a service

Add it to `SERVICES` in `js/services.js` with its part, inputs, rate ids and `calc` function. The page builds itself from that list.

### Testing

`npm test` runs the tests and `npm run lint` checks the whole repo with ESLint.

## License

[Mozilla Public License Version 2.0](LICENSE)

## Contributing

We welcome all types of contributions including bug reports, feature suggestions, documentation improvements, and code changes.

To contribute, please follow these steps:

1. Fork the repository and create a new branch for your changes.
2. Ensure your changes follow the existing code style.
3. Test your changes thoroughly.
4. Open a Pull Request (PR) describing your changes in detail.

When submitting a PR, please use the following template to provide all necessary information:

```markdown
<!--- Provide a general summary of your changes in the Title above -->

## Description
<!--- Describe your changes in detail -->

## Motivation and Context
<!--- Why is this change required? What problem does it solve? -->
<!--- If it fixes an open issue, please link to the issue here. -->

## How has this been tested?
<!--- Please describe in detail how you tested your changes. -->
<!--- Include details of your testing environment, tests ran, and effects -->

## Screenshots (if appropriate):

## Types of changes
<!--- What types of changes does your code introduce? Put an `x` in all the boxes that apply: -->
- [ ] Bug fix (non-breaking change which fixes an issue)
- [ ] New feature (non-breaking change which adds functionality)
- [ ] Breaking change (fix or feature that would cause existing functionality to not work as expected)

## Checklist:
<!--- Go over all the following points, and put an `x` in all the boxes that apply. -->
- [ ] My code follows the code style of this project.
- [ ] My change requires a change to the documentation.
- [ ] I have updated the documentation accordingly.
- [ ] I have added tests to cover my changes.
- [ ] All new and existing tests passed.
```

By following this guide, you help maintain the quality and stability of the project. If you have any questions, feel free to open an issue or reach out.

## Support

### Reporting Issues

If you encounter any problems or bugs while using this calculator, please open a new issue on GitHub.
To help us resolve your issue faster, please use the template below when creating your report:

```markdown
## Who is the bug affecting?
<!-- Ex. Pharmacy owners, managers, rural pharmacies -->

## What is affected by this bug?
<!-- Ex. Copied prompt, editing services, wrong calculations -->

## When does this occur?
<!-- Ex. On page load, after an update, intermittently -->

## Where does it happen?
<!-- Ex. Goal tracker, RMMR section, Firefox browser -->

## How do we replicate the issue?
<!-- Please be as specific as possible. Use dashes (-) or numbers (1.) to create a list of steps -->

## Expected behavior (i.e. solution)
<!-- What should have happened? -->

## Other Comments
```

**Process:**
1. Go to the [Issues tab](https://github.com/jatwell93/pharmacy-calculator/issues) of this repository.
2. Click “New issue”.
3. Copy and fill in the above template.
4. Provide as much detail as possible, including screenshots or logs if helpful.

**Copy Debug Information**, at the bottom of **Rates and sources** on the page, copies your entries and browser details. Issues are public, so check the text and remove anything you do not want to share before pasting it.

Thank you for helping improve this project!
