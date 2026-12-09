export const COST_REASONS = {
  MISSING_USAGE: 'missing_usage',
  INCOMPLETE_USAGE: 'incomplete_usage',
  UNKNOWN_PRICING: 'unknown_pricing',
  INVALID_USAGE: 'invalid_usage'
};

const isNonNegativeInteger = value => Number.isInteger(value) && value >= 0;

export function normalizeUsage(usage) {
  if (!usage) return null;
  const inputTokens = usage.inputTokens ?? usage.input_tokens;
  const cachedInputTokens = usage.cachedInputTokens
    ?? usage.input_tokens_details?.cached_tokens
    ?? usage.inputTokensDetails?.cachedTokens
    ?? 0;
  const cacheWriteInputTokens = usage.cacheWriteInputTokens
    ?? usage.input_tokens_details?.cache_write_tokens
    ?? usage.inputTokensDetails?.cacheWriteTokens;
  const cacheWrite30mTokens = usage.cacheWrite30mTokens
    ?? usage.input_tokens_details?.cache_write_tokens_details?.ttl_30m_tokens;
  const cacheWrite12hTokens = usage.cacheWrite12hTokens
    ?? usage.input_tokens_details?.cache_write_tokens_details?.ttl_12h_tokens;
  const outputTokens = usage.outputTokens ?? usage.output_tokens;
  const reasoningTokens = usage.reasoningTokens
    ?? usage.output_tokens_details?.reasoning_tokens
    ?? usage.outputTokensDetails?.reasoningTokens;
  const totalTokens = usage.totalTokens ?? usage.total_tokens;

  if (![inputTokens, cachedInputTokens, outputTokens].every(isNonNegativeInteger)) return null;
  if (cachedInputTokens > inputTokens) return null;
  if (cacheWriteInputTokens !== undefined && !isNonNegativeInteger(cacheWriteInputTokens)) return null;
  if (cacheWrite30mTokens !== undefined && !isNonNegativeInteger(cacheWrite30mTokens)) return null;
  if (cacheWrite12hTokens !== undefined && !isNonNegativeInteger(cacheWrite12hTokens)) return null;
  const detailedCacheWrites = cacheWrite30mTokens !== undefined || cacheWrite12hTokens !== undefined;
  const detailedCacheWriteTotal = (cacheWrite30mTokens || 0) + (cacheWrite12hTokens || 0);
  if (detailedCacheWrites && cacheWriteInputTokens !== undefined && detailedCacheWriteTotal !== cacheWriteInputTokens) return null;
  if (reasoningTokens !== undefined && !isNonNegativeInteger(reasoningTokens)) return null;
  if (totalTokens !== undefined && !isNonNegativeInteger(totalTokens)) return null;
  const effectiveCacheWriteTokens = detailedCacheWrites ? detailedCacheWriteTotal : cacheWriteInputTokens;
  if (effectiveCacheWriteTokens !== undefined && cachedInputTokens + effectiveCacheWriteTokens > inputTokens) return null;
  if (reasoningTokens !== undefined && reasoningTokens > outputTokens) return null;
  if (totalTokens !== undefined && totalTokens !== inputTokens + outputTokens) return null;
  return {
    inputTokens,
    cachedInputTokens,
    outputTokens,
    ...(cacheWriteInputTokens !== undefined ? { cacheWriteInputTokens } : {}),
    ...(cacheWrite30mTokens !== undefined ? { cacheWrite30mTokens } : {}),
    ...(cacheWrite12hTokens !== undefined ? { cacheWrite12hTokens } : {}),
    ...(reasoningTokens !== undefined ? { reasoningTokens } : {}),
    ...(totalTokens !== undefined ? { totalTokens } : {})
  };
}

export function calculateRunCost(usageInput, rateSnapshot, usdPlnRate = null) {
  if (!usageInput) return { cost: null, reason: COST_REASONS.MISSING_USAGE };
  const usage = normalizeUsage(usageInput);
  if (!usage) return { cost: null, reason: COST_REASONS.INVALID_USAGE };
  if (!rateSnapshot) return { cost: null, reason: COST_REASONS.UNKNOWN_PRICING };

  const rates = rateSnapshot.longContextRates
    && usage.inputTokens > rateSnapshot.longContextThresholdInputTokens
    ? rateSnapshot.longContextRates
    : rateSnapshot;
  const { inputUsdPerMillion, cachedInputUsdPerMillion, outputUsdPerMillion } = rates;
  if (![inputUsdPerMillion, cachedInputUsdPerMillion, outputUsdPerMillion]
    .every(value => Number.isFinite(value) && value >= 0)) {
    return { cost: null, reason: COST_REASONS.UNKNOWN_PRICING };
  }

  const hasDetailedCacheWrites = usage.cacheWrite30mTokens !== undefined || usage.cacheWrite12hTokens !== undefined;
  if (rates.cacheWriteInputUsdPerMillion !== undefined
    && usage.cacheWriteInputTokens === undefined && !hasDetailedCacheWrites) {
    return { cost: null, reason: COST_REASONS.INCOMPLETE_USAGE };
  }
  if (usage.cacheWriteInputTokens > 0 && !hasDetailedCacheWrites) {
    return { cost: null, reason: COST_REASONS.INCOMPLETE_USAGE };
  }
  const cacheWriteInputTokens = hasDetailedCacheWrites
    ? (usage.cacheWrite30mTokens || 0) + (usage.cacheWrite12hTokens || 0)
    : (usage.cacheWriteInputTokens || 0);
  const rate30m = rates.cacheWriteInputUsdPerMillion;
  const rate12h = rates.cacheWriteInputUsdPerMillion12h;
  if ((usage.cacheWrite30mTokens || 0) > 0
    && (!Number.isFinite(rate30m) || rate30m < 0)) {
    return { cost: null, reason: COST_REASONS.UNKNOWN_PRICING };
  }
  if ((usage.cacheWrite12hTokens || 0) > 0
    && (!Number.isFinite(rate12h) || rate12h < 0)) {
    return { cost: null, reason: COST_REASONS.UNKNOWN_PRICING };
  }
  const nonCachedInputTokens = usage.inputTokens - usage.cachedInputTokens - cacheWriteInputTokens;
  const usd = nonCachedInputTokens / 1_000_000 * inputUsdPerMillion
    + usage.cachedInputTokens / 1_000_000 * cachedInputUsdPerMillion
    + (usage.cacheWrite30mTokens || (hasDetailedCacheWrites ? 0 : cacheWriteInputTokens)) / 1_000_000 * (rate30m || 0)
    + (usage.cacheWrite12hTokens || 0) / 1_000_000 * (rate12h || 0)
    + usage.outputTokens / 1_000_000 * outputUsdPerMillion;
  const validRate = Number.isFinite(usdPlnRate) && usdPlnRate > 0 ? usdPlnRate : null;

  return {
    cost: {
      usd,
      pln: validRate ? usd * validRate : null,
      usdPlnRate: validRate
    },
    reason: null
  };
}

export function calculateArticleCost(runs = []) {
  const uniqueRuns = [];
  const seen = new Set();
  for (const run of runs) {
    if (!run?.runId || seen.has(run.runId)) continue;
    seen.add(run.runId);
    uniqueRuns.push(run);
  }

  if (!uniqueRuns.length) return { cost: null, missingRuns: 0, duplicateRuns: runs.length };
  const missingRuns = uniqueRuns.filter(run => !run.cost).length;
  if (missingRuns) {
    return { cost: null, missingRuns, duplicateRuns: runs.length - uniqueRuns.length };
  }

  const usd = uniqueRuns.reduce((sum, run) => sum + run.cost.usd, 0);
  const hasPln = uniqueRuns.every(run => Number.isFinite(run.cost.pln));
  return {
    cost: {
      usd,
      pln: hasPln ? uniqueRuns.reduce((sum, run) => sum + run.cost.pln, 0) : null
    },
    missingRuns: 0,
    duplicateRuns: runs.length - uniqueRuns.length
  };
}

export function formatCost(value, currency) {
  if (!Number.isFinite(value)) return 'Brak danych';
  const digits = Math.abs(value) > 0 && Math.abs(value) < 0.01 ? 4 : 2;
  return new Intl.NumberFormat('pl-PL', {
    style: 'currency', currency, minimumFractionDigits: digits, maximumFractionDigits: digits
  }).format(value);
}
