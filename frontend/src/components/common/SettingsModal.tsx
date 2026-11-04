import React, { useState } from 'react';
import type { SystemStatus } from '../../types';
import { api } from '../../services/api';
import { Settings, X, Key, Cpu, Folder, Check, Volume2, Play, Sparkles, ExternalLink, ShieldCheck, AlertCircle, Eye, EyeOff, Loader2 } from 'lucide-react';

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
  const [showApiKey, setShowApiKey] = useState(false);
  const [model, setModel] = useState(status?.gemini_model || 'gemini-4-argon');
  const [voice, setVoice] = useState(status?.tts_voice || 'pt-BR-AntonioNeural');
  const [vaultPath, setVaultPath] = useState(status?.active_vault || '');
  const [isSaving, setIsSaving] = useState(false);
  const [isTestingVoice, setIsTestingVoice] = useState(false);
  const [isTestingGemini, setIsTestingGemini] = useState(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string; latency_ms?: number } | null>(null);
  const [saveSuccess, setSaveSuccess] = useState(false);

  if (!isOpen) return null;

  const handleTestGeminiKey = async () => {
    setIsTestingGemini(true);
    setTestResult(null);
    try {
      const res = await api.testGemini(apiKey ? apiKey.trim() : undefined, model);
      setTestResult(res);
    } catch (err: any) {
      setTestResult({
        success: false,
        message: err?.message || 'Falha ao conectar com o serviço de validação do Gemini.',
      });
    } finally {
      setIsTestingGemini(false);
    }
  };

  const handleTestVoice = async () => {
    setIsTestingVoice(true);
    try {
      const sampleText =
        voice.includes('en-GB')
          ? 'Operational systems calibrated, Mr. Stark. Ready for your instructions.'
          : 'Sistemas calibrados, senhor. Todos os módulos Jarvis estão operacionais.';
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
      <div className="relative w-full max-w-xl bg-slate-900 border border-cyan-500/30 rounded-2xl p-6 shadow-2xl shadow-cyan-950/50 space-y-5 text-slate-100 max-h-[90vh] overflow-y-auto">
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
              <p className="text-[11px] text-slate-400">Motor Gemini, Voz Jarvis & Segundo Cérebro</p>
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
        <form onSubmit={handleSubmit} className="space-y-5 text-xs">
          {/* Prominent Gemini API Connection Card */}
          <div className="p-4 rounded-xl bg-slate-950/90 border border-cyan-500/30 space-y-3 shadow-inner">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-cyan-400 animate-pulse" />
                <span className="text-xs font-bold uppercase tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-purple-300 to-amber-300">
                  Conexão com a Google Gemini API
                </span>
              </div>

              {status?.gemini_configured ? (
                <span className="flex items-center gap-1 text-[10px] font-mono font-bold text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-800">
                  <ShieldCheck className="w-3 h-3" />
                  API Conectada (.env ativo)
                </span>
              ) : (
                <span className="flex items-center gap-1 text-[10px] font-mono font-bold text-amber-400 bg-amber-950/80 px-2 py-0.5 rounded border border-amber-800">
                  <AlertCircle className="w-3 h-3" />
                  API Pendente (Modo Local)
                </span>
              )}
            </div>

            {/* Step-by-Step Instructions */}
            <div className="p-2.5 rounded-lg bg-slate-900/80 border border-slate-800/80 text-[11px] text-slate-300 space-y-1">
              <p className="font-semibold text-slate-200">Como obter sua chave em 3 passos simples:</p>
              <ol className="list-decimal list-inside space-y-0.5 text-slate-400">
                <li>
                  Acesse o{' '}
                  <a
                    href="https://aistudio.google.com/app/apikey"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-0.5 text-cyan-400 hover:text-cyan-300 underline font-medium"
                  >
                    Google AI Studio <ExternalLink className="w-2.5 h-2.5" />
                  </a>{' '}
                  e gere uma chave gratuita.
                </li>
                <li>Cole a chave no campo abaixo (inicia com <code className="text-cyan-300">AIzaSy...</code>).</li>
                <li>Clique em <strong>Testar Conexão</strong> e depois em <strong>Salvar Alterações</strong> para gravá-la no <code className="text-cyan-300">.env</code>.</li>
              </ol>
            </div>

            {/* Input & Test Button */}
            <div className="space-y-1.5">
              <label className="flex items-center justify-between font-semibold text-slate-300">
                <span className="flex items-center gap-1.5">
                  <Key className="w-3.5 h-3.5 text-cyan-400" />
                  <span>Google Gemini API Key</span>
                </span>
                <button
                  type="button"
                  onClick={() => setShowApiKey(!showApiKey)}
                  className="text-[10px] text-slate-400 hover:text-slate-200 flex items-center gap-1 cursor-pointer"
                >
                  {showApiKey ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                  <span>{showApiKey ? 'Ocultar' : 'Exibir'}</span>
                </button>
              </label>

              <div className="flex gap-2">
                <input
                  type={showApiKey ? 'text' : 'password'}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder={
                    status?.gemini_configured
                      ? '•••••••••••••••••••••••• (Já salva no .env)'
                      : 'AIzaSy... (Cole sua chave do Google AI Studio)'
                  }
                  className="flex-1 px-3 py-2 bg-slate-900 border border-slate-700/80 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400 font-mono text-xs"
                />

                <button
                  type="button"
                  onClick={handleTestGeminiKey}
                  disabled={isTestingGemini}
                  className="px-3 py-2 rounded-xl bg-cyan-950/80 hover:bg-cyan-900 border border-cyan-800 text-cyan-300 hover:text-cyan-200 font-bold transition flex items-center gap-1.5 cursor-pointer text-xs whitespace-nowrap"
                  title="Testar ping em tempo real com a API do Gemini"
                >
                  {isTestingGemini ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Testando...</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                      <span>Testar Conexão</span>
                    </>
                  )}
                </button>
              </div>

              {/* Test Result Feedback Alert */}
              {testResult && (
                <div
                  className={`p-2 rounded-lg text-[11px] font-mono border flex items-start gap-1.5 animate-in fade-in ${
                    testResult.success
                      ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                      : 'bg-rose-950/60 border-rose-500/40 text-rose-300'
                  }`}
                >
                  {testResult.success ? (
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <span className="font-bold">{testResult.success ? 'Sucesso: ' : 'Falha: '}</span>
                    <span>{testResult.message}</span>
                  </div>
                </div>
              )}
            </div>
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

          {/* Jarvis Voice Persona Selector */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-1.5 font-semibold text-slate-300">
                <Volume2 className="w-3.5 h-3.5 text-cyan-400" />
                <span>Voz Neural & Persona Jarvis (Edge-TTS)</span>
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
                  <option value="pt-BR-AntonioNeural">Jarvis (Português Brasil - Dublador Clássico / Masculino Elegante)</option>
                  <option value="en-GB-RyanNeural">Jarvis Original (British English / Paul Bettany Style)</option>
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
              className="w-full px-3 py-2 bg-slate-950 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:border-amber-400 font-mono text-xs"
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
                <Check className="w-4 h-4" /> Configurações salvas no .env e ativas!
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
                {isSaving ? 'Salvando...' : 'Salvar Alterações (.env)'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
