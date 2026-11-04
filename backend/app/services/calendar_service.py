from typing import List, Optional
from datetime import datetime, timedelta
from app.schemas.models import CalendarEvent, CalendarCreateRequest

def _get_dynamic_events() -> List[CalendarEvent]:
    now = datetime.now()
    
    # Event 1: Today in 45 minutes
    e1_start = now + timedelta(minutes=45)
    e1_end = e1_start + timedelta(minutes=45)

    # Event 2: Today in 3 hours
    e2_start = now + timedelta(hours=3)
    e2_end = e2_start + timedelta(minutes=60)

    # Event 3: Tomorrow at 10:00
    tomorrow = now + timedelta(days=1)
    e3_start = tomorrow.replace(hour=10, minute=0, second=0)
    e3_end = e3_start + timedelta(minutes=90)

    # Event 4: Tomorrow at 15:30
    e4_start = tomorrow.replace(hour=15, minute=30, second=0)
    e4_end = e4_start + timedelta(minutes=60)

    return [
        CalendarEvent(
            id="cal-01",
            title="Alinhamento de Arquitetura: Samantha AI & Vertex Multi-Agent",
            start_time=e1_start.strftime("%Y-%m-%dT%H:%M:%S"),
            end_time=e1_end.strftime("%Y-%m-%dT%H:%M:%S"),
            location="Google Meet / Sala Virtual Alpha",
            meeting_url="https://meet.google.com/sag-arch-sync",
            attendees=["Gilmar", "Lucas Tech Lead", "Beatriz AI Eng"],
            category="meeting",
            is_all_day=False,
            ai_briefing="Revisão dos fluxos de Function Calling e integração do Google GenAI SDK com o cofre Obsidian."
        ),
        CalendarEvent(
            id="cal-02",
            title="Deep Work: Otimização de Queries RLS e Particionamento Postgres 16",
            start_time=e2_start.strftime("%Y-%m-%dT%H:%M:%S"),
            end_time=e2_end.strftime("%Y-%m-%dT%H:%M:%S"),
            location="Estação Sagittarius Cockpit",
            meeting_url=None,
            attendees=["Gilmar"],
            category="deep_work",
            is_all_day=False,
            ai_briefing="Bloco de foco ininterrupto para análise dos explain plans da tabela de transações particionadas."
        ),
        CalendarEvent(
            id="cal-03",
            title="Review Executivo: Fechamento Trimestral e OKRs Elevel Finance",
            start_time=e3_start.strftime("%Y-%m-%dT%H:%M:%S"),
            end_time=e3_end.strftime("%Y-%m-%dT%H:%M:%S"),
            location="Sala de Conferências 1 & Meet",
            meeting_url="https://meet.google.com/elevel-okr-review",
            attendees=["Gilmar", "Diretoria Eletel Next", "Controladoria"],
            category="review",
            is_all_day=False,
            ai_briefing="Apresentação dos indicadores de solvência, redução de churn e metas do sistema."
        ),
        CalendarEvent(
            id="cal-04",
            title="Auditoria de Segurança: WebAuthn Passkeys & Honeypot Cloudflare",
            start_time=e4_start.strftime("%Y-%m-%dT%H:%M:%S"),
            end_time=e4_end.strftime("%Y-%m-%dT%H:%M:%S"),
            location="Virtual Security Lab",
            meeting_url="https://meet.google.com/sec-audit-passkey",
            attendees=["Gilmar", "Equipe de SecOps"],
            category="deadline",
            is_all_day=False,
            ai_briefing="Checklist final dos 52 ADRs de segurança antes da liberação da release 3.4."
        ),
    ]

class CalendarService:
    def __init__(self):
        self._events: List[CalendarEvent] = _get_dynamic_events()

    def get_events(self) -> List[CalendarEvent]:
        # Return sorted by start_time
        return sorted(self._events, key=lambda x: x.start_time)

    def add_event(self, req: CalendarCreateRequest) -> CalendarEvent:
        new_event = CalendarEvent(
            id=f"cal-{len(self._events) + 1:02d}",
            title=req.title,
            start_time=req.start_time,
            end_time=req.end_time,
            location=req.location,
            meeting_url=req.meeting_url,
            attendees=req.attendees,
            category=req.category,
            is_all_day=False,
            ai_briefing="Criado via comando Sagittarius AI Assistant."
        )
        self._events.append(new_event)
        return new_event

calendar_service = CalendarService()
