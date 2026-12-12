import { useState } from 'react';
import { ChevronDown, ChevronRight, FileCode2 } from 'lucide-react';
import type { SourceItem } from '../api';
import { MessageContent } from './MessageContent';

function formatRelativePath(rawPath?: string): string {
  if (!rawPath) return 'Indexed document';
  const normalized = rawPath.replace(/\\/g, '/');
  const markers = ['/Desktop/', '/Documents/', '/src/'];
  for (const marker of markers) {
    const idx = normalized.indexOf(marker);
    if (idx !== -1) {
      return marker === '/src/'
        ? normalized.slice(idx + 1)
        : normalized.slice(idx + marker.length);
    }
  }
  const parts = normalized.split('/');
  return parts.length > 3 ? parts.slice(-3).join('/') : normalized;
}

export function SourceCard({ source, index }: { source: SourceItem; index: number }) {
  const [expanded, setExpanded] = useState(false);
  const displayPath = formatRelativePath(source.metadata?.path);
  const chunk = source.metadata?.chunk;
  const pct = Math.max(0, Math.min(100, Math.round(source.score * 100)));
  const tier = source.score >= 0.45 ? 'high' : source.score >= 0.32 ? 'medium' : 'low';

  return (
    <div className={`source-card ${expanded ? 'expanded' : ''}`}>
      <button
        type="button"
        className="source-header"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
      >
        <div className="source-header-left">
          <span className="source-chevron">
            {expanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </span>
          <span className="source-index">[{index + 1}]</span>
          <FileCode2 size={14} className="source-file-icon" />
          <span className="source-path" title={source.metadata?.path || displayPath}>
            {displayPath}
          </span>
          {typeof chunk === 'number' && <span className="source-chunk">chunk #{chunk}</span>}
        </div>
        <div className="source-score-wrap">
          <div className="score-bar-track">
            <div className={`score-bar-fill ${tier}`} style={{ width: `${pct}%` }} />
          </div>
          <span className={`score-badge ${tier}`}>{source.score.toFixed(3)}</span>
        </div>
      </button>
      {expanded && (
        <div className="source-body">
          <MessageContent text={source.text} />
        </div>
      )}
    </div>
  );
}
