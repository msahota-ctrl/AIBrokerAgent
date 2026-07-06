import type {
  CommercialAnalysis,
  LenderCommercial,
  LenderMatchResult,
  LenderResidential,
  ResidentialAnalysis,
} from "../types.js";
import { RESIDENTIAL_LENDERS } from "../data/residentialLenders.js";
import { COMMERCIAL_LENDERS } from "../data/commercialLenders.js";

export function matchResidentialLenders(
  analysis: ResidentialAnalysis,
  creditScore: number,
): LenderMatchResult<LenderResidential>[] {
  const results = RESIDENTIAL_LENDERS.map((lender) => {
    const reasons: string[] = [];
    let eligible = true;

    if (lender.criteria.minCreditScore !== null && creditScore < lender.criteria.minCreditScore) {
      eligible = false;
      reasons.push(`Credit score ${creditScore} is below this lender's minimum of ${lender.criteria.minCreditScore}.`);
    }

    if (analysis.requiresInsurance) {
      if (lender.criteria.maxLtvInsuredPercent === null) {
        eligible = false;
        reasons.push("This lender does not offer insured (high-ratio) mortgages.");
      } else if (analysis.ltvPercent > lender.criteria.maxLtvInsuredPercent) {
        eligible = false;
        reasons.push(
          `LTV of ${analysis.ltvPercent.toFixed(1)}% exceeds this lender's insured maximum of ${lender.criteria.maxLtvInsuredPercent}%.`,
        );
      }
      if (!analysis.isInsurable) {
        eligible = false;
        reasons.push("Deal is not insurable under CMHC rules; this lender requires insurability for high-ratio LTV.");
      }
    } else if (analysis.ltvPercent > lender.criteria.maxLtvUninsuredPercent) {
      eligible = false;
      reasons.push(
        `LTV of ${analysis.ltvPercent.toFixed(1)}% exceeds this lender's conventional maximum of ${lender.criteria.maxLtvUninsuredPercent}%.`,
      );
    }

    if (analysis.gdsPercent > lender.criteria.maxGdsPercent) {
      eligible = false;
      reasons.push(
        `GDS of ${analysis.gdsPercent.toFixed(1)}% exceeds this lender's maximum of ${lender.criteria.maxGdsPercent}%.`,
      );
    }
    if (analysis.tdsPercent > lender.criteria.maxTdsPercent) {
      eligible = false;
      reasons.push(
        `TDS of ${analysis.tdsPercent.toFixed(1)}% exceeds this lender's maximum of ${lender.criteria.maxTdsPercent}%.`,
      );
    }

    if (eligible) {
      reasons.push("Meets credit, LTV, and affordability (GDS/TDS) requirements.");
    }

    // Fit score: prefer A-lenders first when eligible (lowest cost to client), then B, then Private.
    const categoryRank = { "A-Lender (Bank/Monoline)": 3, "B-Lender (Alternative)": 2, "Private/MIC": 1 }[
      lender.category
    ];
    const fitScore = eligible ? categoryRank * 100 : 0;

    return { lender, eligible, reasons, fitScore };
  });

  return results.sort((a, b) => b.fitScore - a.fitScore);
}

export function matchCommercialLenders(analysis: CommercialAnalysis): LenderMatchResult<LenderCommercial>[] {
  const results = COMMERCIAL_LENDERS.map((lender) => {
    const reasons: string[] = [];
    let eligible = true;

    const assetTypeOk = lender.criteria.assetTypes === "any" || lender.criteria.assetTypes.includes(analysis.assetType);
    if (!assetTypeOk) {
      eligible = false;
      reasons.push(`This lender does not finance ${analysis.assetType} assets.`);
    }

    if (analysis.ltvPercent > lender.criteria.maxLtvPercent) {
      eligible = false;
      reasons.push(
        `LTV of ${analysis.ltvPercent.toFixed(1)}% exceeds this lender's maximum of ${lender.criteria.maxLtvPercent}%.`,
      );
    }

    if (analysis.dscr < lender.criteria.minDscr) {
      eligible = false;
      reasons.push(
        `DSCR of ${analysis.dscr.toFixed(2)}x is below this lender's minimum of ${lender.criteria.minDscr.toFixed(2)}x.`,
      );
    }

    if (eligible) {
      reasons.push("Meets asset type, leverage (LTV), and debt service coverage (DSCR) requirements.");
    }

    const categoryRank = {
      "CMHC-Insured Multi-Family": 3,
      "Conventional Bank/Credit Union": 2,
      "Private/Bridge": 1,
    }[lender.category];
    const fitScore = eligible ? categoryRank * 100 : 0;

    return { lender, eligible, reasons, fitScore };
  });

  return results.sort((a, b) => b.fitScore - a.fitScore);
}
