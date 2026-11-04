import React, { useState } from 'react';
import type { OKRItem } from '../../types';
import { Target, ChevronDown, ChevronUp } from 'lucide-react';

interface OkrWidgetProps {
  okrs: OKRItem[];
  onUpdateKR: (krId: string, newValue: number) => Promise<void>;
}

export const OkrTrackerWidget: React.FC<OkrWidgetProps> = ({ okrs, onUpdateKR }) => {
  const [expandedId, setExpandedId] = useState<string | null>(okrs[0]?.id || null);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'on_track':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
            ON TRACK
          </span>
        );
      case 'at_risk':
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40">
            AT RISK
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-rose-500/20 text-rose-300 border border-rose-500/40">
            CRITICAL
          </span>
        );
    }
  };

  const getProgressBarColor = (progress: number) => {
    if (progress >= 80) return 'from-emerald-500 to-cyan-400';
    if (progress >= 60) return 'from-amber-500 to-yellow-400';
    return 'from-rose-500 to-amber-500';
  };

  return (
    <div className="flex flex-col bg-slate-900/80 border border-cyan-500/20 rounded-2xl p-4 backdrop-blur-md shadow-xl">
      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <span className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400">
            <Target className="w-4 h-4" />
          </span>
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
            Objetivos & OKRs Estratégicos
          </h3>
        </div>
        <span className="text-[10px] font-mono text-slate-400 bg-slate-950 px-2 py-0.5 rounded border border-slate-800">
          Q1 2026
        </span>
      </div>

      {/* OKRs List */}
      <div className="space-y-3 mt-3 max-h-[300px] overflow-y-auto pr-1">
        {okrs.map((okr) => {
          const isExpanded = expandedId === okr.id;

          return (
            <div
              key={okr.id}
              className={`p-3 rounded-xl border transition-all ${
                isExpanded
                  ? 'bg-slate-950/90 border-emerald-500/40 shadow-lg'
                  : 'bg-slate-950/40 border-slate-800/80 hover:border-slate-700'
              }`}
            >
              <div
                className="cursor-pointer"
                onClick={() => setExpandedId(isExpanded ? null : okr.id)}
              >
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  {getStatusBadge(okr.status)}
                  <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-slate-200">
                    <span>{okr.progress}%</span>
                    {isExpanded ? (
                      <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                    )}
                  </div>
                </div>

                <h4 className="text-xs font-semibold text-slate-100 line-clamp-1">{okr.title}</h4>

                {/* Animated Gradient Progress Bar */}
                <div className="w-full h-1.5 bg-slate-800 rounded-full mt-2 overflow-hidden">
                  <div
                    className={`h-full bg-gradient-to-r ${getProgressBarColor(okr.progress)} transition-all duration-700`}
                    style={{ width: `${Math.min(100, okr.progress)}%` }}
                  />
                </div>
              </div>

              {/* Key Results Breakdown */}
              {isExpanded && (
                <div className="mt-3 pt-3 border-t border-slate-800/80 space-y-2.5 animate-in fade-in duration-150">
                  {okr.key_results.map((kr) => (
                    <div key={kr.id} className="text-xs space-y-1">
                      <div className="flex items-center justify-between text-[11px] text-slate-300">
                        <span className="truncate max-w-[210px]">{kr.title}</span>
                        <span className="font-mono font-semibold text-emerald-400">
                          {kr.current} / {kr.target} {kr.unit} ({kr.progress}%)
                        </span>
                      </div>

                      {/* Interactive Progress Slider */}
                      <div className="flex items-center gap-2">
                        <input
                          type="range"
                          min="0"
                          max={kr.target * 1.2 || 100}
                          step={kr.unit === 's' ? '0.05' : '1'}
                          value={kr.current}
                          onChange={(e) => onUpdateKR(kr.id, parseFloat(e.target.value))}
                          className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-emerald-400"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
