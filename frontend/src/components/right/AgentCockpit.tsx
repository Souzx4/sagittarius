import React from 'react';
import type { SkillStatus, ChatResponse } from '../../types';
import { CircuitRail } from './CircuitRail';
import { VoiceAssistant } from './VoiceAssistant';
import { Bot } from 'lucide-react';

interface AgentCockpitProps {
  skills: SkillStatus[];
  activeSkillIds: string[];
  onSendMessage: (msg: string, voiceEnabled: boolean, model?: string) => Promise<ChatResponse>;
  externalPrompt?: string | null;
  onClearExternalPrompt?: () => void;
  geminiModel?: string;
  ttsVoice?: string;
  onSwitchModel?: (model: string) => Promise<void>;
  onSwitchVoice?: (voice: string) => Promise<void>;
  availableModels?: Array<{ id: string; name: string; badge?: string; description?: string }>;
  availableVoices?: Array<{ id: string; name: string; accent?: string; description?: string }>;
}

export const AgentCockpit: React.FC<AgentCockpitProps> = ({
  skills,
  activeSkillIds,
  onSendMessage,
  externalPrompt,
  onClearExternalPrompt,
  geminiModel = 'gemini-4-argon',
  ttsVoice = 'pt-BR-AntonioNeural',
  onSwitchModel,
  onSwitchVoice,
  availableModels,
  availableVoices,
}) => {
  return (
    <div className="flex flex-col h-full space-y-4">
      {/* Header with Quick Model Selector */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <Bot className="w-4 h-4 text-purple-400" />
          <h2 className="text-xs font-mono font-bold tracking-widest text-slate-300 uppercase">
            J.A.R.V.I.S. HUD
          </h2>
        </div>

        {/* Model Selector Pill */}
        <div className="flex items-center gap-1.5">
          <select
            value={geminiModel}
            onChange={(e) => onSwitchModel && onSwitchModel(e.target.value)}
            className="text-[10px] font-mono text-purple-200 bg-purple-950/80 px-2 py-0.5 rounded border border-purple-500/40 focus:outline-none cursor-pointer hover:border-purple-400 transition"
            title="Selecionar modelo de raciocínio profundo"
          >
            {availableModels && availableModels.length > 0 ? (
              availableModels.map((m) => (
                <option key={m.id} value={m.id} className="bg-slate-900 text-purple-300">
                  {m.id === 'gemini-4-argon' ? '🌌' : m.id === 'gemini-3.8-flash' ? '⚡' : m.id === 'gemini-2.5-pro' ? '🧠' : '🚀'} {m.name}
                </option>
              ))
            ) : (
              <>
                <option value="gemini-4-argon">🌌 Gemini 4 Argon (Max Raciocínio)</option>
                <option value="gemini-3.8-flash">⚡ Gemini 3.8 Flash (Híbrido)</option>
                <option value="gemini-2.5-pro">🧠 Gemini 2.5 Pro (Deep)</option>
                <option value="gemini-2.5-flash">🚀 Gemini 2.5 Flash (Padrão)</option>
                <option value="gemini-3.1-pro-preview">🔬 Gemini 3.1 Pro (Preview)</option>
              </>
            )}
          </select>
        </div>
      </div>

      {/* Component 1: Reactive Circuit Rail */}
      <CircuitRail skills={skills} activeSkillIds={activeSkillIds} />

      {/* Component 2: Voice & Text Assistant */}
      <div className="flex-1 min-h-[380px]">
        <VoiceAssistant
          onSendMessage={onSendMessage}
          externalPrompt={externalPrompt}
          onClearExternalPrompt={onClearExternalPrompt}
          geminiModel={geminiModel}
          ttsVoice={ttsVoice}
          onSwitchVoice={onSwitchVoice}
          availableVoices={availableVoices}
        />
      </div>
    </div>
  );
};
