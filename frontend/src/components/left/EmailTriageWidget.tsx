import React, { useState } from 'react';
import type { EmailItem } from '../../types';
import { Mail, CheckCircle, Archive, Sparkles } from 'lucide-react';

interface EmailTriageProps {
  emails: EmailItem[];
  onAction: (id: string, action: 'mark_read' | 'archive' | 'draft_reply', reply?: string) => Promise<void>;
}

export const EmailTriageWidget: React.FC<EmailTriageProps> = ({ emails, onAction }) => {
  const [filter, setFilter] = useState<string>('all');
  const [expandedId, setExpandedId] = useState<string | null>(emails[0]?.id || null);
  const [loadingId, setLoadingId] = useState<string | null>(null);

  const filteredEmails = emails.filter((e) => {
    if (filter === 'all') return true;
    if (filter === 'urgent') return e.urgency_score >= 8;
    return e.category === filter;
  });

  const handleAction = async (id: string, action: 'mark_read' | 'archive' | 'draft_reply') => {
    setLoadingId(id);
    try {
      await onAction(id, action);
    } finally {
      setLoadingId(null);
    }
  };

  const getUrgencyBadge = (score: number) => {
    if (score >= 9) {
      return <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40">CRÍTICO {score}/10</span>;
    }
    if (score >= 7) {
      return <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">URGENTE {score}/10</span>;
    }
    return <span className="px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-cyan-500/20 text-cyan-300 border border-cyan-500/30">INFO {score}/10</span>;
  };

  return (
    <div className="flex flex-col bg-slate-900/80 border border-cyan-500/20 rounded-2xl p-4 backdrop-blur-md shadow-xl">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <span className="p-1.5 rounded-lg bg-cyan-500/10 text-cyan-400">
            <Mail className="w-4 h-4" />
          </span>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
            Triagem IA de E-mails
          </h3>
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1 text-[10px]">
          {(['all', 'urgent', 'action_required', 'briefing'] as const).map((cat) => (
            <button
              key={cat}
              onClick={() => setFilter(cat)}
              className={`px-2 py-0.5 rounded-md transition capitalize cursor-pointer ${
                filter === cat
                  ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 font-semibold'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {cat === 'all' ? 'Todos' : cat === 'urgent' ? 'Críticos' : cat === 'action_required' ? 'Ações' : 'Briefing'}
            </button>
          ))}
        </div>
      </div>

      {/* Email List */}
      <div className="space-y-2 mt-3 max-h-[300px] overflow-y-auto pr-1">
        {filteredEmails.length === 0 ? (
          <div className="text-center py-6 text-xs text-slate-500 italic">
            Caixa de entrada limpa. Nenhuma pendência nesta categoria.
          </div>
        ) : (
          filteredEmails.map((email) => {
            const isExpanded = expandedId === email.id;
            return (
              <div
                key={email.id}
                className={`p-3 rounded-xl border transition-all ${
                  isExpanded
                    ? 'bg-slate-950/90 border-cyan-500/40 shadow-lg'
                    : 'bg-slate-950/40 border-slate-800/80 hover:border-slate-700'
                }`}
              >
                <div
                  className="flex items-start justify-between gap-2 cursor-pointer"
                  onClick={() => setExpandedId(isExpanded ? null : email.id)}
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      {getUrgencyBadge(email.urgency_score)}
                      <span className="text-[11px] text-slate-400 truncate">{email.sender_name}</span>
                      <span className="text-[10px] text-slate-500 ml-auto whitespace-nowrap">{email.timestamp}</span>
                    </div>
                    <h4 className="text-xs font-semibold text-slate-100 truncate">{email.subject}</h4>
                  </div>
                </div>

                {isExpanded && (
                  <div className="mt-3 pt-3 border-t border-slate-800/80 text-xs space-y-2 animate-in fade-in duration-150">
                    {/* AI Diagnostics Box */}
                    <div className="p-2.5 rounded-lg bg-cyan-950/30 border border-cyan-800/40 text-cyan-200">
                      <div className="flex items-center gap-1.5 font-bold text-[11px] mb-1 text-cyan-400">
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>Diagnóstico do Sagittarius</span>
                      </div>
                      <p className="text-[11px] leading-relaxed text-slate-300">{email.ai_summary}</p>
                      <div className="mt-2 text-[10px] text-cyan-300 font-medium">
                        💡 <span className="font-semibold">Ação Recomendada:</span> {email.recommended_action}
                      </div>
                    </div>

                    {/* Draft response preview if generated */}
                    {email.drafted_response && (
                      <div className="p-2 rounded bg-slate-900 border border-slate-700 text-[11px] text-slate-300 font-mono">
                        <span className="text-amber-400 font-bold block mb-1">✓ Rascunho Preparado:</span>
                        {email.drafted_response}
                      </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        disabled={loadingId === email.id}
                        onClick={() => handleAction(email.id, 'draft_reply')}
                        className="flex-1 flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 text-[11px] font-semibold transition cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>Rascunho IA</span>
                      </button>

                      <button
                        disabled={loadingId === email.id}
                        onClick={() => handleAction(email.id, 'mark_read')}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] transition cursor-pointer"
                        title="Marcar como Lido"
                      >
                        <CheckCircle className="w-3.5 h-3.5" />
                      </button>

                      <button
                        disabled={loadingId === email.id}
                        onClick={() => handleAction(email.id, 'archive')}
                        className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] transition cursor-pointer"
                        title="Arquivar"
                      >
                        <Archive className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
