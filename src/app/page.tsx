"use client";

import { useEffect, useMemo, useState } from 'react';

type SiteResult = {
  site: string;
  totalResults: number;
  pages: { url: string; title: string; matchCount: number; matchedTerms: string[] }[];
};

type ApiResponse = {
  query: { partName: string; partNumber: string };
  results: SiteResult[];
};

function useLocalStorage<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      return raw ? (JSON.parse(raw) as T) : initial;
    } catch { return initial; }
  });
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} }, [key, value]);
  return [value, setValue] as const;
}

export default function HomePage() {
  const [partName, setPartName] = useState("");
  const [partNumber, setPartNumber] = useState("");
  const [siteInput, setSiteInput] = useState("");
  const [sites, setSites] = useLocalStorage<string[]>("sites", []);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<ApiResponse | null>(null);
  const [maxPagesPerSite, setMaxPagesPerSite] = useState(8);

  // Filter by ?site=domain in URL
  const onlySite = useMemo(() => {
    if (typeof window === 'undefined') return '';
    const u = new URL(window.location.href);
    return u.searchParams.get('site') || '';
  }, []);

  const filteredResults = useMemo(() => {
    if (!data) return [] as SiteResult[];
    return (onlySite ? data.results.filter(r => r.site.includes(onlySite)) : data.results);
  }, [data, onlySite]);

  function addSite() {
    const trimmed = siteInput.trim();
    if (!trimmed) return;
    if (!sites.includes(trimmed)) setSites([...sites, trimmed]);
    setSiteInput("");
  }

  function removeSite(domain: string) {
    setSites(sites.filter(s => s !== domain));
  }

  async function runSearch() {
    setError(null); setLoading(true); setData(null);
    try {
      const res = await fetch('/api/search', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ partName, partNumber, sites: sites.map(s => ({ site: s })), maxPagesPerSite }),
      });
      if (!res.ok) throw new Error(await res.text());
      const json = await res.json() as ApiResponse;
      setData(json);
    } catch (e: any) {
      setError(e?.message || 'Search failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="card">
      <h1>Parts Search Agent</h1>
      <p className="small">Search and scan specific websites for a part name and number. Add sites to search below.</p>

      <div className="list" style={{ marginTop: 12 }}>
        <div className="row wrap">
          <input className="input" placeholder="Part name" value={partName} onChange={e => setPartName(e.target.value)} />
          <input className="input" placeholder="Part number" value={partNumber} onChange={e => setPartNumber(e.target.value)} />
          <input className="input" type="number" min={1} max={15} value={maxPagesPerSite} onChange={e => setMaxPagesPerSite(parseInt(e.target.value || '8', 10))} title="Pages per site" />
          <button className="button" onClick={runSearch} disabled={loading || (sites.length === 0) || (!partName && !partNumber)}>
            {loading ? 'Searching?' : 'Search'}
          </button>
        </div>

        <div className="card">
          <div className="row wrap">
            <input className="input" placeholder="Add website (domain or URL)" value={siteInput} onChange={e => setSiteInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') addSite(); }} />
            <button className="button secondary" onClick={addSite}>Add website</button>
            {sites.length > 0 && (
              <button className="button ghost" onClick={() => setSites([])}>Clear</button>
            )}
          </div>
          <div style={{ marginTop: 12, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {sites.map(s => (
              <span key={s} className="badge">{s}<button className="button ghost" style={{ padding: '0 6px' }} onClick={() => removeSite(s)}>?</button></span>
            ))}
          </div>
        </div>

        {error && <div className="card" style={{ color: '#b91c1c' }}>{error}</div>}

        {data && (
          <div className="list">
            {filteredResults.map(site => (
              <div key={site.site} className="card">
                <div className="siteHeader">
                  <div>
                    <strong>{site.site}</strong>
                    <span className="small" style={{ marginLeft: 8 }}>{site.totalResults} result links</span>
                  </div>
                  <a className="small" href={`/?site=${encodeURIComponent(site.site)}`}>View only this site</a>
                </div>
                <div className="list" style={{ marginTop: 8 }}>
                  {site.pages.length === 0 && <div className="small">No matches on fetched pages.</div>}
                  {site.pages.map(page => (
                    <div key={page.url} className="row wrap" style={{ justifyContent: 'space-between' }}>
                      <div style={{ flex: 1, minWidth: 280 }}>
                        <a href={page.url} target="_blank" rel="noopener noreferrer">{page.title}</a>
                        <div className="small" style={{ marginTop: 4 }}>{page.url}</div>
                      </div>
                      <div className="badge">{page.matchCount} matches</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
