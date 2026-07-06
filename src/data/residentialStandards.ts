// Residential mortgage underwriting standards for Canada / Ontario / GTA.
//
// Sources (as of mid-2026, verify against current OSFI/CMHC publications before
// relying on this for a live file — regulatory figures do change):
//   - OSFI Guideline B-20 minimum qualifying rate (stress test)
//   - CMHC mortgage loan insurance rules (max price, down payment tiers, amortization)
//   - CMHC premium schedule
//   - Standard GDS/TDS practice across federally regulated lenders

export const STRESS_TEST = {
  // Qualifying rate = greater of (contract rate + 2%) or the floor.
  additionalPercent: 2,
  floorPercent: 5.25,
};

export const GDS_TDS_LIMITS = {
  A: { maxGds: 39, maxTds: 44 },
  B: { maxGds: 44, maxTds: 50 },
};

export const CMHC_RULES = {
  maxInsurablePropertyPrice: 1_500_000,
  minCreditScoreInsured: 600,
  maxAmortizationYearsStandard: 25,
  maxAmortizationYearsFirstTimeOrNewBuild: 30,
  // Minimum down payment: 5% of the first $500k, 10% of the remainder up to $1.5M.
  // Insurance is only available up to $1.5M; at/above that, 20% min down is required
  // and the deal is uninsured/conventional regardless of LTV.
  minDownPaymentTierBreakpoint: 500_000,
  minDownPaymentPercentBelowBreakpoint: 5,
  minDownPaymentPercentAboveBreakpoint: 10,
  conventionalMinDownPaymentPercent: 20,
};

// Premium is a percentage of the total loan amount, for amortization <= 25 years.
// Add 0.20 percentage points if amortization is between 25 and 30 years.
export const CMHC_PREMIUM_SCHEDULE: Array<{ maxLtv: number; premiumPercent: number }> = [
  { maxLtv: 65, premiumPercent: 0.6 },
  { maxLtv: 75, premiumPercent: 0.6 },
  { maxLtv: 80, premiumPercent: 1.7 },
  { maxLtv: 85, premiumPercent: 2.8 },
  { maxLtv: 90, premiumPercent: 3.1 },
  { maxLtv: 95, premiumPercent: 4.0 },
];
export const CMHC_PREMIUM_EXTENDED_AMORTIZATION_SURCHARGE_PERCENT = 0.2;

export const CREDIT_TIER_THRESHOLDS = {
  aLenderMinScore: 680,
  bLenderMinScore: 550,
  // Below bLenderMinScore -> Private/MIC territory (equity-based, no hard score floor)
};

export function computeQualifyingRate(contractRatePercent: number): number {
  return Math.max(contractRatePercent + STRESS_TEST.additionalPercent, STRESS_TEST.floorPercent);
}

export function computeMinDownPaymentRequired(propertyValue: number): number {
  if (propertyValue > CMHC_RULES.maxInsurablePropertyPrice) {
    return propertyValue * (CMHC_RULES.conventionalMinDownPaymentPercent / 100);
  }
  const breakpoint = CMHC_RULES.minDownPaymentTierBreakpoint;
  if (propertyValue <= breakpoint) {
    return propertyValue * (CMHC_RULES.minDownPaymentPercentBelowBreakpoint / 100);
  }
  const belowPortion = breakpoint * (CMHC_RULES.minDownPaymentPercentBelowBreakpoint / 100);
  const abovePortion =
    (propertyValue - breakpoint) * (CMHC_RULES.minDownPaymentPercentAboveBreakpoint / 100);
  return belowPortion + abovePortion;
}

export function computeCmhcPremiumPercent(
  ltvPercent: number,
  amortizationYears: number,
): number | null {
  if (ltvPercent <= 80) {
    // Still look up the tier below for informational purposes even though <=80% LTV
    // typically means no insurance is required (down payment >= 20%).
  }
  const tier = CMHC_PREMIUM_SCHEDULE.find((t) => ltvPercent <= t.maxLtv);
  if (!tier) return null; // LTV > 95% is not insurable
  let premium = tier.premiumPercent;
  if (amortizationYears > CMHC_RULES.maxAmortizationYearsStandard) {
    premium += CMHC_PREMIUM_EXTENDED_AMORTIZATION_SURCHARGE_PERCENT;
  }
  return premium;
}
