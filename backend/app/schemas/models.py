from typing import List, Dict, Any, Optional
from pydantic import BaseModel, Field

class NoteSummary(BaseModel):
    id: str
    title: str
    path: str
    relative_path: str
    vault: str
    tags: List[str] = Field(default_factory=list)
    word_count: int = 0
    reading_time_min: float = 0.0
    modified_at: str
    snippet: str = ""
    backlinks_count: int = 0
    cluster: str = "general"

class NoteDetail(BaseModel):
    id: str
    title: str
    path: str
    relative_path: str
    vault: str
    tags: List[str] = Field(default_factory=list)
    word_count: int = 0
    reading_time_min: float = 0.0
    modified_at: str
    content: str
    frontmatter: Dict[str, Any] = Field(default_factory=dict)
    outbound_links: List[str] = Field(default_factory=list)
    inbound_links: List[str] = Field(default_factory=list)
    cluster: str = "general"

class GraphNode(BaseModel):
    id: str
    title: str
    cluster: str
    tags: List[str] = Field(default_factory=list)
    size: float = 1.0
    orbit_radius: float = 5.0
    orbit_speed: float = 0.5
    orbit_inclination: float = 0.0
    initial_phase: float = 0.0
    backlinks_count: int = 0

class GraphEdge(BaseModel):
    source: str
    target: str
    weight: float = 1.0

class GraphResponse(BaseModel):
    nodes: List[GraphNode]
    edges: List[GraphEdge]
    total_notes: int
    clusters: List[str]

class EmailItem(BaseModel):
    id: str
    sender_name: str
    sender_email: str
    subject: str
    timestamp: str
    snippet: str
    category: str  # 'urgent' | 'action_required' | 'briefing' | 'newsletter'
    urgency_score: int  # 1 to 10
    is_read: bool = False
    is_archived: bool = False
    ai_summary: str
    recommended_action: str
    drafted_response: Optional[str] = None

class EmailActionRequest(BaseModel):
    action: str  # 'mark_read' | 'archive' | 'draft_reply' | 'star'
    custom_reply: Optional[str] = None

class CalendarEvent(BaseModel):
    id: str
    title: str
    start_time: str
    end_time: str
    location: Optional[str] = None
    meeting_url: Optional[str] = None
    attendees: List[str] = Field(default_factory=list)
    category: str = "meeting"  # 'meeting' | 'deep_work' | 'review' | 'deadline'
    is_all_day: bool = False
    ai_briefing: Optional[str] = None

class CalendarCreateRequest(BaseModel):
    title: str
    start_time: str
    end_time: str
    location: Optional[str] = None
    meeting_url: Optional[str] = None
    attendees: List[str] = Field(default_factory=list)
    category: str = "meeting"

class KeyResult(BaseModel):
    id: str
    title: str
    current: float
    target: float
    unit: str
    progress: float  # 0 to 100

class OKRItem(BaseModel):
    id: str
    title: str
    quarter: str
    category: str
    progress: float  # 0 to 100
    status: str  # 'on_track' | 'at_risk' | 'critical'
    key_results: List[KeyResult] = Field(default_factory=list)

class OKRUpdateRequest(BaseModel):
    kr_id: str
    new_value: float

class ChatMessage(BaseModel):
    role: str  # 'user' | 'assistant' | 'system'
    content: str
    timestamp: Optional[str] = None

class ChatRequest(BaseModel):
    message: str
    history: List[ChatMessage] = Field(default_factory=list)
    active_vault: Optional[str] = None
    voice_enabled: bool = False
    model: Optional[str] = None

class TTSRequest(BaseModel):
    text: str
    voice: Optional[str] = None
    rate: Optional[str] = "+0%"
    pitch: Optional[str] = "-2Hz"

class SkillStatus(BaseModel):
    id: str
    name: str
    description: str
    icon: str
    category: str
    state: str = "idle"  # 'idle' | 'pulsing' | 'active'
    last_invoked: Optional[str] = None

class ChatResponse(BaseModel):
    reply: str
    active_skills: List[str] = Field(default_factory=list)
    tool_outputs: List[Dict[str, Any]] = Field(default_factory=list)
    audio_text: Optional[str] = None
    model_used: Optional[str] = None

class ConfigUpdateRequest(BaseModel):
    gemini_api_key: Optional[str] = None
    gemini_model: Optional[str] = None
    tts_voice: Optional[str] = None
    active_vault: Optional[str] = None
    vault_paths: Optional[List[str]] = None

class SystemStatusResponse(BaseModel):
    status: str
    version: str
    gemini_configured: bool
    gemini_model: str
    tts_voice: str
    active_vault: str
    available_vaults: List[str]
    total_notes_indexed: int
    available_models: List[Dict[str, Any]] = Field(default_factory=list)
    available_voices: List[Dict[str, Any]] = Field(default_factory=list)

class TestGeminiRequest(BaseModel):
    api_key: Optional[str] = None
    model: Optional[str] = None

class TestGeminiResponse(BaseModel):
    success: bool
    message: str
    model: str
    latency_ms: Optional[int] = None

