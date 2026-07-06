import type { CommercialAnalysis, CommercialDealInput } from "../types.js";
import {
  CONVENTIONAL_MAX_LTV_PERCENT,
  DSCR_MINIMUMS,
  GTA_CAP_RATE_RANGES,
} from "../data/commercialStandards.js";

function annualMortgagePayment(loanAmount: number, annualRatePercent: number, amortizationYears: number): number {
  const monthlyRate = annualRatePercent / 100 / 12;
  const numPayments = amortizationYears * 12;
  let monthly: number;
  if (monthlyRate === 0) {
    monthly = loanAmount / numPayments;
  } else {
    const factor = Math.pow(1 + monthlyRate, numPayments);
    monthly = (loanAmount * monthlyRate * factor) / (factor - 1);
  }
  return monthly * 12;
}

export function analyzeCommercialDeal(input: CommercialDealInput): CommercialAnalysis {
  const flags: string[] = [];

  let noiAnnual: number;
  if (input.noiAnnual !== undefined) {
    noiAnnual = input.noiAnnual;
  } else if (input.grossAnnualIncome !== undefined && input.operatingExpensesAnnual !== undefined) {
    noiAnnual = input.grossAnnualIncome - input.operatingExpensesAnnual;
  } else {
    throw new Error(
      "Must provide either noiAnnual, or both grossAnnualIncome and operatingExpensesAnnual to derive NOI.",
    );
  }

  const loanAmount = input.loanAmount ?? input.purchasePrice - input.downPayment;
  const ltvPercent = (loanAmount / input.purchasePrice) * 100;
  const capRatePercent = (noiAnnual / input.purchasePrice) * 100;
  const annualDebtService = annualMortgagePayment(loanAmount, input.interestRate, input.amortizationYears);
  const dscr = annualDebtService > 0 ? noiAnnual / annualDebtService : Infinity;

  const typicalCapRateRangeGta = GTA_CAP_RATE_RANGES[input.assetType];
  const minDscrRequiredTypical = DSCR_MINIMUMS[input.assetType];
  const maxLtvTypicalConventional = CONVENTIONAL_MAX_LTV_PERCENT;

  if (capRatePercent < typicalCapRateRangeGta[0]) {
    flags.push(
      `Cap rate of ${capRatePercent.toFixed(2)}% is below the typical GTA ${input.assetType} range of ${typicalCapRateRangeGta[0]}-${typicalCapRateRangeGta[1]}% - purchase price may be aggressive relative to in-place income, or this reflects a premium/core asset.`,
    );
  } else if (capRatePercent > typicalCapRateRangeGta[1]) {
    flags.push(
      `Cap rate of ${capRatePercent.toFixed(2)}% is above the typical GTA ${input.assetType} range of ${typicalCapRateRangeGta[0]}-${typicalCapRateRangeGta[1]}% - may indicate a secondary market, value-add opportunity, or elevated risk profile.`,
    );
  }

  if (dscr < minDscrRequiredTypical) {
    flags.push(
      `DSCR of ${dscr.toFixed(2)}x is below the typical ${minDscrRequiredTypical.toFixed(2)}x minimum for ${input.assetType} - deal will likely need a lower loan amount, longer amortization, or a private/bridge lender.`,
    );
  }

  if (ltvPercent > maxLtvTypicalConventional && input.assetType !== "multifamily") {
    flags.push(
      `LTV of ${ltvPercent.toFixed(1)}% exceeds the typical conventional commercial maximum of ${maxLtvTypicalConventional}% for non-multifamily assets.`,
    );
  }

  return {
    noiAnnual,
    loanAmount,
    ltvPercent,
    capRatePercent,
    annualDebtService,
    dscr,
    assetType: input.assetType,
    typicalCapRateRangeGta,
    minDscrRequiredTypical,
    maxLtvTypicalConventional,
    flags,
  };
}
