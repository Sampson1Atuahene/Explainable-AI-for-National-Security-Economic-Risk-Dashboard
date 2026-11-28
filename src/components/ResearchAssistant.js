import React from 'react';
import {
  ExternalLink,
  MessageCircle,
  Send,
  Sparkles,
  X,
} from 'lucide-react';

const WELCOME_MESSAGE = {
  role: 'assistant',
  content: 'Ask a research question. I’ll search the web and summarize the findings with source links.',
};

function ResearchAssistant({ apiUrl = process.env.REACT_APP_ASSISTANT_API_URL }) {
  const [isOpen, setIsOpen] = React.useState(false);
  const [question, setQuestion] = React.useState('');
  const [messages, setMessages] = React.useState([WELCOME_MESSAGE]);
  const [error, setError] = React.useState('');
  const [loading, setLoading] = React.useState(false);

  const askQuestion = async (event) => {
    event.preventDefault();
    const trimmedQuestion = question.trim();
    if (!trimmedQuestion || loading) return;
    if (!apiUrl) {
      setError('The research assistant service is not configured. Set the public Worker URL in the deployment configuration.');
      return;
    }

    const history = messages
      .filter((message) => message.role === 'user' || message.role === 'assistant')
      .slice(-6)
      .map(({ role, content }) => ({ role, content }));
    setMessages((current) => [...current, { role: 'user', content: trimmedQuestion }]);
    setQuestion('');
    setError('');
    setLoading(true);

    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: trimmedQuestion, history }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || `Research assistant request failed (${response.status})`);
      if (typeof result.answer !== 'string' || !Array.isArray(result.sources)) {
        throw new Error('Research assistant returned an invalid response.');
      }
      setMessages((current) => [...current, {
        role: 'assistant',
        content: result.answer,
        sources: result.sources,
      }]);
    } catch (requestError) {
      setError(requestError.message || 'Research assistant request failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="research-assistant">
      {isOpen && (
        <section aria-label="Live research assistant" className="assistant-panel">
          <div className="assistant-heading">
            <div className="assistant-heading-icon"><Sparkles size={16} /></div>
            <div>
              <strong>Research assistant</strong>
              <small>Web search · sourced summaries</small>
            </div>
            <button aria-label="Close research assistant" className="assistant-close" onClick={() => setIsOpen(false)} type="button"><X size={17} /></button>
          </div>
          <div aria-live="polite" className="assistant-messages">
            {messages.map((message, index) => (
              <article className={`assistant-message ${message.role}`} key={`${message.role}-${index}`}>
                <p>{message.content}</p>
                {!!message.sources?.length && (
                  <ol className="assistant-sources">
                    {message.sources.map((source, sourceIndex) => (
                      <li key={`${source.url}-${sourceIndex}`}>
                        <a href={source.url} rel="noreferrer" target="_blank">
                          [{sourceIndex + 1}] {source.title || source.url} <ExternalLink size={11} />
                        </a>
                      </li>
                    ))}
                  </ol>
                )}
              </article>
            ))}
            {loading && <div className="assistant-loading" role="status">Searching sources and preparing a summary…</div>}
          </div>
          {error && <p className="assistant-error" role="alert">{error}</p>}
          <p className="assistant-privacy">Questions are sent to web search and AI services to generate answers. Do not enter personal, confidential, or classified information.</p>
          <form className="assistant-form" onSubmit={askQuestion}>
            <label className="sr-only" htmlFor="assistant-question">Ask a research question</label>
            <textarea
              id="assistant-question"
              maxLength={600}
              onChange={(event) => setQuestion(event.target.value)}
              placeholder="Ask about financial stability, policy, or AI…"
              rows={2}
              value={question}
            />
            <button aria-label="Send question" className="assistant-send" disabled={loading || !question.trim() || !apiUrl} type="submit">
              <Send size={16} />
            </button>
          </form>
          {!apiUrl && <p className="assistant-config-note">Deployment setup required: configure the secure assistant Worker URL.</p>}
        </section>
      )}
      <button
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Close research assistant' : 'Open live research assistant'}
        className="assistant-launcher"
        onClick={() => setIsOpen((open) => !open)}
        type="button"
      >
        {isOpen ? <X size={20} /> : <MessageCircle size={20} />}
        <span>{isOpen ? 'Close' : 'Ask ATLAS'}</span>
      </button>
    </div>
  );
}

export default ResearchAssistant;
