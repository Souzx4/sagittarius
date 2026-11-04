import React, { useState, useEffect, useCallback } from 'react';
import { api } from './services/api';
import type {
  GraphResponse,
  NoteDetail,
  EmailItem,
  CalendarEvent,
  OKRItem,
  SkillStatus,
  SystemStatus,
  ChatResponse,
} from './types';
import { CockpitHeader } from './components/layout/CockpitHeader';
import { ProductivityDeck } from './components/left/ProductivityDeck';
import { SagittariusAStar } from './components/center/SagittariusAStar';
import { NoteDetailModal } from './components/center/NoteDetailModal';
import { AgentCockpit } from './components/right/AgentCockpit';
import { SettingsModal } from './components/common/SettingsModal';
import { Layers, Orbit, Bot } from 'lucide-react';

export const App: React.FC = () => {
  // State
  const [graphData, setGraphData] = useState<GraphResponse | null>(null);
  const [selectedNote, setSelectedNote] = useState<NoteDetail | null>(null);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);
  const [emails, setEmails] = useState<EmailItem[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [okrs, setOkrs] = useState<OKRItem[]>([]);
  const [skills, setSkills] = useState<SkillStatus[]>([]);
  const [activeSkillIds, setActiveSkillIds] = useState<string[]>([]);
  const [status, setStatus] = useState<SystemStatus | null>(null);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [externalPrompt, setExternalPrompt] = useState<string | null>(null);
  const [mobileTab, setMobileTab] = useState<'productivity' | 'orbit' | 'assistant'>('orbit');

  // Load Initial Data
  const loadInitialData = useCallback(async () => {
    try {
      const [gData, eData, cData, oData, sData, stData] = await Promise.all([
        api.getGraph(),
        api.getEmails(),
        api.getCalendarEvents(),
        api.getOKRs(),
        api.getSkills(),
        api.getStatus(),
      ]);

      setGraphData(gData);
      setEmails(eData);
      setEvents(cData);
      setOkrs(oData);
      setSkills(sData);
      setStatus(stData);
    } catch (err) {
      console.error('Error loading cockpit data:', err);
    }
  }, []);

  useEffect(() => {
    loadInitialData();
  }, [loadInitialData]);

  // Handle Note Selection (Click on 3D accretion particle)
  const handleSelectNote = async (noteId: string) => {
    setSelectedNoteId(noteId);
    try {
      const detail = await api.getNoteDetail(noteId);
      setSelectedNote(detail);
    } catch (err) {
      console.error('Error fetching note detail:', err);
    }
  };

  // Handle Email Action
  const handleEmailAction = async (
    id: string,
    action: 'mark_read' | 'archive' | 'draft_reply',
    reply?: string
  ) => {
    try {
      const updated = await api.emailAction(id, action, reply);
      setEmails((prev) =>
        prev.map((e) => (e.id === id ? updated : e)).filter((e) => !e.is_archived)
      );
    } catch (err) {
      console.error('Error updating email action:', err);
    }
  };

  // Handle Calendar Add
  const handleAddCalendarEvent = async (eventData: {
    title: string;
    start_time: string;
    end_time: string;
    category: string;
  }) => {
    try {
      const created = await api.addCalendarEvent(eventData);
      setEvents((prev) => [...prev, created]);
    } catch (err) {
      console.error('Error creating calendar event:', err);
    }
  };

  // Handle OKR Update
  const handleUpdateKR = async (krId: string, newValue: number) => {
    try {
      const updatedOkr = await api.updateOKR(krId, newValue);
      setOkrs((prev) => prev.map((o) => (o.id === updatedOkr.id ? updatedOkr : o)));
    } catch (err) {
      console.error('Error updating OKR:', err);
    }
  };

  // Handle Send Chat Message & Activate Circuit Rail
  const handleSendMessage = async (
    msg: string,
    voiceEnabled: boolean,
    model?: string
  ): Promise<ChatResponse> => {
    try {
      const res = await api.chat(msg, [], voiceEnabled, model || status?.gemini_model);

      // Light up skills on the circuit rail
      if (res.active_skills && res.active_skills.length > 0) {
        setActiveSkillIds(res.active_skills);
        // Keep active for 6 seconds, then reset to idle
        setTimeout(() => {
          setActiveSkillIds([]);
        }, 6000);
      }

      return res;
    } catch (err) {
      throw err;
    }
  };

  // Switch Active Reasoning Model
  const handleSwitchModel = async (newModel: string) => {
    try {
      const updated = await api.updateConfig({ gemini_model: newModel });
      setStatus(updated);
    } catch (err) {
      console.error('Error switching Gemini reasoning model:', err);
    }
  };

  // Switch Active Voice Persona
  const handleSwitchVoice = async (newVoice: string) => {
    try {
      const updated = await api.updateConfig({ tts_voice: newVoice });
      setStatus(updated);
    } catch (err) {
      console.error('Error switching TTS voice:', err);
    }
  };

  // Rescan Vault
  const handleRescan = async () => {
    try {
      await api.rescanVault();
      const [gData, stData] = await Promise.all([api.getGraph(), api.getStatus()]);
      setGraphData(gData);
      setStatus(stData);
    } catch (err) {
      console.error('Error rescanning vault:', err);
    }
  };

  // Switch Active Vault
  const handleSwitchVault = async (path: string) => {
    try {
      await api.switchVault(path);
      const [gData, stData] = await Promise.all([api.getGraph(), api.getStatus()]);
      setGraphData(gData);
      setStatus(stData);
    } catch (err) {
      console.error('Error switching vault:', err);
    }
  };

  // Save Settings
  const handleSaveSettings = async (cfg: {
    gemini_api_key?: string;
    gemini_model?: string;
    tts_voice?: string;
    active_vault?: string;
  }) => {
    try {
      const updatedStatus = await api.updateConfig(cfg);
      setStatus(updatedStatus);
      if (cfg.active_vault && cfg.active_vault !== status?.active_vault) {
        const gData = await api.getGraph();
        setGraphData(gData);
      }
    } catch (err) {
      console.error('Error saving settings:', err);
    }
  };

  return (
    <div className="flex flex-col h-screen w-screen bg-[#030712] text-slate-100 overflow-hidden font-sans select-none">
      {/* Top Cockpit Header */}
      <CockpitHeader
        status={status}
        onRescan={handleRescan}
        onSwitchVault={handleSwitchVault}
        onSwitchModel={handleSwitchModel}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      {/* Mobile Tab Selector */}
      <div className="md:hidden flex items-center justify-around border-b border-slate-800 bg-slate-950 p-2 text-xs">
        <button
          onClick={() => setMobileTab('productivity')}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-lg ${
            mobileTab === 'productivity' ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-400'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Produtividade</span>
        </button>
        <button
          onClick={() => setMobileTab('orbit')}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-lg ${
            mobileTab === 'orbit' ? 'bg-cyan-500/20 text-cyan-300' : 'text-slate-400'
          }`}
        >
          <Orbit className="w-3.5 h-3.5" />
          <span>Sagittarius A*</span>
        </button>
        <button
          onClick={() => setMobileTab('assistant')}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-lg ${
            mobileTab === 'assistant' ? 'bg-purple-500/20 text-purple-300' : 'text-slate-400'
          }`}
        >
          <Bot className="w-3.5 h-3.5" />
          <span>Assistente IA</span>
        </button>
      </div>

      {/* Main 3-Column Cockpit Workspace */}
      <main className="flex-1 grid grid-cols-1 md:grid-cols-12 gap-3 p-3 overflow-hidden">
        {/* Left Column: Productivity Deck (3 cols on desktop) */}
        <div
          className={`md:col-span-3 h-full overflow-hidden ${
            mobileTab !== 'productivity' ? 'hidden md:block' : 'block'
          }`}
        >
          <ProductivityDeck
            emails={emails}
            events={events}
            okrs={okrs}
            onEmailAction={handleEmailAction}
            onAddEvent={handleAddCalendarEvent}
            onUpdateKR={handleUpdateKR}
          />
        </div>

        {/* Center Column: 3D Sagittarius A* Accretion Disk (6 cols on desktop) */}
        <div
          className={`md:col-span-6 h-full flex flex-col overflow-hidden relative ${
            mobileTab !== 'orbit' ? 'hidden md:flex' : 'flex'
          }`}
        >
          <SagittariusAStar
            graphData={graphData}
            onSelectNote={handleSelectNote}
            selectedNoteId={selectedNoteId}
          />
        </div>

        {/* Right Column: Voice AI & Reactive Circuit Rail (3 cols on desktop) */}
        <div
          className={`md:col-span-3 h-full overflow-hidden ${
            mobileTab !== 'assistant' ? 'hidden md:block' : 'block'
          }`}
        >
          <AgentCockpit
            skills={skills}
            activeSkillIds={activeSkillIds}
            onSendMessage={handleSendMessage}
            externalPrompt={externalPrompt}
            onClearExternalPrompt={() => setExternalPrompt(null)}
            geminiModel={status?.gemini_model}
            ttsVoice={status?.tts_voice}
            onSwitchModel={handleSwitchModel}
            onSwitchVoice={handleSwitchVoice}
            availableModels={status?.available_models}
            availableVoices={status?.available_voices}
          />
        </div>
      </main>

      {/* Note Detail Glassmorphism Modal */}
      {selectedNote && (
        <NoteDetailModal
          note={selectedNote}
          onClose={() => {
            setSelectedNote(null);
            setSelectedNoteId(null);
          }}
          onNavigateNote={(title) => handleSelectNote(title)}
          onAskGemini={(prompt) => {
            setExternalPrompt(prompt);
            setSelectedNote(null);
            setMobileTab('assistant');
          }}
        />
      )}

      {/* Settings Modal */}
      <SettingsModal
        status={status}
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onSave={handleSaveSettings}
      />
    </div>
  );
};

export default App;
