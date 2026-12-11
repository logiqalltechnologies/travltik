export function getNumericExpertId(id: string | number): number {
  const clean = String(id ?? '').replace(/^(?:db_|expert_)/i, '').trim();
  const num = parseInt(clean, 10);
  return Number.isInteger(num) && num > 0 ? num : 0;
}

/**
 * Computes progressive recommendation percentage as travellers recommend a provider.
 * Starts at 0% when there are 0 recommendations and increases with each recommendation
 * (e.g. 1 rec -> 67%, 2 -> 80%, 3 -> 86%, 5 -> 91%, 10 -> 95%, 20 -> 98%).
 */
export function computeRecommendationPercent(
  recommendCount: number,
  lowRatingCount = 0
): number {
  const recs = Math.max(0, Number(recommendCount) || 0);
  const negatives = Math.max(0, Number(lowRatingCount) || 0);
  if (recs <= 0) return 0;
  return Math.min(99, Math.round((recs / (recs + negatives + 0.5)) * 100));
}
