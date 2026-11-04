from typing import List
from fastapi import APIRouter
from app.schemas.models import CalendarEvent, CalendarCreateRequest
from app.services.calendar_service import calendar_service

router = APIRouter(prefix="/api/calendar", tags=["Calendar"])

@router.get("", response_model=List[CalendarEvent])
async def list_calendar_events():
    """Returns today and upcoming calendar agenda events."""
    return calendar_service.get_events()

@router.post("/add", response_model=CalendarEvent)
async def create_calendar_event(req: CalendarCreateRequest):
    """Creates a new calendar event."""
    return calendar_service.add_event(req)
