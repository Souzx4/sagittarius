import pytest
from pathlib import Path
from fastapi.testclient import TestClient
from app.main import app
from app.services.obsidian_service import vault_service

client = TestClient(app)

def test_root_and_health():
    res = client.get("/")
    assert res.status_code == 200
    data = res.json()
    assert data["cockpit"] == "Sagittarius A* Personal Agent"
    assert data["status"] == "ONLINE"

    res_h = client.get("/health")
    assert res_h.status_code == 200
    assert res_h.json()["status"] == "ok"

def test_vault_endpoints():
    res = client.get("/api/vault/notes")
    assert res.status_code == 200
    notes = res.json()
    assert isinstance(notes, list)

    res_g = client.get("/api/vault/graph")
    assert res_g.status_code == 200
    graph = res_g.json()
    assert "nodes" in graph
    assert "edges" in graph
    assert "clusters" in graph

def test_emails_endpoints():
    res = client.get("/api/emails")
    assert res.status_code == 200
    emails = res.json()
    assert len(emails) >= 1
    assert "urgency_score" in emails[0]

    # Test action
    first_id = emails[0]["id"]
    res_act = client.post(f"/api/emails/{first_id}/action", json={"action": "mark_read"})
    assert res_act.status_code == 200
    assert res_act.json()["is_read"] is True

def test_calendar_endpoints():
    res = client.get("/api/calendar")
    assert res.status_code == 200
    events = res.json()
    assert len(events) >= 1

    # Add event
    new_event_data = {
        "title": "Sincronização Cósmica Sagittarius",
        "start_time": "2026-11-04T14:00:00",
        "end_time": "2026-11-04T15:00:00",
        "category": "deep_work"
    }
    res_add = client.post("/api/calendar/add", json=new_event_data)
    assert res_add.status_code == 200
    assert res_add.json()["title"] == "Sincronização Cósmica Sagittarius"

def test_okrs_endpoints():
    res = client.get("/api/okrs")
    assert res.status_code == 200
    okrs = res.json()
    assert len(okrs) >= 1

    # Update KR
    first_kr_id = okrs[0]["key_results"][0]["id"]
    res_up = client.post("/api/okrs/update", json={"kr_id": first_kr_id, "new_value": 90.0})
    assert res_up.status_code == 200
    assert res_up.json()["id"] == okrs[0]["id"]

def test_ai_endpoints():
    # Test skills
    res_s = client.get("/api/ai/skills")
    assert res_s.status_code == 200
    skills = res_s.json()
    assert len(skills) >= 4
    skill_ids = [s["id"] for s in skills]
    assert "obsidian_neural_link" in skill_ids
    assert "email_triage_core" in skill_ids

    # Test chat with model override and voice_mode enabled
    chat_payload = {
        "message": "Quais notas existem sobre arquitetura e RLS?",
        "history": [],
        "voice_enabled": True,
        "model": "gemini-4-argon"
    }
    res_c = client.post("/api/ai/chat", json=chat_payload)
    assert res_c.status_code == 200
    chat_resp = res_c.json()
    assert "reply" in chat_resp
    assert "active_skills" in chat_resp
    assert "obsidian_neural_link" in chat_resp["active_skills"]
    assert "voice_synthesis_engine" in chat_resp["active_skills"]
    assert "gemini-4-argon" in chat_resp.get("model_used", "")
    assert chat_resp.get("audio_text") is not None
    assert len(chat_resp["audio_text"]) > 10
    # Ensure no raw emojis or markdown bold remain in audio_text
    assert "**" not in chat_resp["audio_text"]

    # Test TTS endpoint (J.A.R.V.I.S. neural speech synthesis)
    tts_payload = {
        "text": "Sistemas prontos, senhor Stark.",
        "voice": "pt-BR-AntonioNeural"
    }
    res_tts = client.post("/api/ai/tts", json=tts_payload)
    assert res_tts.status_code == 200
    assert res_tts.headers["content-type"] == "audio/mpeg"
    assert len(res_tts.content) > 1000

def test_config_endpoints():
    from app.config import settings
    settings.gemini_model = "gemini-4-argon"
    res = client.get("/api/config")
    assert res.status_code == 200
    cfg = res.json()
    assert "version" in cfg
    assert "gemini_model" in cfg
    assert cfg["gemini_model"] == "gemini-4-argon"
    assert "tts_voice" in cfg
    assert "available_models" in cfg
    assert any(m["id"] == "gemini-4-argon" for m in cfg["available_models"])
    assert any(m["id"] == "gemini-3.8-flash" for m in cfg["available_models"])
    assert any(m["id"] == "gemini-2.5-pro" for m in cfg["available_models"])
    assert "available_voices" in cfg
    assert any("Antonio" in v["id"] for v in cfg["available_voices"])
    assert "total_notes_indexed" in cfg

    # Test updating tts_voice and gemini_model
    update_res = client.post("/api/config", json={
        "gemini_model": "gemini-3.8-flash",
        "tts_voice": "en-GB-RyanNeural"
    })
    assert update_res.status_code == 200
    up_cfg = update_res.json()
    assert up_cfg["gemini_model"] == "gemini-3.8-flash"
    assert up_cfg["tts_voice"] == "en-GB-RyanNeural"

def test_extract_spoken_summary_edge_cases():
    from app.services.gemini_service import gemini_service

    # Empty string
    assert gemini_service._extract_spoken_summary("") == "Às suas ordens, senhor."

    # Emojis and markdown bullet points
    sample = (
        "🌌 **Varredura Neural Concluída, Senhor:**\n"
        "- **Nota 1** (Órbita: Security, Backlinks: 5)\n"
        "- **Nota 2** (Órbita: Finance, Backlinks: 3)\n\n"
        "Diagnóstico J.A.R.V.I.S.: Sistemas 100% online."
    )
    result = gemini_service._extract_spoken_summary(sample)
    assert "🌌" not in result
    assert "**" not in result
    assert "(Órbita:" not in result
    assert "Diagnóstico Jarvis" in result
    assert "J.A.R.V.I.S." not in result

    # Long text cuts cleanly at sentence boundaries
    long_text = "Primeira frase curta. Segunda frase completa e clara. " + ("Terceira frase muito longa e detalhada. " * 20)
    summary = gemini_service._extract_spoken_summary(long_text, max_chars=120)
    assert len(summary) <= 120
    assert summary.endswith(".")

@pytest.mark.anyio
async def test_tts_all_supported_voices():
    from app.services.tts_service import tts_service

    voices = ["pt-BR-AntonioNeural", "en-GB-RyanNeural", "pt-BR-FranciscaNeural"]
    for v in voices:
        audio = await tts_service.synthesize(text="Sistemas operacionais verificados.", voice=v)
        assert isinstance(audio, bytes)
        assert len(audio) > 1000

@pytest.mark.anyio
async def test_tts_jarvis_speech_sanitization():
    from app.services.tts_service import tts_service
    # Test that J.A.R.V.I.S. is synthesized without errors or spelling
    audio = await tts_service.synthesize(text="Meu nome é J.A.R.V.I.S., ao seu dispor.", voice="pt-BR-AntonioNeural")
    assert isinstance(audio, bytes)
    assert len(audio) > 1000

def test_test_gemini_endpoint_validation():
    # Calling test-gemini without any key
    res = client.post("/api/config/test-gemini", json={})
    assert res.status_code == 200
    data = res.json()
    assert data["success"] is False
    assert "Nenhuma chave" in data["message"]

    # Calling with a dummy invalid key
    res_invalid = client.post("/api/config/test-gemini", json={"api_key": "invalid_test_key_12345"})
    assert res_invalid.status_code == 200
    data_inv = res_invalid.json()
    assert data_inv["success"] is False
    assert "inválida" in data_inv["message"] or "Erro ao conectar" in data_inv["message"]

def test_env_persistence(tmp_path):
    from app.config import update_env_file
    test_env = tmp_path / ".env"
    test_env.write_text("INITIAL_VAR=hello\n", encoding="utf-8")
    update_env_file("TEST_KEY_SAGITTARIUS", "test_value_123", custom_paths=[test_env])
    content = test_env.read_text(encoding="utf-8")
    assert "INITIAL_VAR=hello" in content
    assert "TEST_KEY_SAGITTARIUS=test_value_123" in content

def test_resolve_api_model():
    from app.config import resolve_api_model
    assert resolve_api_model("gemini-4-argon") == "gemini-2.5-pro"
    assert resolve_api_model("gemini-3.8-flash") == "gemini-2.5-flash"
    assert resolve_api_model("gemini-3.1-pro-preview") == "gemini-2.5-pro"
    assert resolve_api_model("gemini-2.5-flash") == "gemini-2.5-flash"
    assert resolve_api_model("gemini-2.5-pro") == "gemini-2.5-pro"
    assert resolve_api_model(None) == "gemini-2.5-flash"

@pytest.mark.anyio
async def test_jarvis_name_sanitization_comprehensive():
    from app.services.gemini_service import gemini_service
    # Test fallback introduces itself as Jarvis
    resp = await gemini_service.generate_response(prompt="quem é você?", history=[], voice_mode=True)
    assert "Eu sou o Jarvis" in resp.reply
    assert "J.A.R.V.I.S." not in resp.reply
    assert "J.A.R.V.I.S." not in resp.audio_text
    assert "Jarvis" in resp.audio_text

    # Test spoken summary sanitizes diverse acronym variations
    res1 = gemini_service._extract_spoken_summary("Olá, sou o J-A-R-V-I-S.")
    assert "Jarvis" in res1
    assert "J-A-R-V-I-S" not in res1
    assert gemini_service._extract_spoken_summary("Status do J. A. R. V. I. S. operacional.") == "Status do Jarvis operacional."




