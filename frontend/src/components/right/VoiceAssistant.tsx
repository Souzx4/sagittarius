import React, { useState, useEffect, useRef } from 'react';
import type { ChatMessage, ChatResponse } from '../../types';
import { api } from '../../services/api';
import { Mic, Send, Volume2, VolumeX, Sparkles, Bot, User, Terminal } from 'lucide-react';

interface VoiceAssistantProps {
  onSendMessage: (msg: string, voiceEnabled: boolean, model?: string) => Promise<ChatResponse>;
  externalPrompt?: string | null;
  onClearExternalPrompt?: () => void;
  geminiModel?: string;
  ttsVoice?: string;
  onSwitchVoice?: (voice: string) => Promise<void>;
  availableVoices?: Array<{ id: string; name: string; accent?: string; description?: string }>;
}

// J.A.R.V.I.S. Futuristic Audio Cue Generator (Iron Man HUD Chimes)
const playJarvisSound = (type: 'activate' | 'response') => {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    if (type === 'activate') {
      // Iron Man HUD rising dual sine sweep (587Hz -> 880Hz)
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const gain = ctx.createGain();

      osc1.type = 'sine';
      osc2.type = 'triangle';

      osc1.frequency.setValueAtTime(587.33, now); // D5
      osc1.frequency.exponentialRampToValueAtTime(880.0, now + 0.12); // A5

      osc2.frequency.setValueAtTime(880.0, now);
      osc2.frequency.exponentialRampToValueAtTime(1174.66, now + 0.12); // D6

      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);

      osc1.connect(gain);
      osc2.connect(gain);
      gain.connect(ctx.destination);

      osc1.start(now);
      osc2.start(now);
      osc1.stop(now + 0.28);
      osc2.stop(now + 0.28);
    } else if (type === 'response') {
      // J.A.R.V.I.S. acknowledgement soft blip (880Hz -> 1046Hz)
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(880.0, now);
      osc.frequency.exponentialRampToValueAtTime(1046.5, now + 0.08);

      gain.gain.setValueAtTime(0.06, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now);
      osc.stop(now + 0.22);
    }
  } catch (_) {
    // Ignore audio permission restrictions before user interaction
  }
};

export const VoiceAssistant: React.FC<VoiceAssistantProps> = ({
  onSendMessage,
  externalPrompt,
  onClearExternalPrompt,
  geminiModel = 'gemini-4-argon',
  ttsVoice = 'pt-BR-AntonioNeural',
  onSwitchVoice,
  availableVoices,
}) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content:
        '🌌 **Jarvis Online.**\n\nÀs suas ordens, senhor. Todos os subsistemas neurais do Sagittarius Cockpit, cofres Obsidian, triagem de e-mails e radar de OKRs estão perfeitamente sincronizados.\n\nComo posso apoiar suas decisões estratégicas hoje?',
      timestamp: 'Agora',
    },
  ]);
  const [input, setInput] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [speakingMessageId, setSpeakingMessageId] = useState<number | null>(null);
  const [voiceEnabled, setVoiceEnabled] = useState(true);
  const [isSending, setIsSending] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const recognitionRef = useRef<any>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const activeAudioRef = useRef<HTMLAudioElement | null>(null);
  const currentTtsRequestId = useRef(0);

  // Initialize Speech Recognition
  useEffect(() => {
    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = 'pt-BR';

      recognition.onresult = (event: any) => {
        const transcript = Array.from(event.results)
          .map((result: any) => result[0].transcript)
          .join('');
        setInput(transcript);
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognition.onerror = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
    }
  }, []);

  // Handle External Prompts (from Note Modal, Quick Chips, etc.)
  useEffect(() => {
    if (externalPrompt) {
      handleSend(externalPrompt);
      if (onClearExternalPrompt) onClearExternalPrompt();
    }
  }, [externalPrompt]);

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Audio Visualizer Canvas Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let phase = 0;

    const renderWave = () => {
      animId = requestAnimationFrame(renderWave);
      phase += 0.08;

      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const isActive = isListening || isSpeaking || isSending || isSynthesizing;
      const amplitude = isActive ? 14 : 2;
      const waveColor = isListening
        ? 'rgb(244, 63, 94)'
        : (isSpeaking || isSynthesizing)
        ? 'rgb(168, 85, 247)'
        : 'rgb(56, 189, 248)';

      ctx.beginPath();
      ctx.lineWidth = 2;
      ctx.strokeStyle = waveColor;

      for (let x = 0; x < canvas.width; x++) {
        const y =
          canvas.height / 2 +
          Math.sin(x * 0.05 + phase) * amplitude * Math.sin((x / canvas.width) * Math.PI);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    };

    renderWave();
    return () => cancelAnimationFrame(animId);
  }, [isListening, isSpeaking, isSending, isSynthesizing]);

  const toggleListening = () => {
    if (!recognitionRef.current) {
      alert('Reconhecimento de voz não suportado neste navegador. Digite sua mensagem abaixo.');
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      playJarvisSound('activate');
      setInput('');
      recognitionRef.current.start();
      setIsListening(true);
    }
  };

  const stopActiveAudio = () => {
    currentTtsRequestId.current++;
    if (activeAudioRef.current) {
      activeAudioRef.current.pause();
      activeAudioRef.current.currentTime = 0;
      activeAudioRef.current = null;
    }
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    setIsSynthesizing(false);
    setSpeakingMessageId(null);
  };

  const speakText = async (text: string, msgIndex?: number) => {
    if (!voiceEnabled) return;

    // Toggle stop if already playing this message
    if (isSpeaking && msgIndex !== undefined && speakingMessageId === msgIndex) {
      stopActiveAudio();
      return;
    }

    stopActiveAudio();
    const reqId = ++currentTtsRequestId.current;
    if (msgIndex !== undefined) setSpeakingMessageId(msgIndex);
    setIsSynthesizing(true);
    playJarvisSound('response');

    // Ensure Jarvis is pronounced smoothly as a single word in both neural and browser speech
    const sanitizedText = text.replace(/\bJ[\.\-\s]*A[\.\-\s]*R[\.\-\s]*V[\.\-\s]*I[\.\-\s]*S\.?\b/gi, 'Jarvis');

    try {
      // 1. Try Jarvis Neural TTS Service (Edge-TTS backend)
      const blob = await api.tts(sanitizedText, ttsVoice);
      if (reqId !== currentTtsRequestId.current) return;

      const audioUrl = URL.createObjectURL(blob);
      const audio = new Audio(audioUrl);
      activeAudioRef.current = audio;

      audio.onplay = () => {
        if (reqId === currentTtsRequestId.current) {
          setIsSynthesizing(false);
          setIsSpeaking(true);
        }
      };
      audio.onended = () => {
        if (reqId === currentTtsRequestId.current) {
          setIsSpeaking(false);
          setIsSynthesizing(false);
          setSpeakingMessageId(null);
        }
        URL.revokeObjectURL(audioUrl);
      };
      audio.onerror = () => {
        if (reqId === currentTtsRequestId.current) {
          setIsSpeaking(false);
          setIsSynthesizing(false);
          setSpeakingMessageId(null);
        }
        URL.revokeObjectURL(audioUrl);
      };

      await audio.play();
    } catch (err) {
      if (reqId !== currentTtsRequestId.current) return;
      setIsSynthesizing(false);
      console.warn('Backend Jarvis Neural TTS unavailable, using fallback speech synthesis:', err);
      // 2. High-Fidelity Browser Speech Fallback
      if (window.speechSynthesis) {
        const cleanText = sanitizedText.replace(/[\*\_#`]/g, '').slice(0, 320);
        const utterance = new SpeechSynthesisUtterance(cleanText);
        utterance.lang = 'pt-BR';
        utterance.rate = 1.02;
        utterance.pitch = 0.95; // Deeper tone for Jarvis

        const voices = window.speechSynthesis.getVoices();
        const ptVoice = voices.find(
          (v) => v.lang.toLowerCase().includes('pt-br') || v.lang.toLowerCase().includes('pt')
        );
        if (ptVoice) {
          utterance.voice = ptVoice;
        }

        utterance.onstart = () => {
          if (reqId === currentTtsRequestId.current) setIsSpeaking(true);
        };
        utterance.onend = () => {
          if (reqId === currentTtsRequestId.current) {
            setIsSpeaking(false);
            setSpeakingMessageId(null);
          }
        };
        utterance.onerror = () => {
          if (reqId === currentTtsRequestId.current) {
            setIsSpeaking(false);
            setSpeakingMessageId(null);
          }
        };

        window.speechSynthesis.speak(utterance);
      }
    }
  };

  const handleSend = async (textToSend?: string) => {
    const query = (textToSend || input).trim();
    if (!query || isSending) return;

    const userMsg: ChatMessage = {
      role: 'user',
      content: query,
      timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsSending(true);

    try {
      const res = await onSendMessage(query, voiceEnabled, geminiModel);

      const cleanReply = res.reply.replace(/\bJ[\.\-\s]*A[\.\-\s]*R[\.\-\s]*V[\.\-\s]*I[\.\-\s]*S\.?\b/gi, 'Jarvis');

      const assistantMsg: ChatMessage = {
        role: 'assistant',
        content: cleanReply,
        timestamp: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }),
        active_skills: res.active_skills,
        tool_outputs: res.tool_outputs,
      };

      setMessages((prev) => [...prev, assistantMsg]);

      if (voiceEnabled && res.reply) {
        speakText(res.audio_text || cleanReply);
      }

    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: `⚠️ Falha de comunicação com o núcleo Sagittarius: ${err.message}`,
          timestamp: 'Agora',
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-slate-900/80 border border-cyan-500/20 rounded-2xl p-4 backdrop-blur-md shadow-xl">
      {/* Header with Visualizer */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <span className="p-1.5 rounded-lg bg-gradient-to-tr from-cyan-500/20 to-purple-500/20 text-cyan-400 border border-cyan-500/30">
            <Bot className="w-4 h-4" />
          </span>
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-100">
                Jarvis Core
              </h3>
              <span className="px-1.5 py-0.2 rounded text-[9px] font-mono font-bold bg-cyan-950 text-cyan-300 border border-cyan-800">
                Stark HUD
              </span>
            </div>
            <p className="text-[10px] text-slate-400 font-mono flex items-center gap-1">
              <span>Voz Neural</span>
              {isSynthesizing && <span className="text-cyan-400 animate-pulse font-bold">• Sintetizando Jarvis...</span>}
              {isSpeaking && <span className="text-purple-400 animate-pulse font-bold">• Falando</span>}
            </p>
          </div>
        </div>

        {/* Voice Persona Selector & Audio Waveform & Voice Mute Button */}
        <div className="flex items-center gap-2">
          {/* Quick Voice Persona Switcher */}
          <select
            value={ttsVoice}
            onChange={(e) => onSwitchVoice && onSwitchVoice(e.target.value)}
            className="hidden sm:block text-[9px] font-mono text-cyan-300 bg-cyan-950/80 px-2 py-1 rounded-lg border border-cyan-800/80 focus:outline-none cursor-pointer max-w-[130px] truncate hover:border-cyan-500 transition"
            title="Alterar voz neural do assistente"
          >
            {availableVoices && availableVoices.length > 0 ? (
              availableVoices.map((v) => (
                <option key={v.id} value={v.id} className="bg-slate-900 text-cyan-300">
                  {v.name.split(' (')[0]}
                </option>
              ))
            ) : (
              <>
                <option value="pt-BR-AntonioNeural" className="bg-slate-900 text-cyan-300">🎙️ Jarvis (BR)</option>
                <option value="en-GB-RyanNeural" className="bg-slate-900 text-cyan-300">🇬🇧 Jarvis (UK)</option>
                <option value="pt-BR-FranciscaNeural" className="bg-slate-900 text-cyan-300">👩 F.R.I.D.A.Y.</option>
                <option value="pt-BR-ThalitaMultilingualNeural" className="bg-slate-900 text-cyan-300">✨ Samantha</option>
              </>
            )}
          </select>

          <canvas
            ref={canvasRef}
            width={90}
            height={22}
            className="rounded bg-slate-950/80 border border-slate-800"
          />

          <button
            onClick={() => {
              stopActiveAudio();
              setVoiceEnabled(!voiceEnabled);
            }}
            className={`p-1.5 rounded-lg border transition cursor-pointer ${
              voiceEnabled
                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                : 'bg-slate-800 text-slate-500 border-slate-700'
            }`}
            title={voiceEnabled ? 'Desativar Resposta de Voz' : 'Ativar Resposta de Voz'}
          >
            {voiceEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>

      {/* Messages Thread */}
      <div className="flex-1 overflow-y-auto space-y-3 my-3 pr-1 text-xs min-h-[220px]">
        {messages.map((msg, index) => {
          const isUser = msg.role === 'user';
          const isCurrentlySpeaking = speakingMessageId === index && isSpeaking;
          const isCurrentlySynthesizing = speakingMessageId === index && isSynthesizing;

          return (
            <div
              key={index}
              className={`flex gap-2.5 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
            >
              <span
                className={`p-1.5 rounded-xl h-fit flex-shrink-0 ${
                  isUser
                    ? 'bg-purple-500/20 text-purple-300 border border-purple-500/40'
                    : 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                }`}
              >
                {isUser ? <User className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
              </span>

              <div
                className={`max-w-[85%] p-3 rounded-2xl border space-y-2 ${
                  isUser
                    ? 'bg-purple-950/40 border-purple-500/40 text-slate-100 rounded-tr-none'
                    : 'bg-slate-950/80 border-slate-800 text-slate-200 rounded-tl-none'
                }`}
              >
                <div className="whitespace-pre-wrap leading-relaxed">{msg.content}</div>

                {/* Tool Outputs Drawer */}
                {msg.tool_outputs && msg.tool_outputs.length > 0 && (
                  <div className="mt-2 pt-2 border-t border-slate-800/80 text-[10px] space-y-1">
                    <span className="font-mono text-cyan-400 font-bold block flex items-center gap-1">
                      <Terminal className="w-3 h-3" />
                      Ferramentas Acionadas ({msg.tool_outputs.length}):
                    </span>
                    {msg.tool_outputs.map((t, idx) => (
                      <div
                        key={idx}
                        className="px-2 py-1 rounded bg-slate-900 border border-slate-800 font-mono text-slate-400"
                      >
                        ⚡ {t.tool}
                      </div>
                    ))}
                  </div>
                )}

                {/* Message Footer: Timestamp and Voice Replay */}
                <div className="flex items-center justify-between pt-1 text-[9px] text-slate-500">
                  {!isUser ? (
                    <button
                      onClick={() => speakText(msg.content, index)}
                      className={`flex items-center gap-1 transition cursor-pointer ${
                        isCurrentlySpeaking
                          ? 'text-purple-400 font-bold'
                          : isCurrentlySynthesizing
                          ? 'text-amber-400 animate-pulse'
                          : 'text-cyan-400 hover:text-cyan-300'
                      }`}
                      title={isCurrentlySpeaking ? 'Interromper áudio' : 'Ouvir resposta com Jarvis'}
                    >
                      <Volume2 className={`w-3 h-3 ${isCurrentlySpeaking ? 'animate-bounce' : ''}`} />
                      <span>
                        {isCurrentlySpeaking
                          ? 'Parar'
                          : isCurrentlySynthesizing
                          ? 'Sintetizando...'
                          : 'Ouvir'}
                      </span>
                    </button>
                  ) : (
                    <span />
                  )}
                  <span>{msg.timestamp}</span>
                </div>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>

      {/* Quick Action Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-none text-[10px]">
        {[
          'Triar e-mails críticos',
          'Sintetizar notas sobre RLS',
          'Briefing da próxima reunião',
          'Status dos OKRs do Q1',
        ].map((chip) => (
          <button
            key={chip}
            onClick={() => handleSend(chip)}
            className="flex-shrink-0 px-2.5 py-1 rounded-lg bg-slate-950 hover:bg-cyan-950/60 border border-slate-800 hover:border-cyan-500/40 text-slate-300 hover:text-cyan-300 transition cursor-pointer"
          >
            {chip}
          </button>
        ))}
      </div>

      {/* Input Bar & Mic */}
      <div className="flex items-center gap-2 pt-2 border-t border-slate-800">
        <button
          onClick={toggleListening}
          className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
            isListening
              ? 'bg-rose-500 text-white border-rose-400 animate-pulse shadow-lg shadow-rose-500/40'
              : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-cyan-500/40 hover:text-cyan-400'
          }`}
          title={isListening ? 'Parar gravação' : 'Falar via microfone'}
        >
          {isListening ? <Mic className="w-4 h-4 animate-bounce" /> : <Mic className="w-4 h-4" />}
        </button>

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && handleSend()}
          placeholder={isListening ? 'Ouvindo sua voz...' : 'Comande o assistente Gemini...'}
          className="flex-1 px-3 py-2 text-xs bg-slate-950 border border-slate-800 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:border-cyan-400"
        />

        <button
          onClick={() => handleSend()}
          disabled={!input.trim() || isSending}
          className="p-2.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-40 disabled:hover:bg-cyan-500 text-slate-950 font-bold transition cursor-pointer"
          title="Enviar"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
