const FX_API_BASE = 'https://api.frankfurter.dev/v2/rates';

export const FX_HISTORY_CURRENCIES = ['EUR', 'GBP', 'JPY', 'CHF', 'CNY'];
export const FX_LATEST_CURRENCIES = ['EUR', 'GBP', 'JPY', 'CHF', 'CAD', 'AUD', 'CNY', 'INR', 'BRL', 'ZAR'];

async function fetchRows(url, signal, requestName) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`${requestName} request failed (${response.status})`);
  const payload = await response.json();
  if (!Array.isArray(payload)) throw new Error(`${requestName} response was invalid`);
  return payload;
}

export async function fetchFxLatest(signal) {
  const quotes = FX_LATEST_CURRENCIES.join(',');
  const rows = await fetchRows(`${FX_API_BASE}?base=USD&quotes=${quotes}`, signal, 'FX reference');
  const latestDate = rows.reduce(
    (date, point) => (
      point?.base === 'USD' &&
      typeof point.date === 'string' &&
      /^\d{4}-\d{2}-\d{2}$/.test(point.date) &&
      point.date > date
        ? point.date
        : date
    ),
    '',
  );
  const rates = Object.fromEntries(rows
    .filter((point) => point?.date === latestDate && point.base === 'USD')
    .map((point) => [point.quote, point.rate]));
  const date = latestDate;
  if (!date || FX_LATEST_CURRENCIES.some((currency) => !Number.isFinite(rates[currency]))) {
    throw new Error('FX reference response was incomplete');
  }
  return { date, base: 'USD', rates };
}

function toISODate(date) {
  return date.toISOString().slice(0, 10);
}

function getHistoryUrl(now) {
  const endDate = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  const startDate = new Date(endDate);
  startDate.setUTCDate(startDate.getUTCDate() - 365);
  const symbols = FX_HISTORY_CURRENCIES.join(',');
  return `${FX_API_BASE}?base=USD&quotes=${symbols}&from=${toISODate(startDate)}&to=${toISODate(endDate)}`;
}

export async function fetchFxHistory(signal, now = new Date()) {
  const rows = await fetchRows(getHistoryUrl(now), signal, 'FX history');
  return rowsToHistory(rows);
}

function rowsToHistory(rows) {
  const ratesByDate = new Map();
  rows.forEach((point) => {
    if (
      !point ||
      typeof point.date !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(point.date) ||
      point.base !== 'USD' ||
      !FX_HISTORY_CURRENCIES.includes(point.quote)
    ) return;
    const rates = ratesByDate.get(point.date) || {};
    rates[point.quote] = Number.isFinite(point.rate) ? point.rate : null;
    ratesByDate.set(point.date, rates);
  });
  return [...ratesByDate.entries()]
    .map(([date, rates]) => ({
      date,
      rates: Object.fromEntries(FX_HISTORY_CURRENCIES.map((currency) => [currency, rates[currency] ?? null])),
    }))
    .sort((left, right) => left.date.localeCompare(right.date));
}

function getPeriodKey(date, horizon) {
  if (horizon === 'monthly') return date.slice(0, 7);
  if (horizon === 'weekly') {
    const weekStart = new Date(`${date}T00:00:00.000Z`);
    const daysSinceMonday = (weekStart.getUTCDay() + 6) % 7;
    weekStart.setUTCDate(weekStart.getUTCDate() - daysSinceMonday);
    return toISODate(weekStart);
  }
  return date;
}

export function aggregateFxHistory(observations, horizon) {
  if (!['daily', 'weekly', 'monthly'].includes(horizon)) return [];

  const periods = new Map();
  observations.forEach((observation) => {
    const key = getPeriodKey(observation.date, horizon);
    periods.set(key, { ...observation, period: key });
  });
  return [...periods.values()];
}
