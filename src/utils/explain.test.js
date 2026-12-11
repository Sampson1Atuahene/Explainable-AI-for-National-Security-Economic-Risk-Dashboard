import { explainIndex, getBand } from './explain';

const inputs = [
  { name: 'Public debt', score: 8, weight: 0.15, valueLabel: '96.0% GDP', year: 2024 },
  { name: 'Inflation', score: 3, weight: 0.16, valueLabel: '3.0%', year: 2024 },
  { name: 'GDP growth', score: 0, weight: 0.19, valueLabel: '2.8%', year: 2024 },
];

test('bands follow the dashboard thresholds', () => {
  expect(getBand(2)).toBe('low');
  expect(getBand(4)).toBe('moderate');
  expect(getBand(7)).toBe('high');
});

test('index equals the weight-renormalized average and contributions add up', () => {
  const result = explainIndex(inputs);
  const expected = (8 * 0.15 + 3 * 0.16 + 0 * 0.19) / 0.5;
  expect(result.score).toBeCloseTo(expected, 10);
  const total = result.drivers.reduce((sum, driver) => sum + driver.contribution, 0);
  expect(total).toBeCloseTo(result.score, 10);
  const shares = result.drivers.reduce((sum, driver) => sum + driver.share, 0);
  expect(shares).toBeCloseTo(100, 8);
});

test('drivers are ordered by contribution, with leave-one-out changes', () => {
  const { drivers, score } = explainIndex(inputs);
  expect(drivers.map((driver) => driver.name)).toEqual(['Public debt', 'Inflation', 'GDP growth']);
  const debt = drivers[0];
  expect(debt.withoutScore).toBeCloseTo((3 * 0.16) / 0.35, 10);
  expect(debt.leaveOneOutChange).toBeLessThan(0);
  const growth = drivers[2];
  expect(growth.withoutScore).toBeGreaterThan(score);
  expect(growth.note).toMatch(/raise the index/);
});

test('summary names the largest driver and the input holding the index down', () => {
  const { summary } = explainIndex(inputs);
  expect(summary).toMatch(/Public debt is the largest driver/);
  expect(summary).toMatch(/GDP growth is currently holding the index down/);
});

test('handles missing or empty data', () => {
  expect(explainIndex([]).score).toBeNull();
  expect(explainIndex([{ name: 'X', score: NaN, weight: 0.2 }]).drivers).toEqual([]);
  const single = explainIndex([{ name: 'Only', score: 5, weight: 0.1 }]);
  expect(single.score).toBe(5);
  expect(single.drivers[0].withoutScore).toBeNull();
});

test('a change that disappears at one decimal is described as barely moving', () => {
  const { drivers } = explainIndex([
    { name: 'A', score: 5, weight: 0.5 },
    { name: 'B', score: 5.02, weight: 0.5 },
  ]);
  expect(drivers[0].note).toMatch(/barely move the index \(it stays at 5\.0\)/);
});
