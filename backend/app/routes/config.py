import time
import logging
from fastapi import APIRouter
from app.config import settings, AVAILABLE_MODELS, AVAILABLE_VOICES, update_env_file, resolve_api_model
from app.schemas.models import SystemStatusResponse, ConfigUpdateRequest, TestGeminiRequest, TestGeminiResponse
from app.services.obsidian_service import vault_service
from app.services.gemini_service import gemini_service

logger = logging.getLogger("sagittarius.config")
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
    """Updates runtime configuration such as Gemini API Key, Model, TTS voice, and Active Vault, persisting key to .env."""
    if req.gemini_api_key is not None:
        settings.gemini_api_key = req.gemini_api_key.strip()
        gemini_service.refresh_key(settings.gemini_api_key)
        update_env_file("GEMINI_API_KEY", settings.gemini_api_key)

    if req.gemini_model:
        settings.gemini_model = req.gemini_model
        update_env_file("GEMINI_MODEL", settings.gemini_model)

    if req.tts_voice:
        settings.tts_voice = req.tts_voice
        update_env_file("SAGITTARIUS_TTS_VOICE", settings.tts_voice)

    if req.active_vault:
        if vault_service.set_active_vault(req.active_vault):
            settings.active_vault = req.active_vault

    if req.vault_paths:
        settings.vault_paths = req.vault_paths

    return await get_system_status()

@router.post("/test-gemini", response_model=TestGeminiResponse)
async def test_gemini_connection(req: TestGeminiRequest):
    """Live verification ping to test Google Gemini API key and model connectivity."""
    key = req.api_key.strip() if req.api_key else settings.gemini_api_key
    if not key:
        return TestGeminiResponse(
            success=False,
            message="Nenhuma chave API do Gemini fornecida ou configurada no backend.",
            model=""
        )

    target_model = req.model or settings.gemini_model or "gemini-2.5-flash"
    resolved_model = resolve_api_model(target_model)
    try:
        start_t = time.perf_counter()
        from google import genai
        client = genai.Client(api_key=key)
        resp = client.models.generate_content(
            model=resolved_model,
            contents="Responda estritamente 'PONG'.",
        )
        latency = int((time.perf_counter() - start_t) * 1000)
        return TestGeminiResponse(
            success=True,
            message=f"Conexão com a Google Gemini API validada com sucesso! Resposta ({target_model}) em {latency}ms.",
            model=target_model,
            latency_ms=latency
        )

    except Exception as e:
        err = str(e)
        if "API_KEY_INVALID" in err or "API key not valid" in err:
            err = "A chave de API fornecida é inválida. Verifique sua chave no Google AI Studio (https://aistudio.google.com/app/apikey)."
        elif "PERMISSION_DENIED" in err:
            err = "Permissão negada para esta chave de API. Certifique-se de que a Google AI API está habilitada."
        elif "RESOURCE_EXHAUSTED" in err:
            err = "Cota temporariamente excedida (Rate Limit atingido na API)."
        logger.warning(f"Gemini connection test failed: {err}")
        return TestGeminiResponse(
            success=False,
            message=f"Falha ao validar chave com a Google AI API: {err}",
            model=target_model
        )

