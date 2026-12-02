# KZ Finance Hub

One financial profile for every personal-finance tool in Kazakhstan. You enter your situation once; every tool reuses it.

**Live demo:** https://kz-finance-hub.vercel.app (work in progress; hidden from search engines until launch)

## What works today

- **Salary calculator** (employees): gross → net and net → gross, with every deduction line by line (ОПВ, ВОСМС, ИПН), each linked to the article of the law it comes from. The employer's total cost is shown as a secondary view.
- **Financial profile** stored only in your browser, with a "delete my data" button.
- **Russian and Kazakh** interface.
- Rules are for **2026**, read from the official texts on adilet.zan.kz (last verified 2 December 2026).

## Privacy

No accounts, no cookies, no server-side storage of personal data. Your profile lives in your browser's `localStorage` and is never sent anywhere or put in a URL. See `CLAUDE.md` for the exact rules the code follows.

## Honest limitations

- These are **estimates, not tax or financial advice.** Confirm exact amounts with an accountant or the tax service.
- Some assumptions are not yet confirmed and are marked "ask an accountant" in the calculator (for example, whose pension contributions are subtracted for the social-tax base, and the official rounding rule).
- Only a standard resident employee is modelled: no pensioners, disability, exemptions, or ИП/self-employed regimes yet.
- The calculator shows a typical month, not a full year, so it cannot show the month where the 15% income-tax tier starts.
- Kazakh text is a first translation and needs a native speaker's review.
- Rules for 2027 are not included yet (the 2027 minimum wage and МРП were not final when 2026 was verified).

## Run it locally

```bash
npm install
npm run dev     # http://localhost:3000
npm run check   # lint + typecheck + tests
```

Requires Node 22 or newer. The first build downloads the Inter font once (it is then served from this site, not from Google).

## Project rules

Architecture, the "no hardcoded rates" rule, privacy principles and conventions are in [CLAUDE.md](CLAUDE.md). A full README (screenshots, architecture overview, how to update rates for a new year) comes at the end of the first milestone.
