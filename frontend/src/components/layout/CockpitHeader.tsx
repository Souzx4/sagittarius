import React, { useState, useEffect } from 'react';
import type { SystemStatus } from '../../types';
import { Orbit, RefreshCw, Settings, HardDrive, Clock, Cpu, Sparkles, CheckCircle2 } from 'lucide-react';

interface CockpitHeaderProps {
  status: SystemStatus | null;
  onRescan: () => Promise<void>;
  onSwitchVault: (path: string) => Promise<void>;
  onSwitchModel?: (model: string) => Promise<void>;
  onOpenSettings: () => void;
}

export const CockpitHeader: React.FC<CockpitHeaderProps> = ({
  status,
  onRescan,
  onSwitchVault,
  onSwitchModel,
  onOpenSettings,
}) => {
  const [time, setTime] = useState('');
  const [isRescanning, setIsRescanning] = useState(false);

  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setTime(now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleRescanClick = async () => {
    setIsRescanning(true);
    try {
      await onRescan();
    } finally {
      setIsRescanning(false);
    }
  };

  const getVaultDisplayName = (path: string) => {
    const parts = path.replace(/\\/g, '/').split('/');
    return parts[parts.length - 1] || path;
  };

  return (
    <header className="flex flex-wrap items-center justify-between gap-3 px-6 py-3 bg-slate-950/80 border-b border-cyan-500/20 backdrop-blur-xl">
      {/* Brand & Emblem */}
      <div className="flex items-center gap-3">
        <div className="relative flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-600 via-purple-600 to-cyan-500 p-0.5 shadow-lg shadow-cyan-500/20">
          <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
            <Orbit className="w-5 h-5 text-cyan-400 animate-spin" style={{ animationDuration: '16s' }} />
          </div>
        </div>

        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-base font-black tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-purple-300 to-amber-300 uppercase">
              Sagittarius A*
            </h1>
            <span className="px-1.5 py-0.2 rounded text-[9px] font-mono font-bold bg-cyan-950 text-cyan-300 border border-cyan-800">
              v{status?.version || '1.0.0'}
            </span>
          </div>
          <p className="text-[10px] font-mono text-slate-400">
            Personal Agent Cockpit • 3D Second Brain Hub
          </p>
        </div>
      </div>

      {/* Telemetry Status Items */}
      <div className="flex items-center gap-3 text-xs">
        {/* Prominent Gemini API Connection Trigger */}
        {!status?.gemini_configured ? (
          <button
            onClick={onOpenSettings}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-gradient-to-r from-amber-500/25 via-purple-500/20 to-cyan-500/25 hover:from-amber-500/40 hover:to-cyan-500/40 border border-amber-400/60 hover:border-amber-300 text-amber-300 hover:text-white transition shadow-lg shadow-amber-500/10 cursor-pointer animate-pulse"
            title="Conectar chave de API do Gemini no Cockpit"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span className="font-bold text-[11px] tracking-wide">Conectar API do Gemini</span>
          </button>
        ) : (
          <button
            onClick={onOpenSettings}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-emerald-950/40 border border-emerald-500/30 hover:border-emerald-400 text-emerald-300 transition text-[11px] cursor-pointer"
            title="Google Gemini API conectada e ativa"
          >
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span className="font-semibold hidden md:inline">Gemini Conectado</span>
          </button>
        )}

        {/* System Health */}
        <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/80 border border-slate-800">
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
          <span className="text-[11px] font-mono text-slate-300 uppercase">
            SISTEMA {status?.status || 'ONLINE'}
          </span>
        </div>

        {/* Vault Switcher Dropdown */}
        <div className="flex items-center gap-2 px-3 py-1 rounded-xl bg-slate-900/80 border border-slate-800">
          <HardDrive className="w-3.5 h-3.5 text-cyan-400" />
          <select
            value={status?.active_vault || ''}
            onChange={(e) => onSwitchVault(e.target.value)}
            className="bg-transparent text-xs text-slate-200 focus:outline-none cursor-pointer max-w-[190px] truncate"
          >
            {status?.available_vaults.map((vp) => (
              <option key={vp} value={vp} className="bg-slate-900 text-slate-200">
                {getVaultDisplayName(vp)}
              </option>
            ))}
          </select>
        </div>

        {/* Gemini Reasoning Model Switcher */}
        <div className="hidden sm:flex items-center gap-2 px-2.5 py-1 rounded-xl bg-purple-950/40 border border-purple-500/30">
          <Cpu className="w-3.5 h-3.5 text-purple-400" />
          <select
            value={status?.gemini_model || 'gemini-4-argon'}
            onChange={(e) => onSwitchModel && onSwitchModel(e.target.value)}
            className="bg-transparent text-xs text-purple-200 focus:outline-none cursor-pointer max-w-[170px] truncate"
            title="Alterar modelo de raciocínio profundo"
          >
            {status?.available_models && status.available_models.length > 0 ? (
              status.available_models.map((m) => (
                <option key={m.id} value={m.id} className="bg-slate-900 text-purple-300">
                  {m.id === 'gemini-4-argon' ? '🌌' : m.id === 'gemini-3.8-flash' ? '⚡' : m.id === 'gemini-2.5-pro' ? '🧠' : '🚀'} {m.name}
                </option>
              ))
            ) : (
              <>
                <option value="gemini-4-argon" className="bg-slate-900 text-purple-300">🌌 Gemini 4 Argon</option>
                <option value="gemini-3.8-flash" className="bg-slate-900 text-purple-300">⚡ Gemini 3.8 Flash</option>
                <option value="gemini-2.5-pro" className="bg-slate-900 text-purple-300">🧠 Gemini 2.5 Pro</option>
                <option value="gemini-2.5-flash" className="bg-slate-900 text-purple-300">🚀 Gemini 2.5 Flash</option>
                <option value="gemini-3.1-pro-preview" className="bg-slate-900 text-purple-300">🔬 Gemini 3.1 Pro</option>
              </>
            )}
          </select>
        </div>

        {/* Rescan Button */}
        <button
          onClick={handleRescanClick}
          disabled={isRescanning}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-xs text-slate-300 hover:text-cyan-300 transition cursor-pointer"
          title="Reindexar Cofre Obsidian"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isRescanning ? 'animate-spin text-cyan-400' : ''}`} />
          <span className="hidden md:inline">{status?.total_notes_indexed || 0} Notas</span>
        </button>

        {/* Live Clock */}
        <div className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/80 border border-slate-800 font-mono text-slate-400 text-xs">
          <Clock className="w-3.5 h-3.5 text-slate-500" />
          <span>{time}</span>
        </div>

        {/* Settings Button */}
        <button
          onClick={onOpenSettings}
          className="p-2 rounded-xl bg-slate-900 hover:bg-cyan-950/60 border border-slate-800 hover:border-cyan-500/40 text-slate-300 hover:text-cyan-400 transition cursor-pointer"
          title="Configurações do Cockpit"
        >
          <Settings className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
};
