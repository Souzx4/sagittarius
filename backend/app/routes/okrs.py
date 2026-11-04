from typing import List
from fastapi import APIRouter, HTTPException
from app.schemas.models import OKRItem, OKRUpdateRequest
from app.services.okr_service import okr_service

router = APIRouter(prefix="/api/okrs", tags=["OKRs"])

@router.get("", response_model=List[OKRItem])
async def list_okrs():
    """Returns strategic OKRs and key results with real-time progress calculations."""
    return okr_service.get_okrs()

@router.post("/update", response_model=OKRItem)
async def update_key_result(req: OKRUpdateRequest):
    """Updates the current value of a Key Result and recalculates OKR health status."""
    updated = okr_service.update_kr(req.kr_id, req.new_value)
    if not updated:
        raise HTTPException(status_code=404, detail="Key Result não encontrado.")
    return updated
