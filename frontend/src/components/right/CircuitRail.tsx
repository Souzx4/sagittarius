import React from 'react';
import type { SkillStatus } from '../../types';
import { BrainCircuit, MailCheck, CalendarSync, Target, Cpu, Volume2, Zap } from 'lucide-react';

interface CircuitRailProps {
  skills: SkillStatus[];
  activeSkillIds: string[];
}

const ICON_MAP: Record<string, React.ReactNode> = {
  BrainCircuit: <BrainCircuit className="w-4 h-4" />,
  MailCheck: <MailCheck className="w-4 h-4" />,
  CalendarSync: <CalendarSync className="w-4 h-4" />,
  Target: <Target className="w-4 h-4" />,
  Cpu: <Cpu className="w-4 h-4" />,
  Volume2: <Volume2 className="w-4 h-4" />,
};

export const CircuitRail: React.FC<CircuitRailProps> = ({ skills, activeSkillIds }) => {
  return (
    <div className="flex flex-col bg-slate-900/80 border border-cyan-500/20 rounded-2xl p-4 backdrop-blur-md shadow-xl relative overflow-hidden">
      {/* Circuit Trace Background Effect */}
      <div className="absolute inset-0 pointer-events-none opacity-20">
        <svg className="w-full h-full" xmlns="http://www.w3.org/2000/svg">
          <pattern id="circuit-grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(56, 189, 248, 0.4)" strokeWidth="0.8" />
            <circle cx="0" cy="0" r="2" fill="rgba(56, 189, 248, 0.8)" />
          </pattern>
          <rect width="100%" height="100%" fill="url(#circuit-grid)" />
        </svg>
      </div>

      {/* Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800 z-10">
        <div className="flex items-center gap-2">
          <Zap className="w-4 h-4 text-cyan-400 animate-pulse" />
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
            Trilho de Circuitos de Habilidades
          </h3>
        </div>
        <span className="text-[10px] font-mono text-cyan-300 bg-cyan-950/60 px-2 py-0.5 rounded border border-cyan-500/30">
          {activeSkillIds.length > 0 ? `${activeSkillIds.length} ATIVOS` : 'STANDBY'}
        </span>
      </div>

      {/* Skills Grid */}
      <div className="grid grid-cols-2 gap-2 mt-3 z-10">
        {skills.map((skill) => {
          const isActive = activeSkillIds.includes(skill.id);

          return (
            <div
              key={skill.id}
              className={`relative p-2.5 rounded-xl border transition-all duration-300 flex flex-col justify-between ${
                isActive
                  ? 'bg-cyan-950/40 border-cyan-400 shadow-lg shadow-cyan-500/20 scale-[1.02]'
                  : 'bg-slate-950/50 border-slate-800/80 opacity-75 hover:opacity-100 hover:border-slate-700'
              }`}
            >
              {/* Electric indicator dot */}
              <div className="flex items-center justify-between mb-1">
                <span
                  className={`p-1.5 rounded-lg transition-colors ${
                    isActive
                      ? 'bg-cyan-500 text-slate-950 shadow-sm shadow-cyan-400'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {ICON_MAP[skill.icon] || <Zap className="w-4 h-4" />}
                </span>

                <div className="flex items-center gap-1">
                  <span
                    className={`w-1.5 h-1.5 rounded-full ${
                      isActive ? 'bg-cyan-400 animate-ping' : 'bg-slate-600'
                    }`}
                  />
                  <span
                    className={`text-[9px] font-mono uppercase ${
                      isActive ? 'text-cyan-300 font-bold' : 'text-slate-500'
                    }`}
                  >
                    {isActive ? 'EXEC' : 'IDLE'}
                  </span>
                </div>
              </div>

              <div>
                <h4
                  className={`text-xs font-bold truncate ${
                    isActive ? 'text-cyan-200' : 'text-slate-300'
                  }`}
                >
                  {skill.name}
                </h4>
                <p className="text-[9px] text-slate-400 line-clamp-1 mt-0.5">
                  {skill.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
