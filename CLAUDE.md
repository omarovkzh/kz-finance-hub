@AGENTS.md

# KZ Finance Hub

A web app for people in Kazakhstan: one **financial profile**, entered once, reused by every tool (salary, later mortgage, savings goal, city comparison, ИП taxes). Portfolio flagship and possible startup, so correctness, transparency and clean architecture matter more than speed.

## Differentiators to protect in every decision

1. Shared profile across tools (not isolated calculators).
2. Transparency: every formula and rate links to its legal or official source and shows a "last verified" date.
3. Privacy: no accounts, no server-side storage of personal data; the profile lives only in the browser.
4. Bilingual UI (Russian and Kazakh), plain language, no jargon.
5. Honest disclaimers: estimates, not tax or financial advice. No promotion of financial products.

## Stack

Next.js (App Router) + TypeScript (strict) + Tailwind CSS 4, next-intl (ru, kk), zod, Vitest, ESLint + Prettier, GitHub Actions, Vercel. Node 22+ (CI uses 22). Read `node_modules/next/dist/docs/` before writing Next.js code; this version differs from older docs (see AGENTS.md).

## Commands

| Task                      | Command                                   |
| ------------------------- | ----------------------------------------- |
| Dev server                | `npm run dev`                             |
| Unit tests                | `npm run test`                            |
| Tests in watch mode       | `npm run test:watch`                      |
| Lint                      | `npm run lint`                            |
| Typecheck                 | `npm run typecheck`                       |
| Lint + typecheck + tests  | `npm run check`                           |
| Format / check formatting | `npm run format` / `npm run format:check` |
| Production build          | `npm run build`                           |

After every step run `npm run check` and show the results.

## Architecture rules

```
src/engine/    pure calculation functions + rules data + tests. NO react/next/next-intl/profile/modules/i18n imports (ESLint-enforced).
src/modules/   each tool is an independent module (salary, later others) declaring the profile fields it needs.
src/profile/   profile schema (zod), localStorage persistence, clear-data.
src/app/       routes, layouts, language switcher.
src/components/ shared UI.
src/i18n/      ru and kk message files.
```

- Adding a module must not touch other modules: one new folder under `src/modules/` plus one line in `src/modules/registry.ts`. Module messages live in the module's own folder.
- Modules never import from each other. Shared code goes to `engine`, `profile` or `components`.
- The engine takes rules as an argument; it never imports UI code or reads the profile.

## No hardcoded rates (hard rule)

Tax and contribution values (rates, МРП, МЗП, caps, thresholds, deduction sizes) live **only** in versioned data files under `src/engine/rules/data/`. Each rule has: `value`, `unit`, `source` (title, article, https URL), `effective_from`, `last_verified`, `confidence`. Calculation code must not contain these numbers. Never invent a number: if a rule is uncertain, mark it `needs_accountant` or `unverified` in the data file, and the UI shows that marker.

## Money and numbers

- Money is integer tenge. Rates are basis points. Multiplication goes through one overflow-safe helper (BigInt inside). No floating-point money.
- One rounding policy, defined in one place, marked unverified until an accountant confirms it.
- User input goes through the single `parseAmount` function. Nothing else parses amounts.

## Privacy and analytics principles

- No accounts, no cookies, no server-side storage of personal data by our app.
- The financial profile and any calculation input **never leave the browser**: never in URLs or query strings, never in analytics events or properties, never in feedback links, never in logs.
- Allowed: cookieless, page-level analytics only. Event properties (if any) must be coarse and non-identifying (e.g. `locale`, `tool`, `returning: true`).
- Any new third-party script or processor needs explicit approval first.
- The privacy notice page (ru/kk) lists exactly what is and is not collected, including what we do not control: the hosting provider's request logs, and that a feedback email reveals the sender's address.
- Feedback is a plain `mailto:` link containing only tool id, locale and rules year.

## i18n

All user-visible strings live in message files (`src/i18n/messages/{ru,kk}.json`, plus per-module files). No literal UI text in components. Numbers inside translated text come from the rules data via placeholders, never copied into translations. Locale lives in the URL; the locale cookie is disabled.

## Testing

- Test-first for the engine. Expected values come from the law text or an independent source (official KGD material, an accountant), **never from our own implementation's output**.
- A worked example stays `it.todo` until an independent source has confirmed it.
- Cover edge cases: zero, caps and floors (1, 7, 20, 40, 50 МЗП), base deduction off, very large numbers, parser inputs such as "500 000", "500000,5", spaces, negative, non-numeric.

## Code style

TypeScript strict (plus `noUncheckedIndexedAccess`). Prefer small pure functions and explicit types at module boundaries. Prettier decides formatting (`npm run format`). Accessibility basics: semantic landmarks, labelled inputs, visible focus, sufficient contrast, keyboard operable, mobile-first layout.

## Workflow

- One step at a time, in the order of the approved plan. After each step: tests, lint, typecheck, then suggest a commit message.
- Do not commit, push, deploy or create remote resources unless the user says so.
- Explain non-obvious decisions briefly (the owner is a junior developer who must defend them in interviews).

## Decisions log

- 2026 rules only are marked verified (read from adilet.zan.kz on 2026-12-02). 2027 is added after the signed budget law publishes МРП 2027.
- `cacheComponents` and `partialPrefetching` (enabled by the create-next-app template) are off: all pages are static, and they add complexity without benefit. Revisit if needed.
- Geist font removed: it has no Cyrillic. The design pass picks a font covering Cyrillic Extended (Kazakh letters).
- i18n: next-intl, locale always in the URL (`/ru`, `/kk`), `localeCookie: false`. `src/proxy.ts` (Next 16 name for middleware) redirects `/`. `app/[locale]/layout.tsx` is the root layout. Every page starts with `resolveLocale(params)` (validates the locale and enables static rendering). Use `Link`/`usePathname` from `@/i18n/navigation`, not from `next/*`. Translation keys are type-checked (`src/types/next-intl.d.ts`); ru and kk must have identical keys (tested). Time zone is pinned to `Asia/Almaty`. Kazakh text needs native-speaker review before launch.
- Feedback link: `mailto:` from `NEXT_PUBLIC_FEEDBACK_EMAIL`, falling back to the public GitHub issue tracker. It may carry only tool id, language and rules year (type-enforced in `src/lib/feedback.ts`).
- Verification of a UI step includes: production build, `curl -D -` to confirm no `Set-Cookie`, and a look at ru, kk, a 404 and a 375 px viewport.
- Profile (`src/profile/`): one localStorage key `kzfh:profile:v1` (all our keys start with `kzfh:`; "clear my data" removes every such key and nothing else). Every storage access goes through `storage.ts` (wrapped in try/catch, takes the storage as an argument for tests). Data written by a newer app version is reported as `newer_version`, never treated as corrupt and never deleted without the user's confirmation. React reads it through `useProfile()` (an external store on `useSyncExternalStore`, not a context provider); the server snapshot is "loading", which avoids hydration mismatches. Form logic is pure and tested in `formModel.ts`; user text goes through `parseAmount`.
- A UI step that handles personal data is also verified in the browser: exactly which keys are in localStorage, no cookies, and no network request carrying the data.
- Modules: a tool is a `ToolModule` (`src/modules/types.ts`) exported from its own folder and listed in `src/modules/registry.ts`. That is the only shared edit. Everything else derives from the registry: the `/tools/<id>` pages (`generateStaticParams`), header links, the merge of module messages under `Modules.<id>` (`i18n/request.ts`) and their TypeScript types (`ModuleMessages`; the kk object is typed as the ru one, so a missing Kazakh key fails typecheck). Modules never import each other, the registry or `app/` (ESLint for the `@/modules` alias form, `modules/architecture.test.ts` for relative paths). The tool page wraps every module in `ToolShell` (disclaimer, feedback link with tool id and rules year) and `ProfileGate` (profile requirements; inside it a tool calls `useGatedProfile()`).
- Amounts are displayed with `formatAmount` (`src/lib/formatAmount.ts`), never `Intl.NumberFormat`: CLDR data differs between Node and browsers (Kazakh prints "500 000" in Node but "500,000" in some browsers), which looks inconsistent and can cause hydration mismatches. Its output round-trips through `parseAmount`.
- Vitest needs `server.deps.inline: ["next-intl"]` (next-intl's ESM build imports `next/navigation` without an extension).
- Design system ("Pay slip on the steppe sky", chosen by the owner after rejecting the first "Calm ledger" look as generic): the page is the sky-blue field, content sits on a paper pay slip, and gold (the flag's sun) marks one thing only, the amount you take home. Colour tokens are `--ds-*` CSS variables in `src/app/globals.css` (light default, dark "night steppe" via `prefers-color-scheme`, no toggle), mapped to Tailwind utilities (`bg-surface`, `text-muted`, `bg-highlight`, `bg-band`, `bg-bar-pension`, ...). `src/design/tokens.test.ts` reads that file and enforces WCAG AA contrast of every pair in both modes (text 4.5:1; borders, focus ring and the salary-bar colours 3:1), and fails if a component uses opacity for text, Tailwind palette colours, or `border-current/*`. Fonts: Unbounded (headings and money, `font-display`) and Onest (text), both via `next/font/google` with the `cyrillic-ext` subset (Kazakh letters), self-hosted; the font options must be literals (no spreads). Type scale = `text-hero`, `text-display`, `text-title`, `text-heading`, `text-lead`, body, `text-sm`; spacing = Tailwind's 4px scale. Use `tabular-nums` for money. Shared UI: `Container`, `Button`/`buttonClassName` (48px min height), `Badge`, `EmptyState`, `Field` + `inputClassName`/`amountInputClassName`, `SegmentedControl` (real radios, pill look), `LogoMark`, `ResultCard` (the pay slip: dotted-rule line items with legal sources, gold take-home band, optional proportion bar; presentational, strings come in as props), `.pay-slip` utility for the scalloped paper edge. The calculator is two columns on wide screens (inputs left, slip right and sticky). Never remove the visible focus ring.
- Salary module (`src/modules/salary/`): `compute.ts` holds all decisions and is unit-tested (`calculateSalary`, `collectSources`, `lineConfidence`, `highIncomeStatus`, `latestVerification`); `SalaryCalculator.tsx` (form state) and `SalaryResults.tsx` (cards) only render. The calculator starts from the profile but edits are local: it never writes storage and never puts amounts in the URL. Every rule `source` has `act` (localized short name via `Sources.acts.<id>`) and `articleNumber` (equal to the `#z<n>` anchor, tested), so labels read "Налоговый кодекс, ст. 363" / "Салық кодексі, 363-бап". A line shows the "ask an accountant" badge when a rule it cites, or an assumption in `LINE_ASSUMPTIONS`, is not `verified`. Every assumption id in a rule set needs a text under `Assumptions.<id>` in ru and kk (tested). Results always show "last verified" and a note when income may reach the 15% tier. Show percents with `formatRate`, dates with `formatIsoDate`, amounts with `formatAmount` (no `Intl`).
- Sources & methodology page (`/[locale]/sources`): generated from the rules data, nothing typed twice. `src/lib/ruleView.ts` (tested) groups rules by topic (`GROUP_ORDER`, `groupOf`, `groupRules`) and describes values (`describeRuleValue`; МРП/МЗП multiples also show the tenge equivalent via the engine's `resolveRuleTenge`). Every rule id needs a label under `Rules.<id>` and every group a name under `Sources.page.groups.<key>` in ru and kk (tested). The method section is an ordered list whose numbers come from the rules via placeholders. A new rule needs: its id in `ids.ts`, a group in `GROUP_ORDER` if it is a new topic, and its two labels. Footer links to the page.
- SEO (step 17): `src/lib/seo.ts` (tested) builds canonical URLs and hreflang alternates (`pageAlternates`); the site address is `NEXT_PUBLIC_SITE_URL` (plain https origin, else the vercel.app default; set it when a domain is attached). Every public page sets `alternates`; the profile form is `noindex` and not in the sitemap. `app/sitemap.ts` lists pages from the registry, `app/robots.ts` and the `X-Robots-Tag` header both follow `INDEXING_ALLOWED` in `lib/headers.ts` (still false: it flips together with the privacy notice, step 18). The share image (`[locale]/opengraph-image.tsx`) is drawn at build time with Onest from the `@fontsource/onest` dev dependency; one font family name per file, because files sharing a name overwrite each other. A module may export an optional `About` server component (salary: `HowCalculated`), shown outside the profile gate so the explanation is in the page HTML; its numbers come from the rules data via placeholders.
- Analytics and privacy notice (step 18): provider chosen by the owner is Vercel Web Analytics (cookieless, page-level only; no custom events, no `returning` flag). `AnalyticsScript` (client component in the locale layout) passes `sanitizeAnalyticsEvent` (`lib/analytics.ts`, tested) as `beforeSend`, so only origin + path is sent, never a query string or fragment. It must also be enabled once in the Vercel dashboard (Analytics tab) to record anything. The privacy page (`/[locale]/privacy`, ru/kk) lists what is stored, what does not exist, what analytics records (per Vercel's own documentation, read 2026-12-02) and what we do not control (hosting logs, the feedback email, public GitHub issues, external legal links). Any change to what the site collects must update that page and its `UPDATED_ON` date in the same commit. `INDEXING_ALLOWED` is now true (header, robots.txt and sitemap follow it). Not yet checked by us: whether Kazakhstan's personal-data localisation law applies to analytics data, and whether the Vercel Hobby plan allows commercial use; verify both before a startup launch.
- Accessibility pass (step 19): audited with axe-core (WCAG 2.0/2.1/2.2 A and AA plus best practices) on every page in ru and kk, light and dark, at 1280 and 360 px, with a saved profile: zero violations after two fixes (heading order: `ResultCard` titles are `h2`; label-in-name: the language switcher's accessible name is its visible text plus a screen-reader-only suffix, e.g. "Рус"+"ский", not a different `aria-label`). Footer links have 44 px tap areas. Keyboard walk-through: skip link first, 3 px focus ring on links and inputs, radio groups are one tab stop. Re-run the audit after any UI step (install axe-core temporarily, serve `axe.min.js` from `public/` for the check, then remove both; never commit it, it breaks lint).
