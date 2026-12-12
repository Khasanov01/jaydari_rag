export interface SourceMetadata {
  path?: string;
  chunk?: number;
  [key: string]: unknown;
}

export interface SourceItem {
  id: string;
  text: string;
  score: number;
  metadata?: SourceMetadata | null;
}

export interface QueryResponse {
  answer: string;
  sources: SourceItem[];
}

export interface StatsResponse {
  status: string;
  collection: string;
  points_count: number;
  vector_size: number;
  embedding_model: string;
  llm_mode: string;
}

export interface IngestResponse {
  ingested: number;
  skipped: number;
}

const API_BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '');

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init?.headers ?? {}),
    },
  });

  if (!res.ok) {
    let detail = `HTTP ${res.status}`;
    try {
      const errBody = await res.json();
      if (typeof errBody?.detail === 'string') {
        detail = errBody.detail;
      } else if (Array.isArray(errBody?.detail) && errBody.detail[0]?.msg) {
        detail = errBody.detail[0].msg;
      }
    } catch {
      // ignore non-json error bodies
    }
    throw new Error(detail);
  }

  return res.json() as Promise<T>;
}

export function fetchStats(): Promise<StatsResponse> {
  return requestJson<StatsResponse>('/stats', { method: 'GET' });
}

export function queryRag(question: string): Promise<QueryResponse> {
  return requestJson<QueryResponse>('/query', {
    method: 'POST',
    body: JSON.stringify({ question }),
  });
}

export function ingestText(source_name: string, text: string): Promise<IngestResponse> {
  return requestJson<IngestResponse>('/ingest-text', {
    method: 'POST',
    body: JSON.stringify({ source_name, text }),
  });
}
