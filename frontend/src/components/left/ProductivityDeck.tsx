import React from 'react';
import type { EmailItem, CalendarEvent, OKRItem } from '../../types';
import { EmailTriageWidget } from './EmailTriageWidget';
import { CalendarAgendaWidget } from './CalendarAgendaWidget';
import { OkrTrackerWidget } from './OkrTrackerWidget';
import { Layers } from 'lucide-react';

interface ProductivityDeckProps {
  emails: EmailItem[];
  events: CalendarEvent[];
  okrs: OKRItem[];
  onEmailAction: (id: string, action: 'mark_read' | 'archive' | 'draft_reply', reply?: string) => Promise<void>;
  onAddEvent: (event: { title: string; start_time: string; end_time: string; category: string }) => Promise<void>;
  onUpdateKR: (krId: string, newValue: number) => Promise<void>;
}

export const ProductivityDeck: React.FC<ProductivityDeckProps> = ({
  emails,
  events,
  okrs,
  onEmailAction,
  onAddEvent,
  onUpdateKR,
}) => {
  return (
    <div className="flex flex-col h-full space-y-4 overflow-y-auto pr-1">
      {/* Deck Header */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2">
          <Layers className="w-4 h-4 text-cyan-400" />
          <h2 className="text-xs font-mono font-bold tracking-widest text-slate-300 uppercase">
            Productivity Deck
          </h2>
        </div>
        <div className="flex items-center gap-2 text-[10px] font-mono text-slate-500">
          <span>{emails.filter((e) => !e.is_read).length} PENDÊNCIAS</span>
          <span>•</span>
          <span>{events.length} REUNIÕES</span>
        </div>
      </div>

      {/* Widget 1: Email Triage */}
      <EmailTriageWidget emails={emails} onAction={onEmailAction} />

      {/* Widget 2: Calendar Agenda */}
      <CalendarAgendaWidget events={events} onAddEvent={onAddEvent} />

      {/* Widget 3: OKR Tracker */}
      <OkrTrackerWidget okrs={okrs} onUpdateKR={onUpdateKR} />
    </div>
  );
};
