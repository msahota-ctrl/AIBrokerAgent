// Commercial mortgage underwriting standards for Ontario / GTA commercial real estate,
// as of mid-2026. Cap rates compress and expand with the rate cycle — treat these as a
// starting reference band to sanity-check a deal, not a live market feed. Re-verify
// against current CBRE/Colliers/CMHC market reports before relying on this for a live file.

import type { CommercialAssetType } from "../types.js";

export const GTA_CAP_RATE_RANGES: Record<CommercialAssetType, [number, number]> = {
  multifamily: [3.5, 4.5],
  industrial: [4.0, 5.5],
  retail: [5.5, 7.0],
  office: [9.0, 12.0],
  "mixed-use": [5.0, 7.0],
  other: [6.5, 8.5], // secondary-market / unclassified assets
};

export const DSCR_MINIMUMS: Record<CommercialAssetType, number> = {
  multifamily: 1.25,
  industrial: 1.3,
  retail: 1.3,
  office: 1.4,
  "mixed-use": 1.3,
  other: 1.35,
};

export const CONVENTIONAL_MAX_LTV_PERCENT = 75;
export const CONVENTIONAL_MIN_LTV_PERCENT_FLOOR = 65; // i.e. 25-35% down is typical

export const CMHC_MLI_SELECT = {
  // CMHC-insured multi-family program (MLI Select)
  maxLtvPercent: 95,
  maxAmortizationYears: 50,
  assetTypeEligible: "multifamily" as CommercialAssetType,
};
