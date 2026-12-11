import { toSearchQuery, trimExtract, wikiSummary } from './wikipedia';

const reply = (body, ok = true, status = 200) => Promise.resolve({ ok, status, json: () => Promise.resolve(body) });

describe('Wikipedia fallback', () => {
  test('turns questions into search phrases', () => {
    expect(toSearchQuery('What is the FDIC?')).toBe('FDIC');
    expect(toSearchQuery('WHO IS JEROME POWELL')).toBe('JEROME POWELL');
    expect(toSearchQuery('Can you tell me about the 2008 financial crisis?')).toBe('2008 financial crisis');
    expect(toSearchQuery('What does quantitative easing mean?')).toBe('quantitative easing');
    expect(toSearchQuery('inflation')).toBe('inflation');
  });

  test('keeps summaries short and ends on a sentence', () => {
    const long = `${'The first sentence is here and it is long enough. '.repeat(20)}`;
    const out = trimExtract(long, 300);
    expect(out.length).toBeLessThanOrEqual(300);
    expect(out.endsWith('.')).toBe(true);
    expect(trimExtract('Short.')).toBe('Short.');
  });

  test('skips disambiguation pages and returns the first real article', async () => {
    const calls = [];
    const fetchImpl = (url) => {
      calls.push(url);
      if (url.includes('api.php')) return reply({ query: { search: [{ title: 'FDIC (disambiguation)' }, { title: 'Federal Deposit Insurance Corporation' }] } });
      if (url.includes('disambiguation')) return reply({ type: 'disambiguation', extract: 'FDIC may refer to:' });
      return reply({ type: 'standard', title: 'Federal Deposit Insurance Corporation', extract: 'The FDIC is a U.S. government corporation.', content_urls: { desktop: { page: 'https://en.wikipedia.org/wiki/Federal_Deposit_Insurance_Corporation' } } });
    };
    const out = await wikiSummary('What is the FDIC?', fetchImpl);
    expect(out.title).toBe('Federal Deposit Insurance Corporation');
    expect(out.url).toMatch(/^https:\/\/en\.wikipedia\.org\/wiki\//);
    expect(calls[0]).toContain('srsearch=FDIC');
    expect(calls[0]).toContain('origin=*');
  });

  test('returns null when nothing matches', async () => {
    expect(await wikiSummary('zzqx', () => reply({ query: { search: [] } }))).toBeNull();
  });

  test('throws when Wikipedia cannot be reached', async () => {
    await expect(wikiSummary('FDIC', () => reply({}, false, 503))).rejects.toThrow(/503/);
  });
});
