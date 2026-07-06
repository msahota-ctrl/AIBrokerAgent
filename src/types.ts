// Shared domain types for residential and commercial underwriting.

export type CreditTier = "A" | "B" | "Private" | "Ineligible";

export interface ResidentialDealInput {
  clientName?: string;
  city?: string; // e.g. "Toronto" — used to flag double Land Transfer Tax
  creditScore: number;
  grossAnnualIncome: number;
  monthlyOtherDebtPayments: number; // car loans, credit cards, lines of credit, student loans
  employmentType?: "salaried" | "hourly" | "self-employed" | "commissioned" | "other";
  propertyValue: number;
  downPayment: number;
  contractRate: number; // annual %, e.g. 5.24
  amortizationYears: number;
  propertyTaxMonthly: number;
  heatingMonthly: number;
  condoFeesMonthly?: number;
  isFirstTimeBuyer?: boolean;
  isNewBuild?: boolean;
}

export interface ResidentialAnalysis {
  loanAmount: number;
  ltvPercent: number;
  requiresInsurance: boolean;
  isInsurable: boolean;
  insurabilityNotes: string[];
  qualifyingRatePercent: number; // OSFI stress-test rate
  monthlyPaymentAtContractRate: number;
  monthlyPaymentAtQualifyingRate: number;
  gdsPercent: number;
  tdsPercent: number;
  creditTier: CreditTier;
  cmhcPremiumPercent: number | null;
  cmhcPremiumAmount: number | null;
  minDownPaymentRequired: number | null;
  minDownPaymentMet: boolean | null;
  flags: string[];
}

export type CommercialAssetType =
  | "multifamily"
  | "industrial"
  | "retail"
  | "office"
  | "mixed-use"
  | "other";

export interface CommercialDealInput {
  clientName?: string;
  city?: string;
  assetType: CommercialAssetType;
  purchasePrice: number;
  downPayment: number;
  loanAmount?: number; // if omitted, derived from purchasePrice - downPayment
  interestRate: number; // annual %
  amortizationYears: number;
  // Either provide noiAnnual directly, or grossAnnualIncome + operatingExpensesAnnual to derive it
  noiAnnual?: number;
  grossAnnualIncome?: number;
  operatingExpensesAnnual?: number;
  borrowerCreditScore?: number;
  borrowerNetWorth?: number;
}

export interface CommercialAnalysis {
  noiAnnual: number;
  loanAmount: number;
  ltvPercent: number;
  capRatePercent: number;
  annualDebtService: number;
  dscr: number;
  assetType: CommercialAssetType;
  typicalCapRateRangeGta: [number, number];
  minDscrRequiredTypical: number;
  maxLtvTypicalConventional: number;
  flags: string[];
}

export interface LenderCriteriaResidential {
  minCreditScore: number | null; // null = no minimum
  maxLtvUninsuredPercent: number;
  maxLtvInsuredPercent: number | null; // null = does not offer insured mortgages
  maxGdsPercent: number;
  maxTdsPercent: number;
  requiresInsurable?: boolean; // true if this lender only lends within CMHC/insurer rules
}

export interface LenderResidential {
  id: string;
  category: "A-Lender (Bank/Monoline)" | "B-Lender (Alternative)" | "Private/MIC";
  name: string;
  description: string;
  criteria: LenderCriteriaResidential;
  rateNoteText: string;
}

export interface LenderCriteriaCommercial {
  assetTypes: CommercialAssetType[] | "any";
  minDscr: number;
  maxLtvPercent: number;
  minCreditScore: number | null;
  maxAmortizationYears: number;
}

export interface LenderCommercial {
  id: string;
  category: "CMHC-Insured Multi-Family" | "Conventional Bank/Credit Union" | "Private/Bridge";
  name: string;
  description: string;
  criteria: LenderCriteriaCommercial;
  rateNoteText: string;
}

export interface LenderMatchResult<TLender> {
  lender: TLender;
  eligible: boolean;
  reasons: string[];
  fitScore: number; // higher is better, only meaningful among eligible lenders
}
