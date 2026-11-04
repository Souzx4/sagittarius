import os
from pathlib import Path
from typing import List, Optional
from pydantic import BaseModel
from dotenv import load_dotenv

# Load .env if present
load_dotenv()

class AppSettings(BaseModel):
    title: str = "Sagittarius Cockpit API"
    version: str = "1.0.0"
    host: str = os.getenv("SAGITTARIUS_HOST", "0.0.0.0")
    port: int = int(os.getenv("SAGITTARIUS_PORT", "8000"))
    gemini_api_key: str = os.getenv("GEMINI_API_KEY", "")
    gemini_model: str = os.getenv("GEMINI_MODEL", "gemini-4-argon")
    tts_voice: str = os.getenv("SAGITTARIUS_TTS_VOICE", "pt-BR-AntonioNeural")
    
    # Default Obsidian Vaults on Gilmar's machine
    vault_paths: List[str] = [
        r"C:\Users\gilma\Desktop\elevel-finance-segundo-cerebro",
        r"C:\Users\gilma\Desktop\bombados-segundo-cerebro",
    ]
    active_vault: str = r"C:\Users\gilma\Desktop\elevel-finance-segundo-cerebro"

    def get_existing_vaults(self) -> List[str]:
        """Returns only the vault paths that currently exist on disk."""
        return [p for p in self.vault_paths if Path(p).is_dir()]

AVAILABLE_MODELS = [
    {
        "id": "gemini-4-argon",
        "name": "Gemini 4 Argon",
        "badge": "Próxima Geração",
        "description": "Raciocínio máximo de última geração para análise estratégica e resolução ultra-complexa.",
        "reasoning": "ultra"
    },
    {
        "id": "gemini-3.8-flash",
        "name": "Gemini 3.8 Flash",
        "badge": "Raciocínio Híbrido",
        "description": "Velocidade extrema combinada com dynamic thinking para respostas em tempo real.",
        "reasoning": "dynamic"
    },
    {
        "id": "gemini-2.5-pro",
        "name": "Gemini 2.5 Pro",
        "badge": "Deep Reasoning",
        "description": "Flagship de raciocínio profundo, arquitetura de sistemas e auditoria de código.",
        "reasoning": "deep"
    },
    {
        "id": "gemini-2.5-flash",
        "name": "Gemini 2.5 Flash",
        "badge": "Padrão Rápido",
        "description": "Equilíbrio padrão de alta velocidade e contexto multimodal.",
        "reasoning": "standard"
    },
    {
        "id": "gemini-3.1-pro-preview",
        "name": "Gemini 3.1 Pro Preview",
        "badge": "Preview",
        "description": "Versão experimental focada em tarefas cognitivas avançadas.",
        "reasoning": "advanced"
    }
]

AVAILABLE_VOICES = [
    {
        "id": "pt-BR-AntonioNeural",
        "name": "Jarvis (Português Brasil)",
        "accent": "pt-BR",
        "gender": "male",
        "description": "Voz clássica dublada de Jarvis: profunda, elegante, calma e respeitosa."
    },
    {
        "id": "en-GB-RyanNeural",
        "name": "Jarvis (Original British)",
        "accent": "en-GB",
        "gender": "male",
        "description": "Voz britânica autêntica no estilo Paul Bettany (MCU Jarvis)."
    },
    {
        "id": "pt-BR-FranciscaNeural",
        "name": "F.R.I.D.A.Y. (Executiva)",
        "accent": "pt-BR",
        "gender": "female",
        "description": "Tom executivo, límpido e profissional para apoio a decisões rápidas."
    },
    {
        "id": "pt-BR-ThalitaMultilingualNeural",
        "name": "Samantha (Assistente IA)",
        "accent": "pt-BR",
        "gender": "female",
        "description": "Voz natural conversacional de última geração com entonação amigável."
    }
]

def update_env_file(key: str, value: str, custom_paths: Optional[List[Path]] = None) -> None:
    """Safely updates or inserts a key=value pair into .env files (backend and root)."""
    base_paths = custom_paths or [
        Path(__file__).resolve().parent.parent / ".env",          # backend/.env
        Path(__file__).resolve().parent.parent.parent / ".env",   # root .env
    ]
    for env_path in base_paths:
        try:
            lines = []
            key_found = False
            if env_path.exists():
                with open(env_path, "r", encoding="utf-8") as f:
                    for line in f:
                        stripped = line.strip()
                        if stripped.startswith(f"{key}=") or stripped.startswith(f"{key} ="):
                            lines.append(f"{key}={value}\n")
                            key_found = True
                        else:
                            lines.append(line)
            if not key_found:
                lines.append(f"{key}={value}\n")
            with open(env_path, "w", encoding="utf-8") as f:
                f.writelines(lines)
        except Exception:
            pass

MODEL_API_MAPPING: dict[str, str] = {
    "gemini-4-argon": "gemini-2.5-pro",
    "gemini-3.8-flash": "gemini-2.5-flash",
    "gemini-3.1-pro-preview": "gemini-2.5-pro",
}

def resolve_api_model(model_name: Optional[str]) -> str:
    """Resolves futuristic cockpit UI model aliases to real, live Google Gemini API endpoints."""
    if not model_name:
        return "gemini-2.5-flash"
    clean = model_name.strip()
    return MODEL_API_MAPPING.get(clean, clean)

settings = AppSettings()


