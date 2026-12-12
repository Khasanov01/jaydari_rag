import { useState, type FormEvent } from 'react';
import { X, Upload, CheckCircle2, AlertCircle } from 'lucide-react';
import { ingestText } from '../api';

interface IngestDrawerProps {
  open: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export function IngestDrawer({ open, onClose, onSuccess }: IngestDrawerProps) {
  const [sourceName, setSourceName] = useState('notes/architecture.md');
  const [text, setText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ ingested: number; skipped: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!sourceName.trim() || text.trim().length < 10) return;

    setSubmitting(true);
    setError(null);
    setResult(null);
    try {
      const res = await ingestText(sourceName.trim(), text.trim());
      setResult(res);
      setText('');
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to index document.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="drawer-backdrop" onClick={onClose}>
      <aside className="drawer-panel" onClick={(e) => e.stopPropagation()} aria-label="Index Document">
        <div className="drawer-header">
          <div>
            <h2>Index Document</h2>
            <p className="drawer-subtitle">
              Chunk, embed with MiniLM (384d), and upsert directly into Qdrant Cloud.
            </p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form className="drawer-form" onSubmit={handleSubmit}>
          <label className="field-label">
            <span>Source identifier (filename or path)</span>
            <input
              type="text"
              className="text-input mono"
              value={sourceName}
              onChange={(e) => setSourceName(e.target.value)}
              placeholder="e.g. docs/auth-flow.md or services/order.py"
              required
            />
          </label>

          <label className="field-label">
            <span>Document or code content</span>
            <textarea
              className="textarea-input mono"
              rows={11}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Paste documentation, notes, or Python/TypeScript source code (min 10 chars)..."
              required
            />
          </label>

          {result && (
            <div className="alert success">
              <CheckCircle2 size={16} />
              <span>
                Upserted <strong>{result.ingested}</strong> vector chunk
                {result.ingested === 1 ? '' : 's'} into Qdrant (UUIDv5 idempotent).
              </span>
            </div>
          )}

          {error && (
            <div className="alert error">
              <AlertCircle size={16} />
              <span>{error}</span>
            </div>
          )}

          <div className="drawer-actions">
            <button type="button" className="btn secondary" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="btn primary"
              disabled={submitting || text.trim().length < 10}
            >
              <Upload size={15} />
              <span>{submitting ? 'Embedding & Upserting...' : 'Index into Qdrant'}</span>
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
}
