import { linearForecast, predictScreening } from './prediction';

describe('trend prediction utilities', () => {
  it('projects a linear trend and target year', () => {
    const forecast = linearForecast([
      { year: '2022', value: 2 },
      { year: '2023', value: 3 },
      { year: '2024', value: 4 },
    ], 2);

    expect(forecast.targetYear).toBe(2026);
    expect(forecast.value).toBeCloseTo(6);
    expect(forecast.trend).toBeCloseTo(1);
  });

  it('uses the same weighted screening transforms for projected values', () => {
    const indicator = {
      key: 'gdpGrowth',
      name: 'GDP growth',
      unit: '%',
      decimals: 1,
      weight: 0.19,
      latest: { year: '2024', value: 2 },
      observations: [
        { year: '2022', value: 2 },
        { year: '2023', value: 2 },
        { year: '2024', value: 2 },
      ],
      risk: (value) => Math.max(0, Math.min(10, (2 - value) * 1.5)),
    };

    const forecast = predictScreening([indicator], 1);
    expect(forecast.score).toBe(0);
    expect(forecast.coverage).toBe(1);
    expect(forecast.projections[0].targetYear).toBe(2025);
  });

  it('returns no prediction when trend input is unavailable', () => {
    expect(predictScreening([], 1)).toEqual({
      score: null,
      projections: [],
      coverage: 0,
    });
  });
});
