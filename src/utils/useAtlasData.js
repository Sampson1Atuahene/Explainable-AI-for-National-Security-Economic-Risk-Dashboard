import { useEffect, useState } from 'react';

const cache = new Map();

export function dataUrl(file) {
  const base = process.env.PUBLIC_URL || '.';
  return `${base.replace(/\/$/, '')}/data/${file}`;
}

export function loadAtlasData(file) {
  if (!cache.has(file)) {
    const request = fetch(dataUrl(file), { cache: 'no-cache' })
      .then((response) => {
        if (!response.ok) throw new Error(`${file}: HTTP ${response.status}`);
        return response.json();
      })
      .catch((error) => {
        cache.delete(file);
        throw error;
      });
    cache.set(file, request);
  }
  return cache.get(file);
}

/** Load one of the pipeline's published JSON files (public/data/*.json). */
export function useAtlasData(file) {
  const [state, setState] = useState({ data: null, error: null, loading: true });
  useEffect(() => {
    let active = true;
    loadAtlasData(file)
      .then((data) => active && setState({ data, error: null, loading: false }))
      .catch((error) => active && setState({ data: null, error, loading: false }));
    return () => { active = false; };
  }, [file]);
  return state;
}

export function DataStatus({ state, what }) {
  if (state.loading) return <div className="atl-status">Loading {what}…</div>;
  if (state.error) {
    return (
      <div className="atl-status atl-status-error" role="status">
        The published {what} file could not be loaded ({state.error.message}). The data is rebuilt weekly from
        FDIC and Federal Reserve sources; please try again later.
      </div>
    );
  }
  return null;
}

export const fmt = {
  pct: (v, d = 1) => (v === null || v === undefined ? '—' : `${Number(v).toFixed(d)}%`),
  num: (v, d = 1) => (v === null || v === undefined ? '—' : Number(v).toFixed(d)),
  bn: (v) => {
    if (v === null || v === undefined) return '—';
    if (v >= 1) return `$${v.toFixed(v >= 100 ? 0 : 1)}B`;
    return `$${(v * 1000).toFixed(0)}M`;
  },
  prob: (v) => {
    if (v === null || v === undefined) return '—';
    const p = v * 100;
    if (p < 0.1) return '<0.1%';
    return `${p.toFixed(p < 10 ? 1 : 0)}%`;
  },
  date: (iso) => {
    if (!iso) return '—';
    const d = new Date(`${iso.length === 7 ? `${iso}-01` : iso}T00:00:00Z`);
    return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: iso.length === 7 ? undefined : 'numeric', timeZone: 'UTC' });
  },
};

export const COLORS = { raise: '#e0484a', lower: '#2370cd', neutral: '#c9d1dc', ink: '#17243a', muted: '#78869a', grid: '#eef1f5' };

/** True when the viewport is phone-sized (used to adapt chart label widths). */
export function useIsNarrow(maxWidth = 600) {
  const query = `(max-width: ${maxWidth}px)`;
  const [narrow, setNarrow] = useState(() => typeof window !== 'undefined' && window.matchMedia?.(query).matches);
  useEffect(() => {
    const media = window.matchMedia?.(query);
    if (!media) return undefined;
    const update = () => setNarrow(media.matches);
    media.addEventListener?.('change', update);
    return () => media.removeEventListener?.('change', update);
  }, [query]);
  return Boolean(narrow);
}
