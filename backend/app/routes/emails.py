from typing import List, Optional
from fastapi import APIRouter, HTTPException, Query
from app.schemas.models import EmailItem, EmailActionRequest
from app.services.email_service import email_service

router = APIRouter(prefix="/api/emails", tags=["Emails"])

@router.get("", response_model=List[EmailItem])
async def list_emails(
    category: Optional[str] = Query(None, description="urgent | action_required | briefing | newsletter"),
    unread_only: bool = Query(False)
):
    """Returns AI-triaged actionable emails."""
    return email_service.get_emails(category=category, unread_only=unread_only)

@router.post("/{email_id}/action", response_model=EmailItem)
async def process_email_action(email_id: str, req: EmailActionRequest):
    """Executes quick executive actions: mark_read, archive, draft_reply."""
    updated = email_service.execute_action(email_id, req.action, req.custom_reply)
    if not updated:
        raise HTTPException(status_code=404, detail="E-mail não encontrado.")
    return updated
