import React, { useState, useEffect } from 'react';
import type { CalendarEvent } from '../../types';
import { Calendar, Clock, Video, Plus, UserCheck } from 'lucide-react';

interface CalendarWidgetProps {
  events: CalendarEvent[];
  onAddEvent: (event: { title: string; start_time: string; end_time: string; category: string }) => Promise<void>;
}

export const CalendarAgendaWidget: React.FC<CalendarWidgetProps> = ({ events, onAddEvent }) => {
  const [countdown, setCountdown] = useState<string>('--:--:--');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState('meeting');

  // Next event countdown logic
  useEffect(() => {
    const updateTimer = () => {
      if (!events || events.length === 0) {
        setCountdown('Sem eventos');
        return;
      }

      const nextEvent = events[0];
      const now = new Date().getTime();
      const target = new Date(nextEvent.start_time).getTime();
      const diff = target - now;

      if (diff <= 0) {
        setCountdown('Em andamento');
        return;
      }

      const hrs = Math.floor(diff / (1000 * 60 * 60));
      const mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      const secs = Math.floor((diff % (1000 * 60)) / 1000);

      setCountdown(
        `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
      );
    };

    updateTimer();
    const interval = setInterval(updateTimer, 1000);
    return () => clearInterval(interval);
  }, [events]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const start = new Date(Date.now() + 60 * 60 * 1000).toISOString().slice(0, 19);
    const end = new Date(Date.now() + 120 * 60 * 1000).toISOString().slice(0, 19);

    await onAddEvent({
      title: newTitle,
      start_time: start,
      end_time: end,
      category: newCategory,
    });

    setNewTitle('');
    setShowAddModal(false);
  };

  return (
    <div className="flex flex-col bg-slate-900/80 border border-cyan-500/20 rounded-2xl p-4 backdrop-blur-md shadow-xl">
      {/* Header with Countdown */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-800">
        <div className="flex items-center gap-2">
          <span className="p-1.5 rounded-lg bg-purple-500/10 text-purple-400">
            <Calendar className="w-4 h-4" />
          </span>
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-200">
              Agenda & Timeline
            </h3>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Live Countdown Badge */}
          <div className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-cyan-950/60 border border-cyan-500/40 text-cyan-300 font-mono text-[11px] font-bold shadow-sm">
            <Clock className="w-3 h-3 text-cyan-400 animate-pulse" />
            <span>T-{countdown}</span>
          </div>

          <button
            onClick={() => setShowAddModal(true)}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition cursor-pointer"
            title="Novo Evento"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Events List */}
      <div className="space-y-2 mt-3 max-h-[260px] overflow-y-auto pr-1">
        {events.map((ev, index) => {
          const dateObj = new Date(ev.start_time);
          const timeStr = isNaN(dateObj.getTime())
            ? ev.start_time.split('T')[-1]?.slice(0, 5) || '14:00'
            : dateObj.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

          const isFirst = index === 0;

          return (
            <div
              key={ev.id}
              className={`p-3 rounded-xl border transition-all ${
                isFirst
                  ? 'bg-slate-950/90 border-purple-500/40 shadow-md'
                  : 'bg-slate-950/40 border-slate-800/80 hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-[11px] font-mono font-bold text-purple-400 bg-purple-950/60 px-2 py-0.5 rounded border border-purple-800/40">
                  {timeStr}
                </span>
                <span className="text-[10px] uppercase font-mono text-slate-400">
                  {ev.category.replace('_', ' ')}
                </span>
              </div>

              <h4 className="text-xs font-semibold text-slate-100 mt-1">{ev.title}</h4>

              {ev.ai_briefing && (
                <p className="text-[10px] text-slate-400 mt-1 leading-normal italic">
                  💡 {ev.ai_briefing}
                </p>
              )}

              <div className="flex items-center justify-between mt-2 pt-2 border-t border-slate-800/60 text-[10px] text-slate-400">
                <div className="flex items-center gap-1 truncate max-w-[170px]">
                  <UserCheck className="w-3 h-3 text-slate-500 flex-shrink-0" />
                  <span className="truncate">{ev.attendees.join(', ')}</span>
                </div>

                {ev.meeting_url && (
                  <a
                    href={ev.meeting_url}
                    target="_blank"
                    rel="noreferrer"
                    className="flex items-center gap-1 text-cyan-400 hover:text-cyan-300 font-semibold transition"
                  >
                    <Video className="w-3 h-3" />
                    <span>Entrar</span>
                  </a>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Add Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm">
          <form
            onSubmit={handleCreate}
            className="w-full max-w-sm bg-slate-900 border border-purple-500/40 rounded-2xl p-5 space-y-4 shadow-2xl"
          >
            <h4 className="text-sm font-bold text-slate-100 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-purple-400" />
              <span>Agendar Evento no Cockpit</span>
            </h4>

            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Título da reunião ou bloco de foco..."
              className="w-full px-3 py-2 text-xs bg-slate-950 border border-slate-700 rounded-xl text-slate-100 placeholder-slate-500 focus:outline-none focus:border-purple-400"
            />

            <select
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value)}
              className="w-full px-3 py-2 text-xs bg-slate-950 border border-slate-700 rounded-xl text-slate-200 focus:outline-none focus:border-purple-400"
            >
              <option value="meeting">Reunião / Alinhamento</option>
              <option value="deep_work">Deep Work / Arquitetura</option>
              <option value="review">Review Executivo</option>
              <option value="deadline">Segurança / Deadline</option>
            </select>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="px-3 py-1.5 text-xs text-slate-400 hover:text-white cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs font-semibold rounded-xl bg-purple-600 hover:bg-purple-500 text-white transition cursor-pointer"
              >
                Salvar Evento
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
