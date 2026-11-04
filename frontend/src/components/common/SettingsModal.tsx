import React, { useState } from 'react';
import type { SystemStatus } from '../../types';
import { api } from '../../services/api';
import { Settings, X, Key, Cpu, Folder, Check, Volume2, Play } from 'lucide-react';

interface SettingsModalProps {
  status: SystemStatus | null;
  isOpen: boolean;
  onClose: () => void;
  onSave: (config: {
    gemini_api_key?: string;
    gemini_model?: string;
    tts_voice?: string;
    active_vault?: string;
  }) => Promise<void>;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  status,
  isOpen,
  onClose,
  onSave,
}) => {
  const [apiKey, setApiKey] = useState('');
  const [model, setModel] = useState(status?.gemini_model || 'gemini-2.5-flash');
  const [voice, setVoice] = useState(status?.tts_voice || 'pt-BR-AntonioNeural');
  const [vaultPath, setVaultPath] = useState(status?.active_vault || '');
  const [isSaving, setIsSaving] = useState(false);
  const [isTestingVoice, setIsTestingVoice] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  if (!isOpen) return null;

  const handleTestVoice = async () => {
    setIsTestingVoice(true);
    try {
      const sampleText =
        voice.includes('en-GB')
          ? 'Operational systems calibrated, Mr. Stark. Ready for your instructions.'
          : 'Sistemas calibrados, senhor. Todos os módulos J.A.R.V.I.S. estão operacionais.';
      const blob = await api.tts(sampleText, voice);
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      audio.onended = () => {
        setIsTestingVoice(false);
        URL.revokeObjectURL(url);
      };
      audio.onerror = () => {
        setIsTestingVoice(false);
        URL.revokeObjectURL(url);
      };
      await audio.play();
    } catch (e) {
      console.warn('Voice preview error:', e);
      setIsTestingVoice(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveSuccess(false);

    try {
      await onSave({
        gemini_api_key: apiKey ? apiKey.trim() : undefined,
        gemini_model: model,
        tts_voice: voice,
        active_vault: vaultPath,
      });
      setSaveSuccess(true);
      setTimeout(() => {
        setSaveSuccess(false);
        onClose();
      }, 1200);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-150">
      <div className="relative w-full max-w-lg bg-slate-900 border border-cyan-500/30 rounded-2xl p-6 shadow-2xl shadow-cyan-950/50 space-y-5 text-slate-100 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-cyan-500/10 text-cyan-400">
              <Settings className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-sm font-bold uppercase tracking-wider text-slate-100">
                Configurações do Sagittarius Cockpit
              </h3>
              <p className="text-[11px] text-slate-400">Motor Gemini, Voz J.A.R.V.I.S. & Segundo Cérebro</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Gemini API Key */}
          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 font-semibold text-slate-300">
              <Key className="w-3.5 h-3.5 text-cyan-400" />
              <span>Google Gemini API Key</span>
            </label>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={status?.gemini_configured ? '•••••••••••••••••••••••• (Já configurada no backend)' : 'AIzaSy... (Insira sua chave)'}
              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400"
            />
            <p className="text-[10px] text-slate-500">
              {status?.gemini_configured
                ? '✓ Chave ativa no backend. Digite apenas se desejar substituí-la.'
                : 'Insira sua chave para habilitar o Gemini 4 Argon, 3.8 Flash ou 2.5 Pro via Google GenAI SDK.'}
            </p>
          </div>

          {/* Gemini Model Selector */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-1.5 font-semibold text-slate-300">
                <Cpu className="w-3.5 h-3.5 text-purple-400" />
                <span>Modelo de Inteligência & Raciocínio</span>
              </label>
              <span className="text-[10px] font-mono text-purple-400 bg-purple-950/60 px-2 py-0.5 rounded border border-purple-800">
                Deep Reasoning
              </span>
            </div>
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-purple-400 cursor-pointer"
            >
              {status?.available_models && status.available_models.length > 0 ? (
                status.available_models.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.id === 'gemini-4-argon' ? '🌌' : m.id === 'gemini-3.8-flash' ? '⚡' : m.id === 'gemini-2.5-pro' ? '🧠' : '🚀'} {m.name} ({m.badge})
                  </option>
                ))
              ) : (
                <>
                  <option value="gemini-4-argon">🌌 Gemini 4 Argon (Raciocínio Máximo de Próxima Geração)</option>
                  <option value="gemini-3.8-flash">⚡ Gemini 3.8 Flash (Raciocínio Híbrido & Dynamic Thinking)</option>
                  <option value="gemini-2.5-pro">🧠 Gemini 2.5 Pro (Deep Reasoning & Código de Elite)</option>
                  <option value="gemini-2.5-flash">🚀 Gemini 2.5 Flash (Ultrarrápido & Multimodal)</option>
                  <option value="gemini-3.1-pro-preview">🔬 Gemini 3.1 Pro Preview (Prévia Avançada)</option>
                </>
              )}
            </select>
            <p className="text-[10px] text-slate-500">
              {model === 'gemini-4-argon' && '✨ Modelo flagship experimental com resolução cognitiva ultra-profunda.'}
              {model === 'gemini-3.8-flash' && '⚡ Dynamic thinking em alta taxa de geração e latência reduzida.'}
              {model === 'gemini-2.5-pro' && '🧠 Raciocínio cirúrgico para arquitetura de software, Clean Code e diagnósticos.'}
              {model === 'gemini-2.5-flash' && '🚀 Execução rápida balanceada para consultas cotidianas.'}
              {model === 'gemini-3.1-pro-preview' && '🔬 Versão preview para tarefas cognitivas de ponta.'}
            </p>
          </div>

          {/* J.A.R.V.I.S. Voice Persona Selector */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-1.5 font-semibold text-slate-300">
                <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
                <span>Voz Neural & Persona J.A.R.V.I.S. (Edge-TTS)</span>
              </label>
              <button
                type="button"
                onClick={handleTestVoice}
                disabled={isTestingVoice}
                className="flex items-center gap-1 text-[10px] font-mono text-cyan-300 hover:text-cyan-200 bg-cyan-950/80 hover:bg-cyan-900/80 px-2 py-0.5 rounded border border-cyan-800 transition cursor-pointer"
              >
                <Play className="w-2.5 h-2.5" />
                <span>{isTestingVoice ? 'Reproduzindo...' : 'Ouvir Exemplo'}</span>
              </button>
            </div>
            <select
              value={voice}
              onChange={(e) => setVoice(e.target.value)}
              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-200 focus:outline-none focus:border-cyan-400 cursor-pointer"
            >
              {status?.available_voices && status.available_voices.length > 0 ? (
                status.available_voices.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name}
                  </option>
                ))
              ) : (
                <>
                  <option value="pt-BR-AntonioNeural">J.A.R.V.I.S. (Português Brasil - Dublador Clássico / Masculino Elegante)</option>
                  <option value="en-GB-RyanNeural">J.A.R.V.I.S. Original (British English / Paul Bettany Style)</option>
                  <option value="pt-BR-FranciscaNeural">F.R.I.D.A.Y. (Português Brasil - Feminino Executivo)</option>
                  <option value="pt-BR-ThalitaMultilingualNeural">Samantha (Português Brasil - Conversacional Natural)</option>
                </>
              )}
            </select>
          </div>

          {/* Active Vault Path */}
          <div className="space-y-1.5">
            <label className="flex items-center gap-1.5 font-semibold text-slate-300">
              <Folder className="w-3.5 h-3.5 text-amber-400" />
              <span>Diretório do Cofre Obsidian Ativo</span>
            </label>
            <input
              type="text"
              value={vaultPath}
              onChange={(e) => setVaultPath(e.target.value)}
              placeholder="C:\Caminho\Para\Seu\Obsidian\Vault"
              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-400"
            />
            {status?.available_vaults && status.available_vaults.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-1">
                <span className="text-[10px] text-slate-500">Cofres detectados:</span>
                {status.available_vaults.map((vp) => (
                  <button
                    key={vp}
                    type="button"
                    onClick={() => setVaultPath(vp)}
                    className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer"
                  >
                    {vp.replace(/\\/g, '/').split('/').pop()}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-between pt-3 border-t border-slate-800">
            {saveSuccess ? (
              <span className="flex items-center gap-1 text-emerald-400 font-semibold text-xs animate-in fade-in">
                <Check className="w-4 h-4" /> Configurações atualizadas!
              </span>
            ) : (
              <span />
            )}

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-slate-400 hover:text-white transition cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={isSaving}
                className="px-5 py-2 rounded-xl bg-gradient-to-r from-cyan-500 to-purple-600 hover:from-cyan-400 hover:to-purple-500 font-bold text-slate-950 transition shadow-lg shadow-cyan-500/20 cursor-pointer"
              >
                {isSaving ? 'Salvando...' : 'Salvar Alterações'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
