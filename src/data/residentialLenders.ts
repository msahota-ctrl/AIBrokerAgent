// Configurable residential lender panel.
//
// These are REPRESENTATIVE LENDER ARCHETYPES grounded in typical GTA/Ontario mortgage
// industry criteria (bank/monoline A-lenders, alternative B-lenders, and private/MIC
// lenders) — not pinned to a specific institution's current rate sheet, since actual
// lender criteria and pricing change frequently. Edit this file to plug in your actual
// lender panel and their current guidelines as you confirm them.

import type { LenderResidential } from "../types.js";

export const RESIDENTIAL_LENDERS: LenderResidential[] = [
  {
    id: "res-a-bank",
    category: "A-Lender (Bank/Monoline)",
    name: "Big Bank / Monoline A-Lender",
    description:
      "Big Five bank or monoline prime lender. Best rates, strictest income and credit requirements. Handles both insured and conventional (uninsured) deals.",
    criteria: {
      minCreditScore: 680,
      maxLtvUninsuredPercent: 80,
      maxLtvInsuredPercent: 95,
      maxGdsPercent: 39,
      maxTdsPercent: 44,
    },
    rateNoteText:
      "Prime/near-prime rates. Best pricing typically requires 720+ credit score and clean, easily documented income.",
  },
  {
    id: "res-b-alt",
    category: "B-Lender (Alternative)",
    name: "Alternative / Alt-B Lender",
    description:
      "Federally or provincially regulated alternative lender for self-employed, bruised-credit, or non-conforming-income borrowers. More flexible ratios and stated-income options, at a rate premium.",
    criteria: {
      minCreditScore: 550,
      maxLtvUninsuredPercent: 80,
      maxLtvInsuredPercent: null,
      maxGdsPercent: 44,
      maxTdsPercent: 50,
    },
    rateNoteText:
      "Rate premium of roughly 1-2%+ over A-lender pricing, plus lender/broker fees. Uninsured/conventional only.",
  },
  {
    id: "res-private",
    category: "Private/MIC",
    name: "Private Lender / MIC (Mortgage Investment Corporation)",
    description:
      "Equity-based private lending for deals that don't fit A or B guidelines: bruised credit, unverifiable income, urgent closings, or short-term bridge needs. GTA urban properties support higher LTVs than rural.",
    criteria: {
      minCreditScore: null,
      maxLtvUninsuredPercent: 75,
      maxLtvInsuredPercent: null,
      maxGdsPercent: 100, // not typically a hard constraint - equity-driven
      maxTdsPercent: 100,
    },
    rateNoteText:
      "Highest rates and lender/broker fees, typically 1-2 year terms, interest-only options common. Approval driven primarily by property equity and exit strategy, not income ratios.",
  },
];
