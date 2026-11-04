from typing import List
from fastapi import APIRouter, Response, HTTPException
from app.schemas.models import ChatRequest, ChatResponse, SkillStatus, TTSRequest
from app.services.gemini_service import gemini_service
from app.services.tts_service import tts_service

router = APIRouter(prefix="/api/ai", tags=["AI Agent"])

@router.post("/chat", response_model=ChatResponse)
async def chat_with_agent(req: ChatRequest):
    """Processes user voice or text input, executes tools and returns Gemini response with active skills."""
    return await gemini_service.generate_response(
        prompt=req.message,
        history=req.history,
        voice_mode=req.voice_enabled,
        model_override=req.model
    )

@router.post("/tts")
async def synthesize_speech(req: TTSRequest):
    """Generates high-fidelity J.A.R.V.I.S. neural speech stream (audio/mpeg)."""
    try:
        audio_bytes = await tts_service.synthesize(
            text=req.text,
            voice=req.voice,
            rate=req.rate,
            pitch=req.pitch
        )
        return Response(content=audio_bytes, media_type="audio/mpeg")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"TTS synthesis error: {str(e)}")

@router.get("/skills", response_model=List[SkillStatus])
async def list_skills():
    """Returns the list of agent skills wired to the visual circuit rail."""
    return gemini_service.get_skills()
