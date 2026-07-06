import type Anthropic from "@anthropic-ai/sdk";
import { analyzeResidentialDeal } from "../engine/residentialUnderwriting.js";
import { analyzeCommercialDeal } from "../engine/commercialUnderwriting.js";
import { matchCommercialLenders, matchResidentialLenders } from "../engine/lenderMatcher.js";
import { RESIDENTIAL_LENDERS } from "../data/residentialLenders.js";
import { COMMERCIAL_LENDERS } from "../data/commercialLenders.js";
import type { CommercialDealInput, ResidentialDealInput } from "../types.js";

export const TOOL_DEFINITIONS: Anthropic.Tool[] = [
  {
    name: "analyze_residential_deal",
    description:
      "Run full residential mortgage underwriting math for a client: loan-to-value, CMHC insurability, the OSFI stress-test qualifying rate, GDS/TDS ratios, credit tier, and CMHC premium (if applicable). Call this whenever you have enough residential client details to compute numbers, then use match_residential_lenders with the same figures to get ranked lender fits. Always compute before recommending a lender or rate - never estimate GDS/TDS/LTV by hand.",
    input_schema: {
      type: "object",
      properties: {
        clientName: { type: "string", description: "Client's name, for reference in output." },
        city: { type: "string", description: "Property city, e.g. 'Toronto' (used to flag double Land Transfer Tax)." },
        creditScore: { type: "number", description: "Borrower's credit score (e.g. 300-900 range)." },
        grossAnnualIncome: { type: "number", description: "Borrower's gross annual household income in CAD." },
        monthlyOtherDebtPayments: {
          type: "number",
          description: "Total monthly payments on other debts: car loans, credit cards, lines of credit, student loans, etc.",
        },
        employmentType: {
          type: "string",
          enum: ["salaried", "hourly", "self-employed", "commissioned", "other"],
          description: "Borrower's employment type.",
        },
        propertyValue: { type: "number", description: "Purchase price or appraised value of the property, in CAD." },
        downPayment: { type: "number", description: "Down payment amount in CAD." },
        contractRate: { type: "number", description: "Proposed annual mortgage contract/note rate, as a percent (e.g. 5.24)." },
        amortizationYears: { type: "number", description: "Amortization period in years (e.g. 25 or 30)." },
        propertyTaxMonthly: { type: "number", description: "Estimated monthly property tax in CAD." },
        heatingMonthly: { type: "number", description: "Estimated monthly heating cost in CAD (used in GDS)." },
        condoFeesMonthly: { type: "number", description: "Monthly condo/maintenance fees in CAD, if applicable (50% counted in GDS)." },
        isFirstTimeBuyer: { type: "boolean", description: "Whether the borrower is a first-time home buyer (affects max insured amortization)." },
        isNewBuild: { type: "boolean", description: "Whether the property is newly constructed (affects max insured amortization)." },
      },
      required: [
        "creditScore",
        "grossAnnualIncome",
        "monthlyOtherDebtPayments",
        "propertyValue",
        "downPayment",
        "contractRate",
        "amortizationYears",
        "propertyTaxMonthly",
        "heatingMonthly",
      ],
    },
  },
  {
    name: "match_residential_lenders",
    description:
      "Rank the configured residential lender panel (A-lender/bank, B-lender/alternative, private/MIC) against a client's profile. Call this AFTER analyze_residential_deal, passing the same input plus the computed LTV/GDS/TDS/insurability so eligibility and fit can be evaluated per lender.",
    input_schema: {
      type: "object",
      properties: {
        creditScore: { type: "number", description: "Borrower's credit score." },
        ltvPercent: { type: "number", description: "Loan-to-value percent from analyze_residential_deal." },
        requiresInsurance: { type: "boolean", description: "Whether the deal requires mortgage default insurance (LTV > 80%)." },
        isInsurable: { type: "boolean", description: "Whether the deal qualifies for mortgage default insurance under CMHC rules." },
        gdsPercent: { type: "number", description: "GDS ratio percent from analyze_residential_deal." },
        tdsPercent: { type: "number", description: "TDS ratio percent from analyze_residential_deal." },
      },
      required: ["creditScore", "ltvPercent", "requiresInsurance", "isInsurable", "gdsPercent", "tdsPercent"],
    },
  },
  {
    name: "analyze_commercial_deal",
    description:
      "Run full commercial mortgage underwriting math for a client's deal: net operating income (NOI), cap rate, loan-to-value, annual debt service, and debt service coverage ratio (DSCR), benchmarked against typical GTA ranges for the given asset type. Call this whenever you have enough commercial deal details to compute numbers, then use match_commercial_lenders with the result to get ranked lender fits.",
    input_schema: {
      type: "object",
      properties: {
        clientName: { type: "string", description: "Client's name, for reference in output." },
        city: { type: "string", description: "Property city/market, e.g. 'Mississauga'." },
        assetType: {
          type: "string",
          enum: ["multifamily", "industrial", "retail", "office", "mixed-use", "other"],
          description: "Commercial asset class.",
        },
        purchasePrice: { type: "number", description: "Purchase price or appraised value of the property, in CAD." },
        downPayment: { type: "number", description: "Down payment / equity contribution in CAD." },
        loanAmount: { type: "number", description: "Requested loan amount in CAD, if different from purchasePrice minus downPayment." },
        interestRate: { type: "number", description: "Proposed annual interest rate, as a percent (e.g. 5.75)." },
        amortizationYears: { type: "number", description: "Amortization period in years." },
        noiAnnual: { type: "number", description: "Annual net operating income in CAD, if known directly." },
        grossAnnualIncome: { type: "number", description: "Annual gross rental/operating income in CAD (used with operatingExpensesAnnual to derive NOI if noiAnnual is not provided)." },
        operatingExpensesAnnual: { type: "number", description: "Annual operating expenses in CAD, excluding debt service and capex (used to derive NOI if noiAnnual is not provided)." },
        borrowerCreditScore: { type: "number", description: "Guarantor/borrower personal credit score, if relevant." },
        borrowerNetWorth: { type: "number", description: "Guarantor/borrower net worth in CAD, if relevant." },
      },
      required: ["assetType", "purchasePrice", "downPayment", "interestRate", "amortizationYears"],
    },
  },
  {
    name: "match_commercial_lenders",
    description:
      "Rank the configured commercial lender panel (CMHC-insured multi-family, conventional bank/credit union, private/bridge) against a deal's computed metrics. Call this AFTER analyze_commercial_deal, passing the same asset type plus the computed LTV and DSCR.",
    input_schema: {
      type: "object",
      properties: {
        assetType: {
          type: "string",
          enum: ["multifamily", "industrial", "retail", "office", "mixed-use", "other"],
        },
        ltvPercent: { type: "number", description: "Loan-to-value percent from analyze_commercial_deal." },
        dscr: { type: "number", description: "Debt service coverage ratio from analyze_commercial_deal." },
      },
      required: ["assetType", "ltvPercent", "dscr"],
    },
  },
  {
    name: "list_lender_panel",
    description:
      "List the currently configured lender panel (residential, commercial, or both) with their eligibility criteria, so the broker can see exactly what's configured and how to update it.",
    input_schema: {
      type: "object",
      properties: {
        panel: {
          type: "string",
          enum: ["residential", "commercial", "both"],
          description: "Which lender panel to list.",
        },
      },
      required: ["panel"],
    },
  },
];

export function executeTool(name: string, input: Record<string, unknown>): string {
  switch (name) {
    case "analyze_residential_deal": {
      const result = analyzeResidentialDeal(input as unknown as ResidentialDealInput);
      return JSON.stringify(result, null, 2);
    }
    case "match_residential_lenders": {
      const partialAnalysis = input as {
        creditScore: number;
        ltvPercent: number;
        requiresInsurance: boolean;
        isInsurable: boolean;
        gdsPercent: number;
        tdsPercent: number;
      };
      const matches = matchResidentialLenders(
        {
          ltvPercent: partialAnalysis.ltvPercent,
          requiresInsurance: partialAnalysis.requiresInsurance,
          isInsurable: partialAnalysis.isInsurable,
          gdsPercent: partialAnalysis.gdsPercent,
          tdsPercent: partialAnalysis.tdsPercent,
        } as unknown as Parameters<typeof matchResidentialLenders>[0],
        partialAnalysis.creditScore,
      );
      return JSON.stringify(matches, null, 2);
    }
    case "analyze_commercial_deal": {
      const result = analyzeCommercialDeal(input as unknown as CommercialDealInput);
      return JSON.stringify(result, null, 2);
    }
    case "match_commercial_lenders": {
      const partial = input as { assetType: CommercialDealInput["assetType"]; ltvPercent: number; dscr: number };
      const matches = matchCommercialLenders({
        assetType: partial.assetType,
        ltvPercent: partial.ltvPercent,
        dscr: partial.dscr,
      } as unknown as Parameters<typeof matchCommercialLenders>[0]);
      return JSON.stringify(matches, null, 2);
    }
    case "list_lender_panel": {
      const panel = (input as { panel: "residential" | "commercial" | "both" }).panel;
      const out: Record<string, unknown> = {};
      if (panel === "residential" || panel === "both") out.residential = RESIDENTIAL_LENDERS;
      if (panel === "commercial" || panel === "both") out.commercial = COMMERCIAL_LENDERS;
      return JSON.stringify(out, null, 2);
    }
    default:
      throw new Error(`Unknown tool: ${name}`);
  }
}
