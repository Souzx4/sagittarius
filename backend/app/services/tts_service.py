import io
import re
import logging
from typing import Optional
import edge_tts
from app.config import settings

logger = logging.getLogger("sagittarius.tts")

class TTSService:
    @staticmethod
    async def synthesize(
        text: str,
        voice: Optional[str] = None,
        rate: Optional[str] = "+0%",
        pitch: Optional[str] = "-2Hz"
    ) -> bytes:
        """Synthesizes high-fidelity neural speech inspired by J.A.R.V.I.S. using Edge-TTS."""
        selected_voice = voice or settings.tts_voice or "pt-BR-AntonioNeural"

        # Clean markdown symbols, links, code blocks, and emojis for smooth speech output
        clean_text = re.sub(r"```[\s\S]*?```", "", text)
        clean_text = re.sub(r"https?://\S+", "", clean_text)
        # Remove Unicode emojis and pictographs so Edge-TTS does not pronounce them literally
        clean_text = re.sub(r"[\U00010000-\U0010ffff]", "", clean_text)
        clean_text = re.sub(r"[\u2600-\u27bf]", "", clean_text)
        # Remove HUD parenthetical metadata
        clean_text = re.sub(r"\(Órbita:[^)]*\)", "", clean_text)
        clean_text = re.sub(r"\(Grau de Urgência:[^)]*\)", "", clean_text)
        # Ensure Jarvis is pronounced as a single unified word, never spelled out letter-by-letter
        clean_text = re.sub(r"\bJ[\.\-\s]*A[\.\-\s]*R[\.\-\s]*V[\.\-\s]*I[\.\-\s]*S\.?\b", "Jarvis", clean_text, flags=re.IGNORECASE)
        clean_text = re.sub(r"[*_#`~>\[\]\(\)]", " ", clean_text)
        clean_text = re.sub(r"\s+", " ", clean_text).strip()

        if not clean_text:
            clean_text = "Às suas ordens, senhor. Sistemas operacionais prontos."

        # Cap length to maintain snappy audio response at word boundary
        if len(clean_text) > 600:
            cut_idx = clean_text[:600].rfind(" ")
            if cut_idx > 300:
                clean_text = clean_text[:cut_idx] + "..."
            else:
                clean_text = clean_text[:597] + "..."

        logger.info(f"Synthesizing J.A.R.V.I.S. speech with voice={selected_voice}, length={len(clean_text)}")
        communicate = edge_tts.Communicate(
            clean_text,
            voice=selected_voice,
            rate=rate or "+0%",
            pitch=pitch or "-2Hz"
        )

        audio_stream = io.BytesIO()
        async for chunk in communicate.stream():
            if chunk["type"] == "audio":
                audio_stream.write(chunk["data"])

        audio_stream.seek(0)
        return audio_stream.read()

tts_service = TTSService()
