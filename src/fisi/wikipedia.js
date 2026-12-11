// Short Wikipedia summaries for questions the ATLAS data does not cover.
// Uses Wikipedia's public APIs (no key); text is CC BY-SA 4.0 and is always
// shown with a link to the article.
const SEARCH = 'https://en.wikipedia.org/w/api.php';
const SUMMARY = 'https://en.wikipedia.org/api/rest_v1/page/summary/';
const LEADS = /^(please\s+)?(can you\s+|could you\s+)?(tell me (about|what|who)|what('s|\s+is|\s+are|\s+was|\s+were|\s+does|\s+do)|who('s|\s+is|\s+are|\s+was|\s+were)|where('s|\s+is|\s+are|\s+was)|when\s+(is|was|did|were)|why\s+(is|are|was|were|did|do|does)|how\s+(does|do|did|is|are|was)|explain|define|describe|meaning of|summari[sz]e)\s+/i;

/** Turn a typed question into a search phrase: "What is the FDIC?" -> "FDIC". */
export function toSearchQuery(question) {
  let q = (question || '').trim().replace(/[?!.]+$/, '');
  for (let i = 0; i < 2; i += 1) q = q.replace(LEADS, '');
  q = q.replace(/^(a|an|the)\s+/i, '').replace(/\s+(mean|means|work|works)$/i, '');
  return q.trim() || (question || '').trim();
}

/** Keep the first sentences, up to about `max` characters. */
export function trimExtract(text, max = 600) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  const end = cut.lastIndexOf('. ');
  return end > 150 ? cut.slice(0, end + 1) : `${cut.replace(/\s+\S*$/, '')}…`;
}

const articleUrl = (title) => `https://en.wikipedia.org/wiki/${encodeURIComponent(title.replace(/ /g, '_'))}`;

/**
 * Find the best-matching Wikipedia article and return
 * { title, extract, url }, or null when nothing suitable matches.
 */
export async function wikiSummary(question, fetchImpl = fetch) {
  const params = new URLSearchParams({
    action: 'query', list: 'search', srsearch: toSearchQuery(question), srlimit: '3', format: 'json', origin: '*',
  });
  const res = await fetchImpl(`${SEARCH}?${params}`);
  if (!res.ok) throw new Error(`Wikipedia search: HTTP ${res.status}`);
  const hits = (await res.json())?.query?.search || [];
  for (const hit of hits) {
    const r = await fetchImpl(`${SUMMARY}${encodeURIComponent(hit.title.replace(/ /g, '_'))}`);
    if (r.ok) {
      const s = await r.json();
      if (s.type !== 'disambiguation' && s.extract) {
        return { title: s.title, extract: trimExtract(s.extract), url: s.content_urls?.desktop?.page || articleUrl(s.title) };
      }
    }
  }
  return null;
}
