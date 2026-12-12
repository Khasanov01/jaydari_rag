import { useState } from 'react';
import { Check, Copy } from 'lucide-react';

interface Block {
  type: 'text' | 'code';
  content: string;
  lang?: string;
}

function parseContent(raw: string): Block[] {
  const blocks: Block[] = [];
  const regex = /```([a-zA-Z0-9_-]*)\n?([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(raw)) !== null) {
    if (match.index > lastIndex) {
      const text = raw.slice(lastIndex, match.index).trim();
      if (text) blocks.push({ type: 'text', content: text });
    }
    blocks.push({
      type: 'code',
      lang: match[1] || 'text',
      content: match[2].replace(/\n$/, ''),
    });
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < raw.length) {
    const tail = raw.slice(lastIndex).trim();
    if (tail) blocks.push({ type: 'text', content: tail });
  }

  return blocks.length ? blocks : [{ type: 'text', content: raw }];
}

function CodeBlock({ lang, content }: { lang: string; content: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // clipboard unavailable
    }
  };

  return (
    <div className="code-block">
      <div className="code-block-header">
        <span className="code-lang">{lang}</span>
        <button type="button" className="icon-text-btn" onClick={handleCopy}>
          {copied ? <Check size={13} /> : <Copy size={13} />}
          <span>{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <pre>
        <code>{content}</code>
      </pre>
    </div>
  );
}

export function MessageContent({ text }: { text: string }) {
  const blocks = parseContent(text);
  return (
    <div className="message-content">
      {blocks.map((block, idx) =>
        block.type === 'code' ? (
          <CodeBlock key={idx} lang={block.lang || 'text'} content={block.content} />
        ) : (
          <p key={idx} className="message-paragraph">
            {block.content}
          </p>
        )
      )}
    </div>
  );
}
