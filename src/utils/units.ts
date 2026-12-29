/**
 * Converts produce quantity in kg, quintal (100 kg), or crate (25 kg) to kilograms.
 */
export function convertQuantityToKg(quantity: number, unit: string): number {
  const safeQty = Number.isFinite(quantity) && quantity > 0 ? quantity : 0;
  const normalized = unit.toLowerCase();
  if (normalized === 'quintal') return safeQty * 100;
  if (normalized === 'crate') return safeQty * 25;
  return safeQty;
}

/**
 * Calculates total deal value in INR from quantity, unit, and rate per kg.
 */
export function calculateDealAmount(quantity: number, unit: string, ratePerKg: number): number {
  const safeRate = Number.isFinite(ratePerKg) && ratePerKg > 0 ? ratePerKg : 0;
  return Math.round(convertQuantityToKg(quantity, unit) * safeRate);
}

/**
 * Finds the best matching MandiRate for a commodity name and optional preferred mandi yard.
 */
export function findMatchingMandiRate<T extends { vegetableName: string; mandiName: string }>(
  rates: T[],
  commodityName: string,
  preferredMandi?: string
): T | undefined {
  if (!rates || rates.length === 0) return undefined;
  const keyword = commodityName.split(' ')[0].toLowerCase();
  const vegMatches = rates.filter((r) => r.vegetableName.toLowerCase().includes(keyword));
  if (vegMatches.length === 0) return undefined;

  if (preferredMandi) {
    const mandiKeyword = preferredMandi.split(/[ /]/)[0].toLowerCase();
    const yardMatch = vegMatches.find((r) => r.mandiName.toLowerCase().includes(mandiKeyword));
    if (yardMatch) return yardMatch;
  }

  return vegMatches[0];
}
