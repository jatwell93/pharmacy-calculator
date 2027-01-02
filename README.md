# Pharmacy Calculator - Opportunity Analysis Tool

A comprehensive web-based calculator for Australian pharmacies to analyze financial opportunities across government-funded programs, vaccinations, pharmacy services, and biologics dispensary operations. The project's goal is to offer an open source transparent platform for pharmacies to analsze their financial opportunities under the new CPA 8.

## Project Structure

A static site: no backend, database or API keys.

```
pharmacy-calculator/
├── index.html               # Page markup
├── css/styles.css           # Custom styles
├── js/
│   ├── main.js              # Entry point and initialisation
│   ├── rates.js             # Dated rate register with sources
│   ├── services.js          # Service definitions, caps and calculations
│   ├── calculations.js      # Values services at a date; prompt data
│   ├── planning.js          # Forecast, opportunities, comparisons, targets
│   ├── benchmarks.js        # National averages
│   ├── state.js             # Entries, remembered in the browser
│   ├── ui.js                # DOM rendering
│   ├── tracker.js           # Goal tracker measures and monthly targets
│   ├── tracker-ui.js        # Goal picker and printed sheet
│   └── prompt.js            # Copyable action-plan prompt
├── brand-identity/          # Logos, fonts and design tokens
├── tailwind.config.js       # Tailwind theme and class sources
├── build.js                 # Copies the site files into dist/ and compiles Tailwind
├── dev/local-server.js      # Local static server
├── test/                    # Calculation tests
└── netlify.toml             # Deployment and security headers
```

## Features

- **Part 1: Government-Funded Programs**
  - DAA (Dose Administration Aid) services
  - Staged Supply programs
  - MedsChecks & Diabetes MedsChecks
  - HMRs (Home Medicines Review)
  - RMMRs (Residential Medication Management Review)
  - Quality Use of Medicines (QUM)
  - Opioid Dependence Treatment (ODT)
  - Take Home Naloxone (THN)

- **Part 2: Vaccinations**
  - NIPVIP (including under 5s and COVID-19) and flu programs
  - Private vaccinations (MMR, dTpa, HPV, etc.)
  - Shingles, RSV, and other specialty vaccines

- **Part 3: Pharmacy Programs & Services**
  - App enrolments
  - UTI and OCP consultations
  - Minor skin conditions
  - Travel health consultations
  - Weight management and sleep studies
  - Wound care and home deliveries

- **Part 4: Biologics Dispensary Opportunity**
  - Adalimumab and Etanercept programs
  - Additional margin calculations
  - Pharmacy program remuneration

- **Sponsor programs**, **aged care on-site pharmacist** and the **Regional Pharmacy Maintenance Allowance**
- **Planning:** 2027 monthly forecast, ranked next actions, yearly goal, national comparison

Covers national programs and Victoria. Entries are saved in the browser only.

## Get Started

### Local Development

1. Clone the repository:
   ```bash
   git clone <repository-url>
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

## Styling

Custom styles are in `css/styles.css` (brand tokens and shared components come from `brand-identity/design-tokens.css`):
- Base styles and typography
- Input field styling
- Table layouts
- Result display formatting

Utility classes come from **Tailwind CSS** 3.4, compiled into `dist/css/tailwind.css` by `npm run build`. The theme is in `tailwind.config.js`. Only class names written out in `index.html` or `js/` are generated.

## How to Use

1. **Enter Current Data**: Input your pharmacy's current service volumes
2. **Set Potential Targets**: Enter growth targets in "Potential Volume" fields
3. **Adjust Patient Fees**: Modify patient fees where applicable
4. **View Results**: See real-time calculations of:
   - Estimated Current Value (Yearly)
   - Estimated Additional Value (Yearly)
   - Estimated Total Value (Yearly)

## Goal Tracker

Pick up to five numbers (for example home deliveries or corporate flu), then print a one-page A4 landscape tracker with a monthly target and a box for the actual figure. Weekly and monthly numbers climb in a straight line over 1 to 12 months. Yearly numbers are spread by season; the season weights are in `js/tracker.js`.

## Action Plan

Click **Copy Prompt for Claude or ChatGPT** and paste the result into your preferred AI assistant. The calculator itself sends your figures nowhere.

## Customisation

### Changing a rate

Add a period to the rate in `js/rates.js` with its dates, source and status, and update `CHECKED`. Only `confirmed` rates count in totals.

### Adding a service

Add it to `SERVICES` in `js/services.js` with its part, inputs, rate ids and `calc` function. The page builds itself from that list.

### Testing

`npm test`

`npm run lint` checks the whole repo with ESLint.

## License

Mozilla Public License Version 2.0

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
<!-- Ex. All supervisors, Sally Supervisor, Level 1 CCs -->

## What is affected by this bug?
<!-- Ex. Copied prompt, editing services, wrong calculations -->

## When does this occur?
<!-- Ex. On form submission, after upgrade, intermittently -->

## Where does it happen?
<!-- Ex. Settings page, RMMR section, Firefox browser -->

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

Thank you for helping improve this project!

---

**Note**: This calculator provides estimates based on Australian pharmacy program rates. Always verify current rates and eligibility with official sources.
