// Configurable commercial lender panel.
//
// Representative lender archetypes for GTA/Ontario commercial mortgages, grounded in
// typical program structures (CMHC MLI Select for multi-family, conventional bank/credit
// union commercial lending, and private/bridge lending). Not pinned to a specific
// institution's live rate sheet — edit this file to reflect your actual lender panel.

import type { LenderCommercial } from "../types.js";

export const COMMERCIAL_LENDERS: LenderCommercial[] = [
  {
    id: "com-cmhc-mli",
    category: "CMHC-Insured Multi-Family",
    name: "CMHC-Insured Multi-Family Lender (MLI Select)",
    description:
      "CMHC-insured multi-family financing via the MLI Select program. Highest leverage and longest amortization available, but multi-family only and subject to CMHC underwriting/points criteria (affordability, energy efficiency, accessibility).",
    criteria: {
      assetTypes: ["multifamily"],
      minDscr: 1.1,
      maxLtvPercent: 95,
      minCreditScore: null,
      maxAmortizationYears: 50,
    },
    rateNoteText:
      "5-year fixed rates roughly 4.25-5.25% as of 2026. Requires meeting CMHC MLI Select points thresholds in addition to standard DSCR/LTV.",
  },
  {
    id: "com-conventional",
    category: "Conventional Bank/Credit Union",
    name: "Conventional Commercial Bank / Credit Union Lender",
    description:
      "Standard conventional commercial mortgage from a bank or credit union. Available across asset classes; leverage and DSCR requirements vary by property type.",
    criteria: {
      assetTypes: "any",
      minDscr: 1.25,
      maxLtvPercent: 75,
      minCreditScore: 650,
      maxAmortizationYears: 25,
    },
    rateNoteText:
      "5-year fixed rates roughly 5.50-6.75% as of 2026. Full financials, appraisal, and environmental/engineering reports typically required.",
  },
  {
    id: "com-private-bridge",
    category: "Private/Bridge",
    name: "Private / Bridge Commercial Lender",
    description:
      "Private or bridge commercial financing for transitional assets, value-add repositioning, tight timelines, or deals that don't yet meet conventional DSCR/LTV. Higher cost, shorter term, faster close.",
    criteria: {
      assetTypes: "any",
      minDscr: 1.0,
      maxLtvPercent: 70,
      minCreditScore: null,
      maxAmortizationYears: 25,
    },
    rateNoteText:
      "Short-term (typically 1-3 year) financing at a significant premium to conventional rates. Interest-only structures common; approval weighted toward equity, asset quality, and exit strategy over in-place cash flow.",
  },
];
