# KZ Finance Hub

One financial profile for every personal-finance tool in Kazakhstan. You enter your situation once; every tool reuses it.

**Live:** https://kz-finance-hub.vercel.app (Russian and Kazakh)

![Home page: a sample pay slip with each deduction linked to its article of the law](docs/screenshots/home-ru.png)

## The problem

Online salary and tax calculators in Kazakhstan are isolated forms: you retype the same numbers into each one, you cannot see where a rate comes from, and many ask you to trust a black box or sign up first. Rates and caps also change every year, and a calculator that is quietly out of date gives a confident wrong answer.

## What it does differently

1. **One shared profile.** Enter salary, employment type and settings once; every tool reads them. Today there is one tool (salary); mortgage, savings goal, city comparison and ИП taxes are planned on the same profile.
2. **Transparent.** Every rate and cap links to the article of the law it comes from and shows a "last verified" date. The [Sources & methodology page](https://kz-finance-hub.vercel.app/ru/sources) is generated from the same rules data the calculator uses, so it cannot drift from the code. Anything not confirmed is flagged "ask an accountant" in the UI instead of being presented as fact.
3. **Private by design.** No accounts, no cookies, no server-side storage of personal data. The profile lives in your browser's `localStorage`; amounts never appear in URLs, analytics or feedback links. There is a "delete my data" button. See the [privacy notice](https://kz-finance-hub.vercel.app/ru/privacy) for the exact list of what is and is not collected.
4. **Bilingual and plain language.** Russian and Kazakh, no accounting jargon.
5. **Honest.** Estimates, not tax or financial advice. No product promotion.

## What works today

- **Salary calculator** for employees: gross → net and net → gross (search over whole tenge), with every line shown: ОПВ, ВОСМС, ИПН with the base deduction, and the employer's total cost (ОПВР, СО, ООСМС, social tax) as a secondary view.
- **Financial profile** form with validation, stored only in the browser.
- **Sources & methodology**, **privacy notice**, feedback link, SEO (canonical, hreflang, sitemap, share image), cookieless page-level analytics.
- Rules for **2026**, read from the primary texts on adilet.zan.kz and last verified on 2 December 2026.

|                                                            |                                                                                                          |
| ---------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| ![Sources page in Kazakh](docs/screenshots/sources-kk.png) | The sources page (Kazakh): each rule with its value, official link, effective date and confidence badge. |

## Tech

Next.js 16 (App Router, static pages) · TypeScript strict · Tailwind CSS 4 · next-intl (ru, kk) · zod · Vitest + fast-check · ESLint + Prettier · GitHub Actions · Vercel.

## Architecture

```
src/engine/     Pure calculation functions, rules data and tests. No React, Next, i18n,
                profile or module imports (enforced by ESLint).
src/modules/    Each tool is an independent module (salary today).
src/profile/    Profile schema (zod), localStorage persistence, clear-data, form logic.
src/app/        Routes, layouts, sitemap, robots, share image.
src/components/ Shared UI (pay-slip result card, fields, buttons, footer, ...).
src/i18n/       Russian and Kazakh message files.
src/lib/        Formatting (amounts, rates, dates), SEO, feedback link, headers.
```

Decisions worth knowing:

- **Engine takes rules as an argument.** It never reads the profile or UI. Tests can run any year's rules, and a new year is a new data file.
- **No hardcoded rates.** Rates, МРП, МЗП, caps and thresholds live only in `src/engine/rules/data/`. Each rule has value, unit, source (act, article, official URL), effective date, last-verified date and confidence (`verified`, `needs_accountant`, `unverified`). A zod schema rejects a rule without a source or with a bad date.
- **Money is integer tenge, rates are basis points.** Multiplication goes through one overflow-safe helper (BigInt inside). There is no floating-point money. Rounding is one policy in one place, marked unverified until an accountant confirms it.
- **One input parser** (`parseAmount`) handles "500 000", "500000,5", spaces, negatives and non-numbers; nothing else parses amounts.
- **Modules are isolated.** Adding a tool means one folder in `src/modules/` plus one line in `src/modules/registry.ts`. Pages, header links, messages, types, sitemap entries and the sources list derive from the registry. Modules never import each other (ESLint plus an architecture test).
- **Amounts are formatted by our own functions, not `Intl`,** because Node and browsers disagree on Kazakh digit grouping, which causes hydration mismatches.
- Full conventions and the decisions log are in [CLAUDE.md](CLAUDE.md).

## Run it locally

Requires Node 22 or newer.

```bash
npm install
npm run dev      # http://localhost:3000
npm run check    # lint + typecheck + tests
npm run build    # production build
```

Optional: copy `.env.example` to `.env.local`. `NEXT_PUBLIC_FEEDBACK_EMAIL` sets the address of the feedback `mailto:` link (a public, dedicated project address; empty falls back to the public GitHub issue tracker). `NEXT_PUBLIC_SITE_URL` sets the canonical address once a custom domain is attached.

Other scripts: `npm run test:watch`, `npm run format`, `npm run format:check`.

## Updating the rules for a new year

1. Copy `src/engine/rules/data/kz-2026.ts` to `kz-2027.ts`.
2. Change each value from the new legal texts. Update the source article and URL where they changed, set `last_verified` to the day you actually checked, and keep the confidence honest. If a start date is not stated in the law, use `effective_from_basis: "rule_set_start"` with a note.
3. Register the file in `src/engine/rules/index.ts`.
4. Run `npm run check`. Tests fail if a rule is missing, a source is not on an official host, an article number does not match its link anchor, or an assumption has no Russian or Kazakh text.
5. Point the module at the new year (`src/modules/salary/constants.ts`).

Labels on the sources page are keyed by rule id, so they do not change between years.

## Testing

Engine tests are written first, with expected values taken from the law text or an independent source, never from the implementation's own output. Edge cases include zero, the caps and floors (1, 7, 20, 40, 50 МЗП), base deduction off, very large numbers, and parser inputs. Round-trip property tests check net → gross against gross → net. Other tests cover messages (ru and kk have identical keys and placeholders), design-token contrast (WCAG AA in light and dark), module isolation and security headers. An axe-core audit of all pages showed no violations (see CLAUDE.md).

## Limitations

- **These are estimates, not tax or financial advice.** Confirm exact amounts with an accountant or the tax service.
- **One worked example is still pending.** The reference case "gross 500 000 ₸ in 2026" is an `it.todo` until an independent source confirms it (the tax service's own calculator needs a human to solve a captcha). Other tests use hand-derived values from the law text.
- Some assumptions are flagged "ask an accountant": whose pension contributions reduce the social-tax base (employee ОПВ or employer ОПВР), the official rounding rule, and the start date of the ОПВ rate and cap.
- Only a standard resident employee is modelled: no pensioners, disability, exemptions, or ИП and self-employed regimes yet.
- The calculator shows a typical month, not a full year, so it cannot show the month where the 15% income-tax tier starts (it shows a note when that is likely).
- Kazakh text is a first translation and needs a native speaker's review.
- No 2027 rules yet: they are added once the signed budget law gives the official МРП and МЗП.
- Not yet checked: whether Kazakhstan's personal-data localisation law applies to analytics data, and whether Vercel's Hobby plan allows commercial use. Verify both before a commercial launch.

## Roadmap

- Yearly calculation with the cumulative 15% tier (`calculateYear`; the month calculation already takes the year-to-date context).
- 2027 rules.
- ИП and self-employed tax modules.
- Mortgage, savings goal and city comparison tools on the shared profile.
- Native-speaker review of the Kazakh text.

## Deployment

Pushes to `main` deploy to Vercel automatically; GitHub Actions runs lint, typecheck, tests, format check and build on every push. Page-level analytics (Vercel Web Analytics) must also be enabled once in the Vercel dashboard (Analytics tab).

## Feedback

Use the "Report an error or suggest an idea" link in the site footer. It carries only the tool id, language and rules year, never your numbers.

## License

No license has been chosen yet, so all rights are reserved by default. Add a `LICENSE` file when that is decided.
