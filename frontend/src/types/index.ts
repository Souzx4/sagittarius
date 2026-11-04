export interface NoteSummary {
  id: string;
  title: string;
  path: string;
  relative_path: string;
  vault: string;
  tags: string[];
  word_count: number;
  reading_time_min: number;
  modified_at: string;
  snippet: string;
  backlinks_count: number;
  cluster: string;
}

export interface NoteDetail extends NoteSummary {
  content: string;
  frontmatter: Record<string, any>;
  outbound_links: string[];
  inbound_links: string[];
}

export interface GraphNode {
  id: string;
  title: string;
  cluster: string;
  tags: string[];
  size: number;
  orbit_radius: number;
  orbit_speed: number;
  orbit_inclination: number;
  initial_phase: number;
  backlinks_count: number;
}

export interface GraphEdge {
  source: string;
  target: string;
  weight: number;
}

export interface GraphResponse {
  nodes: GraphNode[];
  edges: GraphEdge[];
  total_notes: number;
  clusters: string[];
}

export interface EmailItem {
  id: string;
  sender_name: string;
  sender_email: string;
  subject: string;
  timestamp: string;
  snippet: string;
  category: 'urgent' | 'action_required' | 'briefing' | 'newsletter';
  urgency_score: number;
  is_read: boolean;
  is_archived: boolean;
  ai_summary: string;
  recommended_action: string;
  drafted_response?: string | null;
}

export interface CalendarEvent {
  id: string;
  title: string;
  start_time: string;
  end_time: string;
  location?: string | null;
  meeting_url?: string | null;
  attendees: string[];
  category: 'meeting' | 'deep_work' | 'review' | 'deadline';
  is_all_day: boolean;
  ai_briefing?: string | null;
}

export interface KeyResult {
  id: string;
  title: string;
  current: number;
  target: number;
  unit: string;
  progress: number;
}

export interface OKRItem {
  id: string;
  title: string;
  quarter: string;
  category: string;
  progress: number;
  status: 'on_track' | 'at_risk' | 'critical';
  key_results: KeyResult[];
}

export interface SkillStatus {
  id: string;
  name: string;
  description: string;
  icon: string;
  category: string;
  state: 'idle' | 'pulsing' | 'active';
  last_invoked?: string | null;
}

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp?: string;
  active_skills?: string[];
  tool_outputs?: any[];
}

export interface ModelInfo {
  id: string;
  name: string;
  badge: string;
  description: string;
  reasoning: string;
}

export interface VoiceInfo {
  id: string;
  name: string;
  accent: string;
  gender: string;
  description: string;
}

export interface ChatResponse {
  reply: string;
  active_skills: string[];
  tool_outputs: any[];
  audio_text?: string | null;
  model_used?: string | null;
}

export interface SystemStatus {
  status: string;
  version: string;
  gemini_configured: boolean;
  gemini_model: string;
  tts_voice?: string;
  active_vault: string;
  available_vaults: string[];
  total_notes_indexed: number;
  available_models?: ModelInfo[];
  available_voices?: VoiceInfo[];
}
