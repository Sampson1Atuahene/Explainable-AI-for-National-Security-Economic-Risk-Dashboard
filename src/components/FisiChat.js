import React, { useCallback, useEffect, useRef, useState } from 'react';
import { MessageCircle, Send, X, ExternalLink } from 'lucide-react';
import { loadAtlasData } from '../utils/useAtlasData';
import { respond, SUGGESTIONS, FISI_FILES } from '../fisi/engine';
import { wikiSummary } from '../fisi/wikipedia';

const MAX_LENGTH = 300;
export const OPEN_FISI_EVENT = 'atlas:open-fisi';

/** Render **bold** spans from the engine's plain text. */
function Rich({ text }) {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) => (
    part.startsWith('**') && part.endsWith('**') ? <strong key={i}>{part.slice(2, -2)}</strong> : <React.Fragment key={i}>{part}</React.Fragment>
  ));
}

function WikiBox({ question }) {
  const [state, setState] = useState({ loading: true });
  useEffect(() => {
    let active = true;
    wikiSummary(question)
      .then((result) => active && setState({ result }))
      .catch(() => active && setState({ error: true }));
    return () => { active = false; };
  }, [question]);
  return (
    <div className="fisi-wiki">
      <div className="fisi-wiki-label">From Wikipedia · not ATLAS data</div>
      {state.loading && <p className="fisi-note">Looking it up on Wikipedia…</p>}
      {state.error && <p className="fisi-note">Wikipedia couldn't be reached just now. Please try again in a moment.</p>}
      {!state.loading && !state.error && !state.result && <p className="fisi-note">Wikipedia has no article that matches this question.</p>}
      {state.result && (
        <>
          <p>{state.result.extract}</p>
          <p className="fisi-wiki-credit">
            <a href={state.result.url} target="_blank" rel="noopener noreferrer">Read “{state.result.title}” on Wikipedia <ExternalLink size={11} aria-hidden="true" /></a>
            {' · Text under '}
            <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener noreferrer">CC BY-SA 4.0</a>
          </p>
        </>
      )}
    </div>
  );
}

function Answer({ reply, onAsk, onNavigate }) {
  return (
    <>
      {reply.blocks.map((b, i) => {
        if (b.type === 'list') {
          const List = b.ordered ? 'ol' : 'ul';
          return (
            <div key={i}>
              {b.title && <p className="fisi-list-title">{b.title}</p>}
              <List>{b.items.map((item, j) => <li key={j}><Rich text={item} /></li>)}</List>
            </div>
          );
        }
        return <p key={i} className={b.type === 'note' ? 'fisi-note' : undefined}><Rich text={b.text} /></p>;
      })}
      {reply.web && <WikiBox question={reply.web} />}
      {reply.sources.length > 0 && (
        <div className="fisi-sources">
          <span>Source:</span>
          {reply.sources.map((s) => (
            s.href.startsWith('#')
              ? <a key={s.href} href={s.href} onClick={onNavigate}>{s.label}</a>
              : <a key={s.href} href={s.href} target="_blank" rel="noopener noreferrer">{s.label} <ExternalLink size={11} aria-hidden="true" /></a>
          ))}
        </div>
      )}
      {reply.followUps.length > 0 && (
        <div className="fisi-chips">
          {reply.followUps.map((f) => <button key={f} type="button" onClick={() => onAsk(f)}>{f}</button>)}
        </div>
      )}
    </>
  );
}

export default function FisiChat() {
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState([]);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const listRef = useRef(null);
  const inputRef = useRef(null);
  const launcherRef = useRef(null);
  const pending = useRef([]);

  const ensureData = useCallback(() => {
    if (data || loading) return;
    setLoading(true);
    const entries = Object.entries(FISI_FILES);
    Promise.all(entries.map(([, file]) => loadAtlasData(file).catch(() => null))).then((files) => {
      const loaded = Object.fromEntries(entries.map(([key], i) => [key, files[i]]));
      setData(loaded);
      setLoading(false);
    });
  }, [data, loading]);

  const ask = useCallback((question) => {
    const q = question.trim().slice(0, MAX_LENGTH);
    if (!q) return;
    setInput('');
    if (!data) {
      pending.current.push(q);
      setMessages((m) => [...m, { role: 'user', text: q }]);
      return;
    }
    setMessages((m) => [...m, { role: 'user', text: q }, { role: 'fisi', reply: respond(data, q) }]);
  }, [data]);

  // Answer questions asked while the data was still loading.
  useEffect(() => {
    if (!data || !pending.current.length) return;
    const queued = pending.current.splice(0);
    setMessages((m) => {
      const next = [...m];
      queued.forEach((q) => {
        const idx = next.findIndex((msg, i) => msg.role === 'user' && msg.text === q && next[i + 1]?.role !== 'fisi');
        next.splice(idx + 1, 0, { role: 'fisi', reply: respond(data, q) });
      });
      return next;
    });
  }, [data]);

  useEffect(() => {
    const onOpen = () => setOpen(true);
    window.addEventListener(OPEN_FISI_EVENT, onOpen);
    return () => window.removeEventListener(OPEN_FISI_EVENT, onOpen);
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    ensureData();
    const t = setTimeout(() => inputRef.current?.focus(), 50);
    const onKey = (e) => { if (e.key === 'Escape') { setOpen(false); launcherRef.current?.focus(); } };
    window.addEventListener('keydown', onKey);
    return () => { clearTimeout(t); window.removeEventListener('keydown', onKey); };
  }, [open, ensureData]);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const last = el.querySelector('.fisi-msg:last-child');
    if (last && last.classList.contains('fisi-msg-fisi')) {
      el.scrollTop = last.offsetTop - 8;
    } else {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, open]);

  const onNavigate = () => { if (window.matchMedia('(max-width: 600px)').matches) setOpen(false); };

  return (
    <>
      {!open && (
        <button ref={launcherRef} type="button" className="fisi-launcher" onClick={() => setOpen(true)} aria-label="Ask FISI, the ATLAS assistant">
          <MessageCircle size={19} aria-hidden="true" /> <span>Ask FISI</span>
        </button>
      )}
      {open && (
        <section className="fisi-panel" role="dialog" aria-label="FISI assistant">
          <header className="fisi-head">
            <div>
              <strong>FISI</strong>
              <small>Answers from ATLAS's published public data, with labelled Wikipedia summaries for other questions. Not financial advice.</small>
            </div>
            <button type="button" className="fisi-close" onClick={() => { setOpen(false); launcherRef.current?.focus(); }} aria-label="Close FISI">
              <X size={18} />
            </button>
          </header>
          <div className="fisi-log" ref={listRef} aria-live="polite">
            {messages.length === 0 && (
              <div className="fisi-msg fisi-msg-fisi">
                <p>Hello, I'm <strong>FISI</strong>. Ask me about U.S. financial stress, any FDIC-insured bank, a state, bank failures, or how the ATLAS models work. For anything else, I'll show a short Wikipedia summary. Every answer comes with its source.</p>
                <div className="fisi-chips">
                  {SUGGESTIONS.map((s) => <button key={s} type="button" onClick={() => ask(s)}>{s}</button>)}
                </div>
              </div>
            )}
            {messages.map((m, i) => (
              <div key={i} className={`fisi-msg fisi-msg-${m.role}`}>
                {m.role === 'user' ? <p>{m.text}</p> : <Answer reply={m.reply} onAsk={ask} onNavigate={onNavigate} />}
              </div>
            ))}
            {loading && <div className="fisi-msg fisi-msg-fisi"><p className="fisi-note">Loading the latest ATLAS data…</p></div>}
          </div>
          <form className="fisi-form" onSubmit={(e) => { e.preventDefault(); ask(input); }}>
            <label htmlFor="fisi-input" className="sr-only">Ask FISI a question</label>
            <input
              id="fisi-input"
              ref={inputRef}
              value={input}
              maxLength={MAX_LENGTH}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about a bank, a state, stress…"
              autoComplete="off"
            />
            <button type="submit" aria-label="Send" disabled={!input.trim()}><Send size={17} /></button>
          </form>
        </section>
      )}
    </>
  );
}
