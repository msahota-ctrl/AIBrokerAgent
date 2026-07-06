import type { CreditTier, ResidentialAnalysis, ResidentialDealInput } from "../types.js";
import {
  CMHC_RULES,
  computeCmhcPremiumPercent,
  computeMinDownPaymentRequired,
  computeQualifyingRate,
  CREDIT_TIER_THRESHOLDS,
} from "../data/residentialStandards.js";

/** Standard mortgage payment formula (monthly, compounded semi-annually per Canadian convention approximated as monthly-compounding for simplicity). */
function monthlyPayment(loanAmount: number, annualRatePercent: number, amortizationYears: number): number {
  const monthlyRate = annualRatePercent / 100 / 12;
  const numPayments = amortizationYears * 12;
  if (monthlyRate === 0) return loanAmount / numPayments;
  const factor = Math.pow(1 + monthlyRate, numPayments);
  return (loanAmount * monthlyRate * factor) / (factor - 1);
}

function classifyCreditTier(creditScore: number): CreditTier {
  if (creditScore >= CREDIT_TIER_THRESHOLDS.aLenderMinScore) return "A";
  if (creditScore >= CREDIT_TIER_THRESHOLDS.bLenderMinScore) return "B";
  return "Private";
}

export function analyzeResidentialDeal(input: ResidentialDealInput): ResidentialAnalysis {
  const flags: string[] = [];
  const insurabilityNotes: string[] = [];

  const loanAmount = input.propertyValue - input.downPayment;
  const ltvPercent = (loanAmount / input.propertyValue) * 100;
  const requiresInsurance = ltvPercent > 80;

  const maxAmortizationAllowedInsured =
    input.isFirstTimeBuyer || input.isNewBuild
      ? CMHC_RULES.maxAmortizationYearsFirstTimeOrNewBuild
      : CMHC_RULES.maxAmortizationYearsStandard;

  let isInsurable = true;
  if (requiresInsurance) {
    if (input.propertyValue > CMHC_RULES.maxInsurablePropertyPrice) {
      isInsurable = false;
      insurabilityNotes.push(
        `Property value exceeds the $${CMHC_RULES.maxInsurablePropertyPrice.toLocaleString()} insured-mortgage price cap.`,
      );
    }
    if (input.creditScore < CMHC_RULES.minCreditScoreInsured) {
      isInsurable = false;
      insurabilityNotes.push(
        `Credit score ${input.creditScore} is below the CMHC minimum of ${CMHC_RULES.minCreditScoreInsured} for insured mortgages.`,
      );
    }
    if (input.amortizationYears > maxAmortizationAllowedInsured) {
      isInsurable = false;
      insurabilityNotes.push(
        `Amortization of ${input.amortizationYears} years exceeds the ${maxAmortizationAllowedInsured}-year maximum for ${
          input.isFirstTimeBuyer || input.isNewBuild ? "first-time buyers/new builds" : "insured mortgages"
        }.`,
      );
    }
    if (ltvPercent > 95) {
      isInsurable = false;
      insurabilityNotes.push("LTV exceeds 95% — not insurable under any current program.");
    }
  }

  const minDownPaymentRequired = computeMinDownPaymentRequired(input.propertyValue);
  const minDownPaymentMet = input.downPayment >= minDownPaymentRequired - 0.01;
  if (!minDownPaymentMet) {
    flags.push(
      `Down payment of $${input.downPayment.toLocaleString()} is below the required minimum of $${minDownPaymentRequired.toLocaleString(
        undefined,
        { maximumFractionDigits: 0 },
      )} for this property value.`,
    );
  }

  const qualifyingRatePercent = computeQualifyingRate(input.contractRate);
  const monthlyPaymentAtContractRate = monthlyPayment(loanAmount, input.contractRate, input.amortizationYears);
  const monthlyPaymentAtQualifyingRate = monthlyPayment(loanAmount, qualifyingRatePercent, input.amortizationYears);

  const monthlyIncome = input.grossAnnualIncome / 12;
  const condoFeesMonthly = input.condoFeesMonthly ?? 0;
  const housingCostsAtQualifyingRate =
    monthlyPaymentAtQualifyingRate + input.propertyTaxMonthly + input.heatingMonthly + 0.5 * condoFeesMonthly;
  const gdsPercent = (housingCostsAtQualifyingRate / monthlyIncome) * 100;
  const tdsPercent = ((housingCostsAtQualifyingRate + input.monthlyOtherDebtPayments) / monthlyIncome) * 100;

  const creditTier = classifyCreditTier(input.creditScore);

  let cmhcPremiumPercent: number | null = null;
  let cmhcPremiumAmount: number | null = null;
  if (requiresInsurance && isInsurable) {
    cmhcPremiumPercent = computeCmhcPremiumPercent(ltvPercent, input.amortizationYears);
    if (cmhcPremiumPercent !== null) {
      cmhcPremiumAmount = loanAmount * (cmhcPremiumPercent / 100);
    }
  }

  if (input.city && input.city.trim().toLowerCase() === "toronto") {
    flags.push(
      "Property is in the City of Toronto - both provincial and municipal Land Transfer Tax apply (double LTT). Factor this into the client's closing-cost estimate.",
    );
  }

  if (gdsPercent > 44) {
    flags.push(
      `GDS of ${gdsPercent.toFixed(1)}% exceeds even alternative-lender comfort levels (~44%) - affordability is stretched.`,
    );
  } else if (gdsPercent > 39) {
    flags.push(
      `GDS of ${gdsPercent.toFixed(1)}% exceeds the standard A-lender maximum of 39% - likely needs a B-lender or exception.`,
    );
  }

  if (tdsPercent > 50) {
    flags.push(`TDS of ${tdsPercent.toFixed(1)}% exceeds typical B-lender maximums (~50%).`);
  } else if (tdsPercent > 44) {
    flags.push(`TDS of ${tdsPercent.toFixed(1)}% exceeds the standard A-lender maximum of 44%.`);
  }

  if (input.employmentType === "self-employed") {
    flags.push(
      "Self-employed borrower - confirm 2 years of NOAs/T1 Generals or consider a stated-income B-lender program if declared income understates true cash flow.",
    );
  }

  return {
    loanAmount,
    ltvPercent,
    requiresInsurance,
    isInsurable,
    insurabilityNotes,
    qualifyingRatePercent,
    monthlyPaymentAtContractRate,
    monthlyPaymentAtQualifyingRate,
    gdsPercent,
    tdsPercent,
    creditTier,
    cmhcPremiumPercent,
    cmhcPremiumAmount,
    minDownPaymentRequired,
    minDownPaymentMet,
    flags,
  };
}
