from fastapi import APIRouter
from app.config import settings, AVAILABLE_MODELS, AVAILABLE_VOICES
from app.schemas.models import SystemStatusResponse, ConfigUpdateRequest
from app.services.obsidian_service import vault_service
from app.services.gemini_service import gemini_service

router = APIRouter(prefix="/api/config", tags=["Configuration"])

@router.get("", response_model=SystemStatusResponse)
async def get_system_status():
    """Returns overall cockpit status, active vault, Gemini model, TTS voice, and indexed notes count."""
    return SystemStatusResponse(
        status="ONLINE",
        version=settings.version,
        gemini_configured=bool(settings.gemini_api_key),
        gemini_model=settings.gemini_model,
        tts_voice=settings.tts_voice,
        active_vault=settings.active_vault,
        available_vaults=settings.get_existing_vaults(),
        total_notes_indexed=len(vault_service._notes_cache),
        available_models=AVAILABLE_MODELS,
        available_voices=AVAILABLE_VOICES
    )

@router.post("", response_model=SystemStatusResponse)
async def update_configuration(req: ConfigUpdateRequest):
    """Updates runtime configuration such as Gemini API Key, Model, TTS voice, and Active Vault."""
    if req.gemini_api_key is not None:
        settings.gemini_api_key = req.gemini_api_key.strip()
        gemini_service.refresh_key(settings.gemini_api_key)

    if req.gemini_model:
        settings.gemini_model = req.gemini_model

    if req.tts_voice:
        settings.tts_voice = req.tts_voice

    if req.active_vault:
        if vault_service.set_active_vault(req.active_vault):
            settings.active_vault = req.active_vault

    if req.vault_paths:
        settings.vault_paths = req.vault_paths

    return await get_system_status()
