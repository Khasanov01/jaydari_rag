import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import {
  ArrowUp,
  Database,
  FilePlus2,
  Layers,
  RefreshCw,
  Terminal,
  Menu,
  X,
} from 'lucide-react';
import { fetchStats, queryRag, type SourceItem, type StatsResponse } from './api';
import { MessageContent } from './components/MessageContent';
import { SourceCard } from './components/SourceCard';
import { IngestDrawer } from './components/IngestDrawer';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  sources?: SourceItem[];
  latencyMs?: number;
  error?: boolean;
}

const SAMPLE_QUESTIONS = [
  'What components and routes exist in this React project?',
  'How is the Redux store and slice architecture configured?',
  'How does authentication and cookie handling work in the frontend?',
  'Where is the shopping basket state and cart persistence implemented?',
];

export default function App() {
  const [stats, setStats] = useState<StatsResponse | null>(null);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [loadingStats, setLoadingStats] = useState(true);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [querying, setQuerying] = useState(false);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const bottomRef = useRef<HTMLDivElement | null>(null);

  const loadStats = async () => {
    setLoadingStats(true);
    setStatsError(null);
    try {
      const data = await fetchStats();
      setStats(data);
    } catch (err) {
      setStatsError(err instanceof Error ? err.message : 'Backend offline');
    } finally {
      setLoadingStats(false);
    }
  };

  useEffect(() => {
    loadStats();
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, querying]);

  const sendQuestion = async (rawQuestion: string) => {
    const question = rawQuestion.trim();
    if (!question || querying) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: question,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSidebarOpen(false);
    setQuerying(true);

    const startedAt = performance.now();
    try {
      const res = await queryRag(question);
      const latencyMs = Math.round(performance.now() - startedAt);
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: res.answer,
          sources: res.sources,
          latencyMs,
        },
      ]);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Request failed.';
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          content: `Unable to complete query: ${msg}. Verify the FastAPI server is running and Qdrant is reachable.`,
          error: true,
        },
      ]);
    } finally {
      setQuerying(false);
    }
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendQuestion(input);
    }
  };

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-left">
          <button
            type="button"
            className="icon-btn mobile-only"
            onClick={() => setSidebarOpen((v) => !v)}
            aria-label="Toggle sidebar"
          >
            {sidebarOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
          <div className="brand">
            <span className="brand-mark">
              <Terminal size={15} />
            </span>
            <span className="brand-name">Jaydari RAG</span>
            <span className="brand-tag">v1.0</span>
          </div>
        </div>

        <div className="topbar-right">
          <div className={`status-pill ${stats ? 'online' : 'offline'}`}>
            <span className="status-dot" />
            {loadingStats ? (
              <span>Connecting...</span>
            ) : stats ? (
              <span className="mono">
                {stats.points_count.toLocaleString()} vectors · {stats.vector_size}d
              </span>
            ) : (
              <span>API offline</span>
            )}
          </div>
          <button
            type="button"
            className="btn secondary compact"
            onClick={() => setDrawerOpen(true)}
          >
            <FilePlus2 size={14} />
            <span>Index Text</span>
          </button>
        </div>
      </header>

      <div className="workspace">
        <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
          <section className="sidebar-section">
            <div className="section-title-row">
              <h3 className="section-title">
                <Database size={13} />
                <span>Vector Index</span>
              </h3>
              <button
                type="button"
                className="icon-btn tiny"
                onClick={loadStats}
                title="Refresh Qdrant stats"
                aria-label="Refresh Qdrant stats"
              >
                <RefreshCw size={12} className={loadingStats ? 'spin' : ''} />
              </button>
            </div>

            {stats ? (
              <dl className="spec-list">
                <div>
                  <dt>Collection</dt>
                  <dd className="mono">{stats.collection}</dd>
                </div>
                <div>
                  <dt>Indexed Chunks</dt>
                  <dd className="mono tabular">{stats.points_count.toLocaleString()}</dd>
                </div>
                <div>
                  <dt>Status</dt>
                  <dd className="mono status-green">{stats.status.toUpperCase()}</dd>
                </div>
                <div>
                  <dt>Embeddings</dt>
                  <dd className="mono truncate" title={stats.embedding_model}>
                    {stats.embedding_model.split('/').pop()}
                  </dd>
                </div>
                <div>
                  <dt>Generator</dt>
                  <dd className="mono truncate" title={stats.llm_mode}>
                    {stats.llm_mode}
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="muted-note">
                {statsError
                  ? `Could not reach backend (${statsError}).`
                  : 'Loading Qdrant telemetry...'}
              </p>
            )}
          </section>

          <section className="sidebar-section">
            <h3 className="section-title">
              <Layers size={13} />
              <span>Pipeline Config</span>
            </h3>
            <dl className="spec-list">
              <div>
                <dt>Search Index</dt>
                <dd className="mono">Qdrant HNSW (Cosine)</dd>
              </div>
              <div>
                <dt>Chunking</dt>
                <dd className="mono">1,200 ch / 200 overlap</dd>
              </div>
              <div>
                <dt>Python Splitter</dt>
                <dd className="mono">AST def/class aware</dd>
              </div>
              <div>
                <dt>Deduplication</dt>
                <dd className="mono">UUIDv5 Idempotent</dd>
              </div>
            </dl>
          </section>

          <section className="sidebar-section">
            <h3 className="section-title">Sample Queries</h3>
            <div className="sample-list">
              {SAMPLE_QUESTIONS.map((q) => (
                <button
                  key={q}
                  type="button"
                  className="sample-btn"
                  disabled={querying}
                  onClick={() => sendQuestion(q)}
                >
                  {q}
                </button>
              ))}
            </div>
          </section>
        </aside>

        <main className="chat-pane">
          <div className="chat-scroll">
            {messages.length === 0 ? (
              <div className="empty-state">
                <p className="eyebrow">Retrieval-Augmented Generation Workbench</p>
                <h1>Query your indexed codebase with verifiable citations.</h1>
                <p className="empty-desc">
                  Every question is embedded with <code>all-MiniLM-L6-v2</code>, matched against
                  Qdrant Cloud using cosine similarity, and grounded in exact source chunks before
                  answer generation.
                </p>

                <div className="starter-grid">
                  {SAMPLE_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      className="starter-card"
                      disabled={querying}
                      onClick={() => sendQuestion(q)}
                    >
                      <span>{q}</span>
                      <ArrowUp size={14} className="starter-arrow" />
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="thread">
                {messages.map((msg) => (
                  <article key={msg.id} className={`turn ${msg.role}`}>
                    <div className="turn-meta">
                      <span className="turn-role">
                        {msg.role === 'user' ? 'Question' : 'Grounded Answer'}
                      </span>
                      {typeof msg.latencyMs === 'number' && (
                        <span className="turn-latency mono">
                          {(msg.latencyMs / 1000).toFixed(2)}s
                        </span>
                      )}
                    </div>
                    <div className={`turn-card ${msg.error ? 'error-card' : ''}`}>
                      <MessageContent text={msg.content} />
                    </div>

                    {msg.role === 'assistant' && msg.sources && msg.sources.length > 0 && (
                      <div className="sources-block">
                        <div className="sources-label">
                          Retrieved Evidence ({msg.sources.length} matched{' '}
                          {msg.sources.length === 1 ? 'chunk' : 'chunks'})
                        </div>
                        <div className="sources-list">
                          {msg.sources.map((src, idx) => (
                            <SourceCard key={`${msg.id}-${src.id}-${idx}`} source={src} index={idx} />
                          ))}
                        </div>
                      </div>
                    )}

                    {msg.role === 'assistant' &&
                      !msg.error &&
                      msg.sources &&
                      msg.sources.length === 0 && (
                        <div className="no-sources-note">
                          Answered directly without RAG injection (below similarity threshold or
                          general query).
                        </div>
                      )}
                  </article>
                ))}

                {querying && (
                  <article className="turn assistant">
                    <div className="turn-meta">
                      <span className="turn-role">Searching Qdrant &amp; Generating</span>
                    </div>
                    <div className="turn-card loading-card">
                      <span className="pulse-dot" />
                      <span>Retrieving top-K semantic matches and synthesizing answer...</span>
                    </div>
                  </article>
                )}
                <div ref={bottomRef} />
              </div>
            )}
          </div>

          <div className="composer-wrap">
            <form
              className="composer"
              onSubmit={(e) => {
                e.preventDefault();
                sendQuestion(input);
              }}
            >
              <textarea
                rows={1}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask a question about the indexed project or paste a query..."
                disabled={querying}
              />
              <button
                type="submit"
                className="send-btn"
                disabled={querying || input.trim().length < 3}
                aria-label="Send query"
              >
                <ArrowUp size={17} />
              </button>
            </form>
            <div className="composer-hint">
              <span>Press Enter to query · Shift+Enter for new line</span>
              <span className="mono">FastAPI + Qdrant + MiniLM</span>
            </div>
          </div>
        </main>
      </div>

      <IngestDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        onSuccess={loadStats}
      />
    </div>
  );
}
