import React, { useState } from 'react';
import type { NoteDetail } from '../../types';
import {
  X,
  FileText,
  Network,
  Sparkles,
  Clock,
  Calendar,
  Hash,
  ArrowUpRight,
  ArrowDownLeft,
  Copy,
  Check,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';

interface NoteDetailModalProps {
  note: NoteDetail | null;
  onClose: () => void;
  onNavigateNote: (noteTitle: string) => void;
  onAskGemini: (prompt: string) => void;
}

export const NoteDetailModal: React.FC<NoteDetailModalProps> = ({
  note,
  onClose,
  onNavigateNote,
  onAskGemini,
}) => {
  const [activeTab, setActiveTab] = useState<'content' | 'graph'>('content');
  const [copiedCodeIndex, setCopiedCodeIndex] = useState<number | null>(null);
  const [showFrontmatter, setShowFrontmatter] = useState(false);

  if (!note) return null;

  const copyCodeToClipboard = (code: string, idx: number) => {
    navigator.clipboard.writeText(code);
    setCopiedCodeIndex(idx);
    setTimeout(() => setCopiedCodeIndex(null), 2000);
  };

  // Inline formatting parser: handles [[Wikilinks]], `code`, **bold**, *italic*, #tag
  const renderInlineFormatted = (text: string) => {
    // Regex for wikilinks: [[Target|Alias]] or [[Target]]
    const parts: React.ReactNode[] = [];
    const wikilinkRegex = /\[\[([^\]\|]+)(?:\|([^\]]+))?\]\]/g;
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = wikilinkRegex.exec(text)) !== null) {
      const matchIndex = match.index;
      if (matchIndex > lastIndex) {
        parts.push(renderStylingOnly(text.slice(lastIndex, matchIndex)));
      }

      const target = match[1].trim();
      const alias = match[2]?.trim() || target;

      parts.push(
        <button
          key={`wiki-${matchIndex}`}
          onClick={(e) => {
            e.stopPropagation();
            onNavigateNote(target);
          }}
          className="inline-flex items-center gap-1 px-1.5 py-0.5 mx-0.5 rounded bg-cyan-950/80 hover:bg-cyan-900 border border-cyan-500/50 hover:border-cyan-400 text-cyan-300 hover:text-white text-[11px] font-mono transition-all shadow-sm cursor-pointer"
          title={`Navegar para nota: [[${target}]]`}
        >
          <span className="text-[10px] opacity-75">🔗</span>
          <span>{alias}</span>
        </button>
      );

      lastIndex = wikilinkRegex.lastIndex;
    }

    if (lastIndex < text.length) {
      parts.push(renderStylingOnly(text.slice(lastIndex)));
    }

    return parts;
  };

  // Helper for bold, italic, inline code inside plain text
  const renderStylingOnly = (str: string): React.ReactNode => {
    const segments: React.ReactNode[] = [];
    // Tokenize `code`, **bold**, *italic*, #tags
    const tokenRegex = /(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*|#[a-zA-Z0-9_\-\/]+)/g;
    let last = 0;
    let m: RegExpExecArray | null;

    while ((m = tokenRegex.exec(str)) !== null) {
      if (m.index > last) {
        segments.push(str.slice(last, m.index));
      }
      const token = m[1];
      if (token.startsWith('`') && token.endsWith('`')) {
        segments.push(
          <code
            key={`code-${m.index}`}
            className="px-1.5 py-0.5 mx-0.5 bg-slate-950 border border-slate-700/80 rounded font-mono text-[11px] text-cyan-300"
          >
            {token.slice(1, -1)}
          </code>
        );
      } else if (token.startsWith('**') && token.endsWith('**')) {
        segments.push(
          <strong key={`b-${m.index}`} className="font-bold text-slate-100">
            {token.slice(2, -2)}
          </strong>
        );
      } else if (token.startsWith('*') && token.endsWith('*')) {
        segments.push(
          <em key={`i-${m.index}`} className="italic text-slate-300">
            {token.slice(1, -1)}
          </em>
        );
      } else if (token.startsWith('#')) {
        segments.push(
          <span
            key={`tag-${m.index}`}
            className="inline-flex items-center gap-0.5 px-1 py-0.2 mx-0.5 bg-cyan-950/60 text-cyan-400 rounded text-[10px] font-mono border border-cyan-800/40"
          >
            {token}
          </span>
        );
      }
      last = tokenRegex.lastIndex;
    }

    if (last < str.length) {
      segments.push(str.slice(last));
    }

    return segments;
  };

  // Full Markdown Document Renderer
  const renderMarkdownBody = (rawContent: string) => {
    // Strip YAML frontmatter from visible body if present
    const content = rawContent.replace(/^---\s*\n[\s\S]*?\n---\s*\n/, '');
    const lines = content.split('\n');
    const elements: React.ReactNode[] = [];

    let inCodeBlock = false;
    let codeLanguage = '';
    let codeBuffer: string[] = [];
    let codeBlockIdx = 0;

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];

      // Code Block Boundary
      if (line.trim().startsWith('```')) {
        if (!inCodeBlock) {
          inCodeBlock = true;
          codeLanguage = line.trim().slice(3).trim() || 'plaintext';
          codeBuffer = [];
        } else {
          // Finish code block
          const fullCode = codeBuffer.join('\n');
          const currentIdx = codeBlockIdx++;
          elements.push(
            <div
              key={`cb-${i}`}
              className="my-3 rounded-xl bg-slate-950 border border-slate-800 overflow-hidden shadow-lg"
            >
              <div className="flex items-center justify-between px-3 py-1.5 bg-slate-900 border-b border-slate-800 text-[11px] font-mono text-slate-400">
                <span className="uppercase text-cyan-400 font-semibold">{codeLanguage}</span>
                <button
                  onClick={() => copyCodeToClipboard(fullCode, currentIdx)}
                  className="flex items-center gap-1 text-slate-400 hover:text-white transition cursor-pointer"
                >
                  {copiedCodeIndex === currentIdx ? (
                    <>
                      <Check className="w-3 h-3 text-emerald-400" />
                      <span className="text-emerald-400">Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copiar</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="p-3 overflow-x-auto text-xs font-mono text-slate-200 leading-relaxed">
                <code>{fullCode}</code>
              </pre>
            </div>
          );
          inCodeBlock = false;
        }
        continue;
      }

      if (inCodeBlock) {
        codeBuffer.push(line);
        continue;
      }

      const trimmed = line.trim();

      // Empty line
      if (!trimmed) {
        elements.push(<div key={`spacer-${i}`} className="h-2" />);
        continue;
      }

      // Headers
      if (trimmed.startsWith('# ')) {
        elements.push(
          <h1
            key={`h1-${i}`}
            className="text-xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-purple-400 border-b border-slate-800 pb-2 mt-4 mb-2"
          >
            {renderInlineFormatted(trimmed.slice(2))}
          </h1>
        );
      } else if (trimmed.startsWith('## ')) {
        elements.push(
          <h2
            key={`h2-${i}`}
            className="text-base font-bold text-slate-100 border-b border-slate-800/60 pb-1 mt-3 mb-1.5 flex items-center gap-2"
          >
            <span className="w-1.5 h-3.5 bg-cyan-400 rounded-sm" />
            <span>{renderInlineFormatted(trimmed.slice(3))}</span>
          </h2>
        );
      } else if (trimmed.startsWith('### ')) {
        elements.push(
          <h3
            key={`h3-${i}`}
            className="text-sm font-semibold text-cyan-300 mt-2 mb-1"
          >
            {renderInlineFormatted(trimmed.slice(4))}
          </h3>
        );
      } else if (trimmed.startsWith('> ')) {
        // Blockquote
        elements.push(
          <blockquote
            key={`quote-${i}`}
            className="border-l-2 border-cyan-500/60 pl-3 py-1.5 my-2 bg-cyan-950/20 text-slate-300 italic rounded-r-lg"
          >
            {renderInlineFormatted(trimmed.slice(2))}
          </blockquote>
        );
      } else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
        // Unordered list
        elements.push(
          <div key={`li-${i}`} className="flex items-start gap-2 my-1 text-slate-300 pl-2">
            <span className="text-cyan-400 font-bold mt-0.5">•</span>
            <div className="flex-1 leading-relaxed">{renderInlineFormatted(trimmed.slice(2))}</div>
          </div>
        );
      } else if (/^\d+\.\s/.test(trimmed)) {
        // Ordered list
        const dotIdx = trimmed.indexOf('.');
        const num = trimmed.slice(0, dotIdx);
        const rest = trimmed.slice(dotIdx + 1).trim();
        elements.push(
          <div key={`oli-${i}`} className="flex items-start gap-2 my-1 text-slate-300 pl-2">
            <span className="text-purple-400 font-mono text-xs font-bold mt-0.5">{num}.</span>
            <div className="flex-1 leading-relaxed">{renderInlineFormatted(rest)}</div>
          </div>
        );
      } else if (trimmed === '---') {
        // Horizontal Rule
        elements.push(<hr key={`hr-${i}`} className="border-slate-800 my-4" />);
      } else {
        // Standard Paragraph
        elements.push(
          <p key={`p-${i}`} className="my-1.5 text-slate-300 leading-relaxed">
            {renderInlineFormatted(line)}
          </p>
        );
      }
    }

    return elements;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-4xl max-h-[88vh] flex flex-col bg-slate-900/95 border border-cyan-500/30 rounded-2xl shadow-2xl shadow-cyan-950/50 overflow-hidden text-slate-100">
        {/* Top Header Bar */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/70">
          <div className="flex items-center gap-3">
            <span className="p-2.5 rounded-xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-400">
              <FileText className="w-5 h-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-cyan-950 text-cyan-300 border border-cyan-800/60 uppercase">
                  {note.cluster}
                </span>
                <span className="text-xs text-slate-400 font-mono">
                  📂 {note.vault}
                </span>
              </div>
              <h2 className="text-lg font-bold text-slate-100 mt-0.5">{note.title}</h2>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() =>
                onAskGemini(
                  `Analise a nota '${note.title}' do meu Obsidian e destaque as principais decisões arquiteturais, regras de negócio e próximos passos.`
                )
              }
              className="flex items-center gap-1.5 px-3 py-1.5 bg-gradient-to-r from-cyan-500/20 to-purple-500/20 hover:from-cyan-500/30 hover:to-purple-500/30 border border-cyan-400/40 rounded-xl text-xs font-semibold text-cyan-300 shadow-lg shadow-cyan-950/30 transition-all cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-cyan-300" />
              <span>Interrogar Gemini</span>
            </button>

            <button
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Telemetry Sub-bar */}
        <div className="flex flex-wrap items-center justify-between px-6 py-2.5 bg-slate-950/40 border-b border-slate-800/80 text-xs text-slate-400 gap-4">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-slate-500" />
              {note.reading_time_min} min ({note.word_count} palavras)
            </span>
            <span className="flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5 text-slate-500" />
              {note.modified_at}
            </span>
            <span className="flex items-center gap-1 text-cyan-400 font-medium">
              <Network className="w-3.5 h-3.5" />
              {note.inbound_links.length} backlinks • {note.outbound_links.length} links de saída
            </span>
          </div>

          {/* Tab Selector */}
          <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-xl border border-slate-800">
            <button
              onClick={() => setActiveTab('content')}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition cursor-pointer ${
                activeTab === 'content'
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Visualizador Markdown
            </button>
            <button
              onClick={() => setActiveTab('graph')}
              className={`px-3 py-1 rounded-lg text-xs font-medium transition cursor-pointer ${
                activeTab === 'graph'
                  ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Grafo Neural ({note.outbound_links.length + note.inbound_links.length})
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {activeTab === 'content' ? (
            <div className="max-w-none text-slate-300 text-sm leading-relaxed space-y-2 font-sans">
              {/* Collapsible YAML Frontmatter metadata card */}
              {note.frontmatter && Object.keys(note.frontmatter).length > 0 && (
                <div className="mb-4 rounded-xl bg-slate-950/70 border border-slate-800 overflow-hidden">
                  <button
                    onClick={() => setShowFrontmatter(!showFrontmatter)}
                    className="w-full flex items-center justify-between px-3 py-2 text-xs font-mono text-slate-400 hover:text-slate-200 transition cursor-pointer"
                  >
                    <span>METADADOS YAML FRONTMATTER</span>
                    {showFrontmatter ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>
                  {showFrontmatter && (
                    <div className="p-3 border-t border-slate-800/80 bg-slate-950 font-mono text-[11px] text-cyan-300 space-y-1">
                      {Object.entries(note.frontmatter).map(([k, v]) => (
                        <div key={k} className="flex gap-2">
                          <span className="text-slate-400 font-semibold">{k}:</span>
                          <span className="text-slate-200">{typeof v === 'object' ? JSON.stringify(v) : String(v)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Tags list */}
              {note.tags && note.tags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pb-2 border-b border-slate-800">
                  {note.tags.map((t) => (
                    <span
                      key={t}
                      className="flex items-center gap-0.5 px-2 py-0.5 text-xs bg-slate-800/80 text-cyan-300 rounded-md border border-slate-700/60"
                    >
                      <Hash className="w-3 h-3 text-cyan-400" />
                      {t}
                    </span>
                  ))}
                </div>
              )}

              {/* Rich Markdown Rendered Body */}
              <div className="markdown-prose">{renderMarkdownBody(note.content)}</div>
            </div>
          ) : (
            /* Neural Backlinks Graph View */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Outbound Links */}
              <div className="p-4 bg-slate-950/60 rounded-xl border border-slate-800">
                <div className="flex items-center gap-2 mb-3 text-cyan-400 font-semibold text-xs tracking-wider uppercase">
                  <ArrowUpRight className="w-4 h-4" />
                  <span>Links de Saída ({note.outbound_links.length})</span>
                </div>
                {note.outbound_links.length > 0 ? (
                  <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                    {note.outbound_links.map((link) => (
                      <button
                        key={link}
                        onClick={() => onNavigateNote(link)}
                        className="w-full flex items-center justify-between p-2.5 rounded-lg bg-slate-900 hover:bg-cyan-950/40 border border-slate-800 hover:border-cyan-500/40 text-xs text-left text-slate-200 hover:text-cyan-300 transition cursor-pointer"
                      >
                        <span className="truncate">[[{link}]]</span>
                        <ArrowUpRight className="w-3.5 h-3.5 opacity-60 flex-shrink-0 ml-2" />
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 italic">Nenhum link de saída detectado.</p>
                )}
              </div>

              {/* Inbound Backlinks */}
              <div className="p-4 bg-slate-950/60 rounded-xl border border-slate-800">
                <div className="flex items-center gap-2 mb-3 text-purple-400 font-semibold text-xs tracking-wider uppercase">
                  <ArrowDownLeft className="w-4 h-4" />
                  <span>Backlinks Conectados ({note.inbound_links.length})</span>
                </div>
                {note.inbound_links.length > 0 ? (
                  <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                    {note.inbound_links.map((link) => (
                      <button
                        key={link}
                        onClick={() => onNavigateNote(link)}
                        className="w-full flex items-center justify-between p-2.5 rounded-lg bg-slate-900 hover:bg-purple-950/40 border border-slate-800 hover:border-purple-500/40 text-xs text-left text-slate-200 hover:text-purple-300 transition cursor-pointer"
                      >
                        <span className="truncate">[[{link}]]</span>
                        <ArrowDownLeft className="w-3.5 h-3.5 opacity-60 flex-shrink-0 ml-2" />
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-slate-500 italic">Nenhuma outra nota aponta para esta ainda.</p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Footer info */}
        <div className="flex items-center justify-between px-6 py-3 border-t border-slate-800 bg-slate-950/70 text-xs text-slate-400">
          <span className="font-mono text-[11px] text-slate-500 truncate max-w-md">
            {note.path}
          </span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-medium text-slate-200 transition cursor-pointer"
          >
            Fechar Visualizador
          </button>
        </div>
      </div>
    </div>
  );
};

export default NoteDetailModal;
