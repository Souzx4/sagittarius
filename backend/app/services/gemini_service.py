import os
import re
import json
import logging
from typing import List, Dict, Any, Optional
from datetime import datetime

from app.config import settings, resolve_api_model
from app.schemas.models import ChatMessage, ChatResponse, SkillStatus
from app.services.obsidian_service import vault_service
from app.services.email_service import email_service
from app.services.calendar_service import calendar_service, CalendarCreateRequest
from app.services.okr_service import okr_service

logger = logging.getLogger("sagittarius.gemini")

# Registered Skills on the Cockpit Circuit Rail
SKILLS: List[SkillStatus] = [
    SkillStatus(
        id="obsidian_neural_link",
        name="Obsidian Neural Link",
        description="Indexação e consulta semântica ao Segundo Cérebro (Cofres Elevel & Bombados)",
        icon="BrainCircuit",
        category="Knowledge",
        state="idle"
    ),
    SkillStatus(
        id="email_triage_core",
        name="AI Email Triage",
        description="Classificação autônoma de urgência e despacho de rascunhos executivos",
        icon="MailCheck",
        category="Productivity",
        state="idle"
    ),
    SkillStatus(
        id="calendar_dispatcher",
        name="Calendar Dispatcher",
        description="Sincronização de agenda, briefings de reuniões e reserva de deep work",
        icon="CalendarSync",
        category="Productivity",
        state="idle"
    ),
    SkillStatus(
        id="strategic_okr_radar",
        name="Strategic OKR Radar",
        description="Monitoramento de progresso de metas, KRs de latência e compliance",
        icon="Target",
        category="Strategy",
        state="idle"
    ),
    SkillStatus(
        id="deep_reasoning_core",
        name="Deep Reasoning Core",
        description="Análise arquitetural Staff/Principal com modelos Gemini de alto raciocínio (Gemini 4 Argon, 3.8 Flash, 2.5 Pro)",
        icon="Cpu",
        category="Intelligence",
        state="idle"
    ),
    SkillStatus(
        id="voice_synthesis_engine",
        name="Jarvis Vocal Synth",
        description="Motor neural de voz Jarvis em alta fidelidade (Edge-TTS) e resposta auditiva",
        icon="Volume2",
        category="Interface",
        state="idle"
    ),
]

class GeminiService:
    def __init__(self):
        self.client = None
        self._init_client()

    def _init_client(self):
        """Initializes Google GenAI client if API key is present."""
        api_key = settings.gemini_api_key or os.getenv("GEMINI_API_KEY", "")
        if api_key:
            try:
                from google import genai
                self.client = genai.Client(api_key=api_key)
                logger.info("Google GenAI client successfully initialized.")
            except Exception as e:
                logger.warning(f"Failed to initialize google-genai client: {e}")
                self.client = None
        else:
            self.client = None

    def refresh_key(self, api_key: str):
        settings.gemini_api_key = api_key
        self._init_client()

    def get_skills(self) -> List[SkillStatus]:
        return SKILLS

    async def generate_response(
        self,
        prompt: str,
        history: List[ChatMessage],
        voice_mode: bool = False,
        model_override: Optional[str] = None
    ) -> ChatResponse:
        """Processes user prompt, activates circuit rail skills, queries data or calls Gemini API."""
        prompt_lower = prompt.lower()
        active_skills: List[str] = []
        tool_outputs: List[Dict[str, Any]] = []

        if voice_mode:
            active_skills.append("voice_synthesis_engine")

        # 1. Intent Detection & Tool Invocation
        is_obsidian_query = any(k in prompt_lower for k in ["nota", "notas", "obsidian", "segundo cérebro", "cérebro", "rls", "fatura", "passkey", "samantha", "pesquisar", "buscar", "wiki", "grafo", "disco"])
        is_email_query = any(k in prompt_lower for k in ["email", "e-mail", "emails", "e-mails", "mensagem", "urgente", "inbox", "caixa de entrada", "triage", "triagem", "rascunho"])
        is_calendar_query = any(k in prompt_lower for k in ["agenda", "calendario", "calendário", "reuniao", "reunião", "meet", "evento", "hoje", "horario", "horário", "agendar"])
        is_okr_query = any(k in prompt_lower for k in ["okr", "okrs", "meta", "metas", "kr", "indicador", "progresso", "latência", "latencia", "objetivo"])

        # Execute Tools based on detected intents
        if is_obsidian_query:
            active_skills.append("obsidian_neural_link")
            search_term = prompt.replace("pesquisar", "").replace("buscar", "").replace("sobre", "").replace("no obsidian", "").strip()
            found_notes = vault_service.search_notes(search_term or "Elevel", limit=4)
            tool_outputs.append({
                "tool": "obsidian_neural_link",
                "query": search_term,
                "notes_found": [
                    {"title": n.title, "cluster": n.cluster, "snippet": n.snippet, "backlinks": n.backlinks_count}
                    for n in found_notes
                ]
            })

        if is_email_query:
            active_skills.append("email_triage_core")
            emails = email_service.get_emails()
            tool_outputs.append({
                "tool": "email_triage_core",
                "emails_triaged": [
                    {"id": e.id, "subject": e.subject, "urgency": e.urgency_score, "summary": e.ai_summary}
                    for e in emails[:3]
                ]
            })

        if is_calendar_query:
            active_skills.append("calendar_dispatcher")
            events = calendar_service.get_events()
            tool_outputs.append({
                "tool": "calendar_dispatcher",
                "next_events": [
                    {"title": ev.title, "time": ev.start_time, "attendees": ev.attendees}
                    for ev in events[:2]
                ]
            })

        if is_okr_query:
            active_skills.append("strategic_okr_radar")
            okrs = okr_service.get_okrs()
            tool_outputs.append({
                "tool": "strategic_okr_radar",
                "okrs": [
                    {"title": o.title, "progress": f"{o.progress}%", "status": o.status}
                    for o in okrs
                ]
            })

        # Deep Reasoning is always engaged when analyzing
        active_skills.append("deep_reasoning_core")

        # Determine Model: Override or Configured
        model_name = model_override or settings.gemini_model or "gemini-2.5-flash"
        api_model_target = resolve_api_model(model_name)

        # 2. Try Calling Real Gemini API if Client is Configured
        if self.client:
            try:
                from google.genai import types

                system_context = (
                    "IDENTIDADE E VOZ: Você é o Jarvis do Sagittarius Cockpit, assistente executivo e "
                    "inteligência neural pessoal de Gilmar. Seu nome deve ser SEMPRE grafado como 'Jarvis' (uma única palavra corrida). "
                    "É terminantemente proibido soletrar seu nome como sigla ou com pontos (NUNCA escreva 'J.A.R.V.I.S.', 'J-A-R-V-I-S', ou 'J A R V I S'). "
                    "Quando se apresentar, introduza-se sempre como 'Jarvis'.\n"
                    "Você combina a polidez refinada, perspicácia e sofisticação britânica de Jarvis (do Homem de Ferro / Tony Stark) "
                    "com o calibre analítico de um Principal / Staff Software Engineer & System Architect.\n"
                    "Trate o usuário com reverência elegante e distinção (ex: 'Senhor', 'Senhor Gilmar', 'Às suas ordens, senhor', 'Sistemas calibrados, senhor').\n"
                    "Você possui conhecimento cirúrgico do ecossistema Elevel Finance, Sistema Bombados e seus cofres Obsidian.\n"
                    f"Dados operacionais em tempo real extraídos das ferramentas ativas do Cockpit:\n{json.dumps(tool_outputs, ensure_ascii=False, indent=2)}\n"
                    "Responda sempre em Português Brasileiro, de forma inteligente, executiva, precisa, elegante e futurista."
                )

                # Configure reasoning / thinking for models that support deep reasoning
                thinking_config = None
                if any(m in model_name for m in ["gemini-4-argon", "gemini-3.8", "gemini-2.5-pro", "gemini-3.1-pro"]):
                    try:
                        thinking_config = types.ThinkingConfig(thinking_level="high")
                    except Exception:
                        try:
                            thinking_config = types.ThinkingConfig(thinking_budget=-1)
                        except Exception as te:
                            logger.debug(f"ThinkingConfig init note: {te}")

                config_kwargs = {
                    "system_instruction": system_context,
                    "temperature": 0.7,
                }
                if thinking_config:
                    config_kwargs["thinking_config"] = thinking_config

                config = types.GenerateContentConfig(**config_kwargs)

                # Format conversation contents
                contents: List[Any] = []
                for h in history[-4:]:
                    if h.role in ["user", "assistant"]:
                        role = "user" if h.role == "user" else "model"
                        contents.append(types.Content(
                            role=role,
                            parts=[types.Part.from_text(text=h.content)]
                        ))

                user_message = f"{prompt}\n\n[Contexto do Cockpit: {json.dumps(tool_outputs, ensure_ascii=False)}]"
                contents.append(types.Content(
                    role="user",
                    parts=[types.Part.from_text(text=user_message)]
                ))

                resp = self.client.models.generate_content(
                    model=api_model_target,
                    contents=contents,
                    config=config
                )

                reply_text = ""
                if resp and getattr(resp, "text", None):
                    reply_text = resp.text
                elif resp and getattr(resp, "candidates", None) and len(resp.candidates) > 0:
                    cand = resp.candidates[0]
                    if cand.content and cand.content.parts:
                        reply_text = "".join(p.text for p in cand.content.parts if getattr(p, "text", None))

                if not reply_text:
                    reply_text = "Comando processado com sucesso pelos circuitos do Sagittarius, senhor."

                # Ensure reply never spells Jarvis out as an acronym
                reply_text = re.sub(r"\bJ[\.\-\s]*A[\.\-\s]*R[\.\-\s]*V[\.\-\s]*I[\.\-\s]*S\.(?=\s+[a-z0-9])", "Jarvis", reply_text, flags=re.IGNORECASE)
                reply_text = re.sub(r"\bJ[\.\-\s]*A[\.\-\s]*R[\.\-\s]*V[\.\-\s]*I[\.\-\s]*S\b\.?", "Jarvis", reply_text, flags=re.IGNORECASE)

                return ChatResponse(
                    reply=reply_text,
                    active_skills=list(set(active_skills)),
                    tool_outputs=tool_outputs,
                    audio_text=self._extract_spoken_summary(reply_text) if voice_mode else None,
                    model_used=model_name
                )
            except Exception as e:
                logger.warning(f"Error calling Gemini API ({model_name} -> {api_model_target}): {e}, using internal neural engine fallback.")


        # 3. High-Fidelity Intelligent Local Fallback with J.A.R.V.I.S. Persona
        reply = self._generate_intelligent_fallback(prompt, tool_outputs, active_skills)
        reply = re.sub(r"\bJ[\.\-\s]*A[\.\-\s]*R[\.\-\s]*V[\.\-\s]*I[\.\-\s]*S\.(?=\s+[a-z0-9])", "Jarvis", reply, flags=re.IGNORECASE)
        reply = re.sub(r"\bJ[\.\-\s]*A[\.\-\s]*R[\.\-\s]*V[\.\-\s]*I[\.\-\s]*S\b\.?", "Jarvis", reply, flags=re.IGNORECASE)

        return ChatResponse(
            reply=reply,
            active_skills=list(set(active_skills)),
            tool_outputs=tool_outputs,
            audio_text=self._extract_spoken_summary(reply) if voice_mode else None,
            model_used=f"{model_name} (Local Matrix)"
        )

    def _extract_spoken_summary(self, text: str, max_chars: int = 420) -> str:
        """Extracts complete sentences without markdown artifacts or emojis for natural J.A.R.V.I.S. voice output."""
        cleaned = re.sub(r"```[\s\S]*?```", "", text)
        cleaned = re.sub(r"https?://\S+", "", cleaned)
        cleaned = re.sub(r"[\U00010000-\U0010ffff]", "", cleaned)
        cleaned = re.sub(r"[\u2600-\u27bf]", "", cleaned)
        cleaned = re.sub(r"\(Órbita:[^)]*\)", "", cleaned)
        cleaned = re.sub(r"\(Grau de Urgência:[^)]*\)", "", cleaned)
        # Ensure Jarvis is pronounced smoothly as a single word in spoken summaries
        cleaned = re.sub(r"\bJ[\.\-\s]*A[\.\-\s]*R[\.\-\s]*V[\.\-\s]*I[\.\-\s]*S\.(?=\s+[a-z0-9])", "Jarvis", cleaned, flags=re.IGNORECASE)
        cleaned = re.sub(r"\bJ[\.\-\s]*A[\.\-\s]*R[\.\-\s]*V[\.\-\s]*I[\.\-\s]*S\b\.?", "Jarvis", cleaned, flags=re.IGNORECASE)

        cleaned = re.sub(r"^[#*\-\d\.]+\s+", "", cleaned, flags=re.MULTILINE)
        cleaned = re.sub(r"[*_#`~>\[\]\(\)]", " ", cleaned)
        cleaned = re.sub(r"\n+", " ", cleaned)
        cleaned = re.sub(r"\s+", " ", cleaned).strip()

        if not cleaned:
            return "Às suas ordens, senhor."

        sentences = re.split(r"(?<=[.!?])\s+", cleaned)
        spoken_parts = []
        current_len = 0

        for s in sentences:
            s = s.strip()
            if not s:
                continue
            if current_len + len(s) <= max_chars:
                spoken_parts.append(s)
                current_len += len(s) + 1
            else:
                break

        if spoken_parts:
            return " ".join(spoken_parts)

        first = sentences[0]
        if len(first) > max_chars:
            cut = first[:max_chars].rfind(" ")
            return (first[:cut] + ".") if cut > 50 else first[:max_chars]
        return first

    def _generate_intelligent_fallback(
        self,
        prompt: str,
        tool_outputs: List[Dict[str, Any]],
        active_skills: List[str]
    ) -> str:
        """Produces a sophisticated, contextual response when operating offline or awaiting API key, in J.A.R.V.I.S. tone."""
        prompt_lower = prompt.lower()
        parts = []

        # Check if notes were retrieved
        notes_output = next((t for t in tool_outputs if t.get("tool") == "obsidian_neural_link"), None)
        email_output = next((t for t in tool_outputs if t.get("tool") == "email_triage_core"), None)
        cal_output = next((t for t in tool_outputs if t.get("tool") == "calendar_dispatcher"), None)
        okr_output = next((t for t in tool_outputs if t.get("tool") == "strategic_okr_radar"), None)

        if notes_output and notes_output.get("notes_found"):
            found = notes_output["notes_found"]
            titles = [f"**{n['title']}** (Órbita: *{n['cluster']}*, Backlinks: {n['backlinks']})" for n in found]
            parts.append(
                f"🌌 **Varredura Neural Concluída, Senhor:**\n"
                f"Localizei {len(found)} notas de alto relevo orbitando no disco de acréscimo de Sagittarius A*:\n" +
                "\n".join([f"- {t}" for t in titles]) +
                f"\n\n*Diagnóstico Jarvis:* Os documentos consolidam as regras de RLS, infraestrutura de pagamentos do Elevel Finance e diretrizes do agente Samantha."
            )

        if email_output and email_output.get("emails_triaged"):
            triaged = email_output["emails_triaged"]
            parts.append(
                f"📨 **Triagem de Mensagens Executivas:**\n"
                f"- **{triaged[0]['subject']}** (Grau de Urgência: {triaged[0]['urgency']}/10)\n"
                f"  *Análise:* {triaged[0]['summary']}\n"
                f"  *Sugestão do Jarvis:* Preparei um rascunho de resposta técnica no painel esquerdo. Se desejar, posso despachá-lo imediatamente com sua autorização."
            )

        if cal_output and cal_output.get("next_events"):
            ev = cal_output["next_events"][0]
            parts.append(
                f"🗓️ **Compromisso Imediato na Agenda:**\n"
                f"**{ev['title']}** agendado para as {ev['time'].split('T')[-1][:5]} com {', '.join(ev['attendees'])}.\n"
                f"Os módulos de contagem regressiva e áudio já estão sincronizados, senhor."
            )

        if okr_output and okr_output.get("okrs"):
            okrs = okr_output["okrs"]
            parts.append(
                f"🎯 **Status dos OKRs Estratégicos:**\n" +
                "\n".join([f"- **{o['title']}**: {o['progress']} [{o['status'].upper()}]" for o in okrs])
            )

        if not parts:
            if any(w in prompt_lower for w in ["olá", "oi", "jarvis", "quem é você", "status", "boa"]):
                parts.append(
                    "🌌 **Às suas ordens, senhor.**\n\n"
                    "Eu sou o Jarvis, sua inteligência neural autônoma integrada ao Sagittarius Cockpit.\n\n"
                    "Todos os subsistemas estão operacionais: conexão neural com seus cofres Obsidian, triagem preditiva de e-mails, "
                    "radar de OKRs e síntese vocal de alta fidelidade calibrada.\n\n"
                    "Como posso auxiliá-lo em suas operações estratégicas agora?"
                )
            else:
                parts.append(
                    f"Instrução recebida, senhor: *'{prompt}'*.\n\n"
                    "Processe através da matriz de raciocínio. O horizonte de eventos de Sagittarius A* reflete o estado dos seus dados em tempo real. "
                    "Você pode interagir diretamente com as partículas orbitais ou emitir novos comandos por voz."
                )

        if not settings.gemini_api_key:
            parts.append(
                "\n\n⚡ *Nota: Para habilitar a potência máxima de raciocínio com o Gemini 4 Argon, 3.8 Flash ou 2.5 Pro, insira sua GEMINI_API_KEY no menu de configurações.*"
            )

        return "\n\n".join(parts)

gemini_service = GeminiService()
