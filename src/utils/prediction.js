export function linearForecast(observations, yearsAhead = 1) {
  if (!Array.isArray(observations)) return null;

  const points = observations
    .map((point) => ({
      year: Number(point.year),
      value: Number(point.value),
    }))
    .filter((point) => Number.isFinite(point.year) && Number.isFinite(point.value))
    .sort((left, right) => left.year - right.year)
    .slice(-10);

  if (!points.length) return null;

  const latest = points[points.length - 1];
  if (points.length === 1) {
    return {
      value: latest.value,
      targetYear: latest.year + yearsAhead,
      trend: 0,
      rSquared: 0,
      method: 'latest-observation',
    };
  }

  const meanYear = points.reduce((sum, point) => sum + point.year, 0) / points.length;
  const meanValue = points.reduce((sum, point) => sum + point.value, 0) / points.length;
  const variance = points.reduce((sum, point) => sum + ((point.year - meanYear) ** 2), 0);
  if (!variance) {
    return null;
  }

  const trend = points.reduce(
    (sum, point) => sum + (point.year - meanYear) * (point.value - meanValue),
    0,
  ) / variance;
  const intercept = meanValue - trend * meanYear;

  const totalVariation = points.reduce((sum, point) => sum + ((point.value - meanValue) ** 2), 0);
  const residualVariation = points.reduce((sum, point) => {
    const estimate = intercept + trend * point.year;
    return sum + ((point.value - estimate) ** 2);
  }, 0);
  const rSquared = totalVariation === 0 ? 1 : Math.max(0, 1 - residualVariation / totalVariation);

  return {
    value: intercept + trend * (latest.year + yearsAhead),
    targetYear: latest.year + yearsAhead,
    trend,
    rSquared,
    method: 'linear-trend',
  };
}

export function predictScreening(indicators, yearsAhead = 1) {
  if (!Array.isArray(indicators)) {
    return { score: null, projections: [], coverage: 0 };
  }

  const projections = indicators
    .filter((indicator) => indicator.risk && indicator.weight && indicator.observations?.length)
    .map((indicator) => {
      const forecast = linearForecast(indicator.observations, yearsAhead);
      if (!forecast) return null;
      return {
        key: indicator.key,
        name: indicator.name,
        unit: indicator.unit,
        decimals: indicator.decimals,
        weight: indicator.weight,
        latestValue: indicator.latest?.value ?? null,
        latestYear: indicator.latest?.year ?? null,
        projectedValue: forecast.value,
        targetYear: forecast.targetYear,
        trend: forecast.trend,
        rSquared: forecast.rSquared,
        method: forecast.method,
        riskValue: indicator.risk(forecast.value),
      };
    })
    .filter(Boolean);

  const availableWeight = projections.reduce((sum, projection) => sum + projection.weight, 0);
  if (!availableWeight) {
    return { score: null, projections: [], coverage: 0 };
  }

  const score = projections.reduce(
    (sum, projection) => sum + projection.riskValue * projection.weight,
    0,
  ) / availableWeight;

  return {
    score,
    projections: projections.sort((left, right) => right.riskValue - left.riskValue),
    coverage: projections.length,
  };
}
