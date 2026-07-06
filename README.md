# AI Broker Underwriting Assistant

A conversational AI assistant that acts as a personal underwriter for an Ontario mortgage broker working in the Greater Toronto Area (GTA). Describe a client's residential or commercial deal in plain language; the assistant computes the underwriting math and recommends the best-fit lender category with its reasoning.

## What it does

**Residential deals** (credit, income, equity):
- Loan-to-value (LTV) and CMHC insurability (price cap, credit score, amortization, LTV limits)
- OSFI stress-test qualifying rate (contract rate + 2%, floor 5.25%)
- GDS / TDS ratios at the qualifying rate
- CMHC premium estimate (if insured)
- Credit tier classification (A / B / Private)

**Commercial deals** (cap rate, NOI, deal structure):
- Net operating income (NOI) and cap rate, benchmarked against typical GTA ranges by asset type
- Loan-to-value and annual debt service
- Debt service coverage ratio (DSCR), benchmarked against typical minimums by asset type

**Lender matching**: both deal types are checked against a configurable lender panel (see below) and ranked by eligibility and fit, with plain-language reasons for any lender that doesn't qualify.

## Important: this is a starting point, not a compliance system

The underwriting standards baked into `src/data/` (stress test rate, GDS/TDS limits, CMHC rules and premium schedule, GTA cap rate ranges, DSCR minimums) reflect current regulatory figures and typical market practice as of mid-2026. **Verify these against current OSFI/CMHC guidance and live rate sheets before relying on this for real client decisions** - rates, cap rates, and program rules change.

The lender panel (`src/data/residentialLenders.ts`, `src/data/commercialLenders.ts`) ships with **representative lender archetypes** (e.g. "A-Lender (Bank/Monoline)", "Alternative B-Lender", "Private/MIC") rather than named institutions with live rate sheets, since actual criteria and pricing change frequently and vary lender-to-lender. Edit those two files to reflect your actual lender panel and their current guidelines - the shape (`LenderResidential` / `LenderCommercial` in `src/types.ts`) is designed to be easy to extend with real lenders.

## Setup

```bash
npm install
cp .env.example .env
# Either set ANTHROPIC_API_KEY in .env, or run `ant auth login` and leave it unset.
```

## Run (browser app)

```bash
npm start
```

Then open **http://localhost:3000** in your browser. This is a single-user local app — one conversation lives for as long as the server process runs. Use the "New conversation" button to start over. Set a different port with `PORT=4000 npm start` if 3000 is taken.

Describe a deal (e.g. "Client has a 720 credit score, $150k income, buying a $650k condo in Toronto with 10% down, no other debts") and the assistant will ask for anything else it needs, run the numbers, and recommend a lender fit.

## Run (terminal, alternative)

```bash
npm run cli
```

Same assistant, same underwriting engine, as an interactive terminal chat instead of a browser tab. Type `exit` or `quit` to end the session.

## Project structure

```
src/
  types.ts                  Shared domain types (deal inputs, analysis results, lender shapes)
  data/
    residentialStandards.ts Stress test, GDS/TDS limits, CMHC rules & premium schedule
    residentialLenders.ts   Configurable residential lender panel
    commercialStandards.ts  GTA cap rate ranges, DSCR minimums, conventional LTV limits
    commercialLenders.ts    Configurable commercial lender panel
  engine/
    residentialUnderwriting.ts  LTV/GDS/TDS/insurability/credit-tier calculations
    commercialUnderwriting.ts   NOI/cap rate/LTV/DSCR calculations
    lenderMatcher.ts            Ranks the lender panel against computed deal metrics
  agent/
    tools.ts          Claude tool definitions + dispatch to the engine
    systemPrompt.ts    Assistant persona and working instructions
    converse.ts        Shared conversation loop (Claude API + tool use) used by both the app and the CLI
  server.ts            Express server + static file serving for the browser app (npm start)
  cli.ts               Interactive terminal chat loop (npm run cli)
public/
  index.html, styles.css, app.js   Browser chat UI served by server.ts
```

## Extending

- **Add a real lender**: append an entry to `RESIDENTIAL_LENDERS` or `COMMERCIAL_LENDERS` with its actual minimum credit score, max LTV, GDS/TDS or DSCR thresholds, and a short rate note.
- **Update a regulatory figure**: edit the relevant constant in `residentialStandards.ts` or `commercialStandards.ts` (e.g. if the stress-test floor or CMHC price cap changes).
- **Add a new question type**: extend the relevant `*DealInput` type in `types.ts`, update the engine calculation, and add/adjust the corresponding tool's `input_schema` in `agent/tools.ts`.
