import { aggregateFxHistory, fetchFxHistory, fetchFxLatest } from './fxHistory';

describe('fetchFxHistory', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('requests one year of public USD reference history and sorts observations', async () => {
    const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => [
        { date: '2026-11-27', base: 'USD', quote: 'EUR', rate: 0.92 },
        { date: '2026-11-27', base: 'USD', quote: 'GBP', rate: 0.76 },
        { date: '2026-11-27', base: 'USD', quote: 'JPY', rate: 159 },
        { date: '2026-11-27', base: 'USD', quote: 'CHF', rate: 0.83 },
        { date: '2026-11-27', base: 'USD', quote: 'CNY', rate: 6.65 },
        { date: '2026-11-26', base: 'USD', quote: 'EUR', rate: 0.91 },
        { date: '2026-11-26', base: 'USD', quote: 'GBP', rate: 0.75 },
        { date: '2026-11-26', base: 'USD', quote: 'JPY', rate: 158 },
        { date: '2026-11-26', base: 'USD', quote: 'CHF', rate: 0.82 },
        { date: '2026-11-26', base: 'USD', quote: 'CNY', rate: 6.64 },
      ],
    });
    const signal = new AbortController().signal;

    await expect(fetchFxHistory(signal, new Date('2026-11-27T14:00:00Z'))).resolves.toEqual([
      {
        date: '2026-11-26',
        rates: { EUR: 0.91, GBP: 0.75, JPY: 158, CHF: 0.82, CNY: 6.64 },
      },
      {
        date: '2026-11-27',
        rates: { EUR: 0.92, GBP: 0.76, JPY: 159, CHF: 0.83, CNY: 6.65 },
      },
    ]);

    expect(fetchMock).toHaveBeenCalledWith(
      'https://api.frankfurter.dev/v2/rates?base=USD&quotes=EUR,GBP,JPY,CHF,CNY&from=2025-11-27&to=2026-11-27',
      { signal },
    );
  });

  it('surfaces failed responses and invalid payloads', async () => {
    jest.spyOn(global, 'fetch')
      .mockResolvedValueOnce({ ok: false, status: 503 })
      .mockResolvedValueOnce({ ok: false, status: 404 });
    await expect(fetchFxHistory(undefined, new Date('2026-11-27T00:00:00Z')))
      .rejects.toThrow('FX history request failed (404)');

    jest.spyOn(global, 'fetch')
      .mockResolvedValueOnce({ ok: true, json: async () => ({ rates: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ rates: [] }) });
    await expect(fetchFxHistory(undefined, new Date('2026-11-27T00:00:00Z')))
      .rejects.toThrow('FX history response was invalid');
  });

  it('falls back to the legacy response when the v2 history endpoint fails', async () => {
    const fetchMock = jest.spyOn(global, 'fetch')
      .mockResolvedValueOnce({ ok: false, status: 404 })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          base: 'USD',
          rates: { '2026-11-27': { EUR: 0.92, GBP: 0.76 } },
        }),
      });

    await expect(fetchFxHistory(undefined, new Date('2026-11-27T00:00:00Z'))).resolves.toEqual([
      {
        date: '2026-11-27',
        rates: { EUR: 0.92, GBP: 0.76, JPY: null, CHF: null, CNY: null },
      },
    ]);
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      'https://api.frankfurter.dev/v1/2025-11-27..2026-11-27?from=USD&to=EUR,GBP,JPY,CHF,CNY',
      { signal: undefined },
    );
  });
});

describe('fetchFxLatest', () => {
  it('converts v2 quote rows into a complete latest snapshot', async () => {
    const quotes = ['EUR', 'GBP', 'JPY', 'CHF', 'CAD', 'AUD', 'CNY', 'INR', 'BRL', 'ZAR'];
    jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => quotes.map((quote, index) => ({
        date: '2026-11-27',
        base: 'USD',
        quote,
        rate: index + 1,
      })),
    });

    await expect(fetchFxLatest()).resolves.toEqual({
      date: '2026-11-27',
      base: 'USD',
      rates: Object.fromEntries(quotes.map((quote, index) => [quote, index + 1])),
    });
  });

  it('reports an incomplete latest snapshot instead of fabricating rates', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => [{ date: '2026-11-27', base: 'USD', quote: 'EUR', rate: 0.9 }],
    });
    await expect(fetchFxLatest()).rejects.toThrow('FX reference response was incomplete');
  });

  it('falls back to the legacy response when the v2 latest endpoint fails', async () => {
    const quotes = ['EUR', 'GBP', 'JPY', 'CHF', 'CAD', 'AUD', 'CNY', 'INR', 'BRL', 'ZAR'];
    const fetchMock = jest.spyOn(global, 'fetch')
      .mockResolvedValueOnce({ ok: false, status: 404 })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          base: 'USD',
          date: '2026-11-27',
          rates: Object.fromEntries(quotes.map((quote, index) => [quote, index + 1])),
        }),
      });

    await expect(fetchFxLatest()).resolves.toEqual({
      date: '2026-11-27',
      base: 'USD',
      rates: Object.fromEntries(quotes.map((quote, index) => [quote, index + 1])),
    });
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      'https://api.frankfurter.dev/v1/latest?from=USD&to=EUR,GBP,JPY,CHF,CAD,AUD,CNY,INR,BRL,ZAR',
      { signal: undefined },
    );
  });
});

describe('aggregateFxHistory', () => {
  const observations = [
    { date: '2026-10-30', rates: { EUR: 0.9 } },
    { date: '2026-11-20', rates: { EUR: 0.91 } },
    { date: '2026-11-23', rates: { EUR: 0.92 } },
    { date: '2026-11-27', rates: { EUR: 0.93 } },
  ];

  it('keeps observed daily rates and uses the last available rate in each week or month', () => {
    expect(aggregateFxHistory(observations, 'daily')).toHaveLength(4);
    expect(aggregateFxHistory(observations, 'weekly')).toEqual([
      { date: '2026-10-30', rates: { EUR: 0.9 }, period: '2026-10-26' },
      { date: '2026-11-20', rates: { EUR: 0.91 }, period: '2026-11-16' },
      { date: '2026-11-27', rates: { EUR: 0.93 }, period: '2026-11-23' },
    ]);
    expect(aggregateFxHistory(observations, 'monthly')).toEqual([
      { date: '2026-10-30', rates: { EUR: 0.9 }, period: '2026-10' },
      { date: '2026-11-27', rates: { EUR: 0.93 }, period: '2026-11' },
    ]);
  });

  it('does not fabricate observations for unsupported intraday horizons', () => {
    expect(aggregateFxHistory(observations, 'hourly')).toEqual([]);
    expect(aggregateFxHistory(observations, 'per-minute')).toEqual([]);
  });
});
